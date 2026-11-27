<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, max-age=0');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

// Origin / Referer guard
$extractHost = static function (string $url): string {
    $host = parse_url($url, PHP_URL_HOST);
    $port = parse_url($url, PHP_URL_PORT);
    if (!is_string($host) || $host === '') return '';
    return strtolower($port ? "{$host}:{$port}" : $host);
};

$originHost = $extractHost((string) ($_SERVER['HTTP_ORIGIN'] ?? ''));
$refererHost = $extractHost((string) ($_SERVER['HTTP_REFERER'] ?? ''));
$sourceHost = $originHost !== '' ? $originHost : $refererHost;
$serverHost = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
$allowedHosts = ['cretancandles.gr', 'www.cretancandles.gr'];
if ($serverHost !== '') $allowedHosts[] = $serverHost;

if ($sourceHost === '' || !in_array($sourceHost, $allowedHosts, true)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Forbidden origin'], JSON_UNESCAPED_UNICODE);
    exit;
}

// Per-IP file-backed rate limit (5 requests / 10 minutes)
$clientIp = trim((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
$rateWindow = 600;
$maxPerIp = 5;
$rateFile = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'cc_rl_' . hash('sha256', $clientIp) . '.json';
$now = time();
$fh = @fopen($rateFile, 'c+');
if ($fh !== false && flock($fh, LOCK_EX)) {
    $rawHits = stream_get_contents($fh);
    $hits = json_decode($rawHits ?: '[]', true);
    if (!is_array($hits)) $hits = [];
    $hits = array_values(array_filter($hits, static fn($t) => is_int($t) && ($now - $t) < $rateWindow));
    if (count($hits) >= $maxPerIp) {
        flock($fh, LOCK_UN);
        fclose($fh);
        header('Retry-After: 600');
        http_response_code(429);
        echo json_encode(['success' => false, 'message' => 'Πολλές διαδοχικές αποστολές. Παρακαλούμε δοκιμάστε ξανά σε λίγα λεπτά.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $hits[] = $now;
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($hits));
    flock($fh, LOCK_UN);
    fclose($fh);
}

$raw = file_get_contents('php://input', false, null, 0, 32769);
if ($raw !== false && strlen($raw) > 32768) {
    http_response_code(413);
    echo json_encode(['success' => false, 'message' => 'Payload too large'], JSON_UNESCAPED_UNICODE);
    exit;
}
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    $data = $_POST;
}

$asString = static fn($v): string => is_string($v) ? $v : '';

// Honeypot field: silently pretend success so bots stop retrying
if (trim($asString($data['website'] ?? '')) !== '') {
    echo json_encode(['success' => true, 'message' => 'Received'], JSON_UNESCAPED_UNICODE);
    exit;
}

$lang = (($data['lang'] ?? 'el') === 'en') ? 'en' : 'el';

// Timing guard
$tsRaw = $data['ts'] ?? null;
$tsVal = is_numeric($tsRaw) ? (float) $tsRaw : 0.0;
if ($tsVal <= 0) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $lang === 'en'
            ? 'Session check failed. Please refresh the page and submit again.'
            : 'Η συνεδρία της φόρμας έληξε. Παρακαλούμε ανανεώστε τη σελίδα.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}
$elapsed = $now - $tsVal;
if ($elapsed < 1.5) {
    echo json_encode(['success' => true, 'message' => 'Received'], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($elapsed > 7 * 86400 || $elapsed < -60) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $lang === 'en'
            ? 'Your form session expired. Please refresh and try again.'
            : 'Η φόρμα έληξε. Παρακαλούμε ανανεώστε τη σελίδα και δοκιμάστε ξανά.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$cleanLine = static function (string $val, int $max = 200): string {
    $val = preg_replace('/[\r\n\t]+/', ' ', trim($val)) ?? '';
    return mb_substr($val, 0, $max, 'UTF-8');
};

$cleanText = static function (string $val, int $max = 3000): string {
    $val = str_replace("\0", '', trim($val));
    return mb_substr($val, 0, $max, 'UTF-8');
};

$formType = $cleanLine($asString($data['formType'] ?? 'contact'), 40) ?: 'contact';
$name     = $cleanLine($asString($data['name'] ?? ''), 120);
$phone    = $cleanLine($asString($data['phone'] ?? ''), 60);
$emailRaw = $cleanLine($asString($data['email'] ?? ''), 160);
$date     = $cleanLine($asString($data['date'] ?? ''), 80);
$service  = $cleanLine($asString($data['service'] ?? ''), 120);
$scale    = $cleanLine($asString($data['scale'] ?? ''), 100);
$location = $cleanLine($asString($data['location'] ?? ''), 100);
$scent    = $cleanLine($asString($data['aesthetic'] ?? ''), 120);
$notes    = $cleanText($asString($data['message'] ?? ($data['notes'] ?? '')), 3000);

if ($name === '' || $phone === '') {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $lang === 'en'
            ? 'Please fill in your full name and phone number.'
            : 'Παρακαλούμε συμπληρώστε ονοματεπώνυμο και τηλέφωνο.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if (strlen(preg_replace('/\D+/', '', $phone) ?? '') < 6) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $lang === 'en'
            ? 'Please enter a valid phone number.'
            : 'Παρακαλούμε συμπληρώστε ένα έγκυρο τηλέφωνο.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$email = '';
if ($emailRaw !== '') {
    $validated = filter_var($emailRaw, FILTER_VALIDATE_EMAIL);
    if ($validated === false) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => $lang === 'en'
                ? 'Please provide a valid email address.'
                : 'Παρακαλούμε ελέγξτε τη διεύθυνση email σας.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $email = $cleanLine((string) $validated, 160);
}

$to = 'contact@cretancandles.gr';
$subjectText = ($formType === 'brief')
    ? "Lighting Brief · {$service} ({$name})"
    : "Cretan Candles · {$service} ({$name})";
$encodedSubject = '=?UTF-8?B?' . base64_encode($subjectText) . '?=';

$lines = [
    'CRETAN CANDLES · ΝΕΟ ΑΙΤΗΜΑ ΙΣΤΟΣΕΛΙΔΑΣ',
    '==========================================',
    'Φόρμα / Form: ' . ($formType === 'brief' ? 'Lighting Brief (contact.html)' : 'Άμεση Επικοινωνία (index.html)'),
    'Ονοματεπώνυμο / Name: ' . $name,
    'Τηλέφωνο / Phone: ' . $phone,
    'Email: ' . ($email !== '' ? $email : '-'),
    'Υπηρεσία / Service: ' . ($service !== '' ? $service : '-'),
    'Ημερομηνία / Date: ' . ($date !== '' ? $date : '-'),
];
if ($scale !== '')    $lines[] = 'Κλίμακα / Scale: ' . $scale;
if ($location !== '') $lines[] = 'Περιοχή / Location: ' . $location;
if ($scent !== '')    $lines[] = 'Αισθητική / Scent: ' . $scent;

$lines[] = '';
$lines[] = 'Μήνυμα / Notes:';
$lines[] = ($notes !== '' ? $notes : '-');
$lines[] = '';
$lines[] = '---';
$lines[] = 'Απεστάλη από cretancandles.gr (' . gmdate('Y-m-d H:i:s') . ' UTC)';

$body = implode("\r\n", $lines);

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Cretan Candles <noreply@cretancandles.gr>',
    'X-Mailer: PHP/' . phpversion(),
];
if ($email !== '') {
    $safeName = trim(str_replace(['"', '<', '>', '\\', ',', ';'], '', $name)) ?: 'Client';
    $headers[] = 'Reply-To: "' . $safeName . '" <' . $email . '>';
}

$sent = @mail($to, $encodedSubject, $body, implode("\r\n", $headers));

if (!$sent) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $lang === 'en'
            ? 'Direct server dispatch unavailable. Please use email or WhatsApp.'
            : 'Η αποστολή από τον διακομιστή δεν ολοκληρώθηκε. Παρακαλούμε στείλτε με email ή WhatsApp.'
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

echo json_encode([
    'success' => true,
    'message' => $lang === 'en'
        ? 'Thank you! Your request was delivered directly to our Chania team. We will reply shortly.'
        : 'Ευχαριστούμε! Το αίτημά σας παραδόθηκε απευθείας στην ομάδα μας στα Χανιά και θα επικοινωνήσουμε άμεσα.'
], JSON_UNESCAPED_UNICODE);
