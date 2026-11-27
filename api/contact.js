// Vercel Serverless Function (Node 18+) for Cretan Candles contact forms (#cform & #briefForm).
// Supports Resend API (RESEND_API_KEY) or SMTP mailbox (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS).
// Optional env vars: CONTACT_TO (default: contact@cretancandles.gr), RESEND_FROM, ALLOWED_ORIGINS.

const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 5;
const MAX_GLOBAL = 40;
const MAX_BODY_BYTES = 32768;
const MIN_FILL_SECONDS = 1.5;
const MAX_AGE_SECONDS = 7 * 86400;

const ipBuckets = new Map();
let globalBucket = [];

const asString = val => (typeof val === 'string' ? val : '');
const cleanLine = (val, max = 200) => asString(val).replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
const cleanText = (val, max = 3000) => asString(val).replace(/\0/g, '').trim().slice(0, max);

function getClientIp(req) {
  const fwd = asString(req.headers && req.headers['x-forwarded-for']);
  if (fwd) return fwd.split(',')[0].trim();
  const realIp = asString(req.headers && req.headers['x-real-ip']);
  if (realIp) return realIp.trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkRateLimit(ip, now) {
  const cutoff = now - RATE_WINDOW_MS;
  globalBucket = globalBucket.filter(t => t > cutoff);
  if (globalBucket.length >= MAX_GLOBAL) return false;

  if (ipBuckets.size > 500) {
    for (const [key, list] of ipBuckets.entries()) {
      const fresh = list.filter(t => t > cutoff);
      if (fresh.length) ipBuckets.set(key, fresh);
      else ipBuckets.delete(key);
    }
  }

  const hits = (ipBuckets.get(ip) || []).filter(t => t > cutoff);
  if (hits.length >= MAX_PER_IP) {
    ipBuckets.set(ip, hits);
    return false;
  }

  hits.push(now);
  ipBuckets.set(ip, hits);
  globalBucket.push(now);
  return true;
}

function extractHost(urlStr) {
  try {
    return new URL(urlStr).host.toLowerCase();
  } catch (_) {
    return '';
  }
}

function isAllowedOrigin(req) {
  const headers = req.headers || {};
  const origin = asString(headers.origin).trim();
  const referer = asString(headers.referer).trim();
  const sourceHost = origin ? extractHost(origin) : (referer ? extractHost(referer) : '');
  if (!sourceHost) return false;

  const allowed = new Set(['cretancandles.gr', 'www.cretancandles.gr']);
  const reqHost = asString(headers.host).trim().toLowerCase();
  if (reqHost) allowed.add(reqHost);

  const extra = asString(process.env.ALLOWED_ORIGINS);
  if (extra) {
    for (const entry of extra.split(',')) {
      const h = entry.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (h) allowed.add(h);
    }
  }

  return allowed.has(sourceHost);
}

async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ success: false, message: 'Forbidden origin' });
  }

  const contentLength = Number(req.headers && req.headers['content-length']);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return res.status(413).json({ success: false, message: 'Payload too large' });
  }

  const now = Date.now();
  if (!checkRateLimit(getClientIp(req), now)) {
    res.setHeader('Retry-After', String(Math.ceil(RATE_WINDOW_MS / 1000)));
    return res.status(429).json({
      success: false,
      message: 'Πολλές διαδοχικές αποστολές. Παρακαλούμε δοκιμάστε ξανά σε λίγα λεπτά.'
    });
  }

  let data = req.body;
  if (typeof data === 'string') {
    if (Buffer.byteLength(data, 'utf8') > MAX_BODY_BYTES) {
      return res.status(413).json({ success: false, message: 'Payload too large' });
    }
    try { data = JSON.parse(data); } catch (_) { data = null; }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return res.status(400).json({ success: false, message: 'Invalid request payload' });
  }

  const lang = data.lang === 'en' ? 'en' : 'el';

  // Honeypot silent acceptance
  if (typeof data.website === 'string' && data.website.trim() !== '') {
    return res.status(200).json({ success: true, message: 'Received' });
  }

  // Timing guard (clock-skew safe: prefers client elapsedMs, falls back to ts)
  const elapsedMs = typeof data.elapsedMs === 'number' ? data.elapsedMs : Number(asString(data.elapsedMs).trim());
  if (Number.isFinite(elapsedMs) && elapsedMs >= 0) {
    if (elapsedMs < MIN_FILL_SECONDS * 1000) {
      return res.status(200).json({ success: true, message: 'Received' });
    }
  } else {
    const tsVal = typeof data.ts === 'number' ? data.ts : Number(asString(data.ts).trim());
    if (!Number.isFinite(tsVal) || tsVal <= 0) {
      return res.status(400).json({
        success: false,
        message: lang === 'en'
          ? 'Session check failed. Please refresh the page and submit again.'
          : 'Η συνεδρία της φόρμας έληξε. Παρακαλούμε ανανεώστε τη σελίδα.'
      });
    }
    const elapsedSec = now / 1000 - tsVal;
    if (elapsedSec >= 0 && elapsedSec < MIN_FILL_SECONDS) {
      return res.status(200).json({ success: true, message: 'Received' });
    }
  }

  const formType = cleanLine(data.formType, 40) || 'contact';
  const name = cleanLine(data.name, 120);
  const phone = cleanLine(data.phone, 60);
  const emailRaw = cleanLine(data.email, 160);
  const date = cleanLine(data.date, 80);
  const service = cleanLine(data.service, 120);
  const scale = cleanLine(data.scale, 100);
  const location = cleanLine(data.location, 100);
  const scent = cleanLine(data.aesthetic, 120);
  const notes = cleanText(data.message !== undefined ? data.message : data.notes, 3000);

  if (!name || !phone) {
    return res.status(400).json({
      success: false,
      message: lang === 'en'
        ? 'Please fill in your full name and phone number.'
        : 'Παρακαλούμε συμπληρώστε ονοματεπώνυμο και τηλέφωνο.'
    });
  }

  if (phone.replace(/\D/g, '').length < 6) {
    return res.status(400).json({
      success: false,
      message: lang === 'en'
        ? 'Please enter a valid phone number.'
        : 'Παρακαλούμε συμπληρώστε ένα έγκυρο τηλέφωνο.'
    });
  }

  if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
    return res.status(400).json({
      success: false,
      message: lang === 'en'
        ? 'Please provide a valid email address.'
        : 'Παρακαλούμε ελέγξτε τη διεύθυνση email σας.'
    });
  }

  const to = (process.env.CONTACT_TO || 'contact@cretancandles.gr').trim();
  const safeName = name.replace(/["<>\\,;]/g, '').trim() || 'Client';
  const replyTo = emailRaw ? `"${safeName}" <${emailRaw}>` : undefined;
  const subject = formType === 'brief'
    ? `Lighting Brief · ${service || 'Αίτημα'} (${name})`
    : `Cretan Candles · ${service || 'Αίτημα'} (${name})`;

  const lines = [
    'CRETAN CANDLES · ΝΕΟ ΑΙΤΗΜΑ ΙΣΤΟΣΕΛΙΔΑΣ',
    '==========================================',
    `Φόρμα / Form: ${formType === 'brief' ? 'Lighting Brief (contact.html)' : 'Άμεση Επικοινωνία (index.html)'}`,
    `Ονοματεπώνυμο / Name: ${name}`,
    `Τηλέφωνο / Phone: ${phone}`,
    `Email: ${emailRaw || '-'}`,
    `Υπηρεσία / Service: ${service || '-'}`,
    `Ημερομηνία / Date: ${date || '-'}`
  ];
  if (scale) lines.push(`Κλίμακα / Scale: ${scale}`);
  if (location) lines.push(`Περιοχή / Location: ${location}`);
  if (scent) lines.push(`Αισθητική / Scent: ${scent}`);
  lines.push('', 'Μήνυμα / Notes:', notes || '-', '', '---', `Απεστάλη από cretancandles.gr (${new Date().toISOString()})`);
  const textBody = lines.join('\r\n');

  const okMessage = lang === 'en'
    ? 'Thank you! Your request was delivered directly to our Chania team. We will reply shortly.'
    : 'Ευχαριστούμε! Το αίτημά σας παραδόθηκε απευθείας στην ομάδα μας στα Χανιά και θα επικοινωνήσουμε άμεσα.';
  const failMessage = lang === 'en'
    ? 'Direct server dispatch unavailable. Please use email or WhatsApp.'
    : 'Η αποστολή από τον διακομιστή δεν ολοκληρώθηκε. Παρακαλούμε στείλτε με email ή WhatsApp.';

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    try {
      const resendFrom = (process.env.RESEND_FROM || 'Cretan Candles <onboarding@resend.dev>').trim();
      const payload = { from: resendFrom, to: [to], subject, text: textBody };
      if (replyTo) payload.reply_to = replyTo;

      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      if (!r.ok) {
        const errText = await r.text().catch(() => '');
        console.error('[contact Resend error]', r.status, errText);
        return res.status(500).json({ success: false, message: failMessage });
      }
      return res.status(200).json({ success: true, message: okMessage });
    } catch (err) {
      console.error('[contact Resend exception]', err && err.message ? err.message : err);
      return res.status(500).json({ success: false, message: failMessage });
    }
  }

  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;

  if (!host || !user || !pass) {
    return res.status(200).json({
      success: false,
      unavailable: true,
      message: 'Email transport not configured'
    });
  }

  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass }
    });

    await transporter.sendMail({
      from: `Cretan Candles <${process.env.SMTP_FROM || user}>`,
      to,
      replyTo,
      subject,
      text: textBody
    });

    return res.status(200).json({ success: true, message: okMessage });
  } catch (err) {
    console.error('[contact SMTP exception]', err && err.message ? err.message : err);
    return res.status(500).json({ success: false, message: failMessage });
  }
}

handler._resetRateLimitForTests = () => {
  ipBuckets.clear();
  globalBucket = [];
};

module.exports = handler;
