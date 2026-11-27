# Cretan Candles · Brand, Architecture & Quality Guidelines (`new-version`)

This repository is the multi-page flagship web experience for **Cretan Candles** (Chania, Crete).
Every agent and tool call working inside `new-version/` must preserve these brand, architectural, and visual contracts.

## 1. Visual Identity & Palette (`css/styles.css`)
- **Primary Dark Surfaces**: `--night: #0A1428`, `--night-deep: #070E1D`, `--night-elevated: #0E1B36`, `--ink: #0D1830`
- **Primary Warm Luminance**: `--brand: #E7752B`, `--brand-deep: #C2581C`, `--gold-amber: #D99B52`, `--candle-glow: rgba(231, 117, 43, 0.28)`
- **Light Editorial Canvas**: `--canvas: #FCFBF9`, `--canvas-warm: #F3F0EA`, `--muted: #5B6577`
- **Typography**: `Noto Serif Display` (display/headings, `var(--display)`) + `Manrope` (UI/body, `var(--text)`). Never clip Greek descenders or italic overhangs in masked headings.

## 2. Multi-Page Structure & Shared Chrome
All 6 HTML pages (`index.html`, `services.html`, `atelier.html`, `gallery.html`, `partnerships.html`, `contact.html`) share:
- [css/styles.css](css/styles.css) & [js/app.js](js/app.js)
- Consistent `.site-header` navigation links (`.nav-left` + `.brand` + `.nav-right` + `.h-tools`) and `#mobile-nav` drawer
- `#clLogo` SVG symbol definition embedded on every page

## 3. Bilingual Content Contract (`setLang`)
- All visible copy MUST define `data-el="..."` and `data-en="..."` attributes (`data-alt-el`/`data-alt-en` on `<img>`, `data-ph-el`/`data-ph-en` on form inputs).
- Keep `[data-el]` elements as **leaf nodes (`children.length === 0`)** whenever wrapped or animated dynamically (see `initKineticHeadings` & `splitLead` in `js/app.js`) so live EL/EN switching never skips translations.

## 4. Photography & Media Integrity (Zero 404 / Zero Defective Crops)
- **Forbidden Image Stems (Defective borders/collages)**: NEVER reference `cc-047`, `cc-076`, `cc-092`, or `cc-097`.
- **Suffix Fidelity**: Always verify exact file existence inside `assets/img/` (`-480.webp`, `-960.webp`, `-1440.webp`, `-hd1440.webp`, `-hd2400.webp`). Several stems exist only in `-480.webp` and `-1440.webp` (not `-960.webp`).
- Keep real photography and video (`assets/video/pl-flow.mp4`, `assets/video/candle-b.mp4`); do not replace candle scenes with synthetic placeholder photos.

## 5. Motion, Shader & Accessibility Guardrails
- Respect `prefers-reduced-motion: reduce` across CSS (`@view-transition`, scroll-driven animations, `.k-line`, `@keyframes`) and JS (skip Lenis, WebGL continuous loop, cursor follower, pill, film grain overlay).
- Ambient Web Audio (`.sound-toggle`) MUST stay **muted by default**; `AudioContext` may only be constructed after explicit user click.
- SVG primitives `#cc-grain` and `#cc-heat-haze` must declare `color-interpolation-filters="sRGB"` and `#cc-heat-haze` must never blur readable body text.
