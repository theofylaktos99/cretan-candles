/* ═══════════════════════════════════════════════════════════════════════════
   CRETAN CANDLES · NOCTURNAL LUXURY & 3D PERSPECTIVE MOTION ENGINE (app.js)
   Combines all signature motion systems of the original Cretan Candles site
   with multi-page 3D perspective physics, Scent Alchemy, and Live Brief Builder.
   ═══════════════════════════════════════════════════════════════════════════ */

const PATH_ROOT = /\/legal\//.test(window.location.pathname) ? '../' : '';

/* ── 0. MPA VIEW TRANSITIONS (SHARED ARCH PORTAL MORPH: pageswap / pagereveal) ── */
(() => {
  // Suppress Chromium's benign internal ViewTransition opt-in/visibility abort rejections
  window.addEventListener('unhandledrejection', e => {
    const r = e.reason;
    if (r && r.name === 'InvalidStateError' && /transition/i.test(r.message || '')) {
      e.preventDefault();
    }
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let lastPortalIntent = null;

  const inferTargetFromHref = href => {
    try {
      const u = new URL(href, window.location.href);
      const path = u.pathname.split('/').pop() || 'index.html';
      return { path, hash: u.hash || '' };
    } catch (e) {
      return null;
    }
  };

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const portalCard = link.closest('.portal-card, .exh-slide, .case-card, .st-it');
    if (!portalCard) return;
    const mediaEl = portalCard.querySelector('.portal-media, .exh-arch, .case-media') || portalCard;
    lastPortalIntent = {
      el: mediaEl,
      dest: inferTargetFromHref(link.getAttribute('href')),
      ts: Date.now()
    };
  }, { passive: true, capture: true });

  const cleanupVT = (el, vt) => {
    if (!vt) return;
    if (vt.ready) vt.ready.catch(() => {});
    if (vt.updateCallbackDone) vt.updateCallbackDone.catch(() => {});
    if (!vt.finished) return;
    vt.finished
      .catch(() => {})
      .finally(() => {
        if (el) {
          el.style.viewTransitionName = '';
          el.removeAttribute('data-vt-active');
        }
      })
      .catch(() => {});
  };

  window.addEventListener('pageswap', e => {
    if (!e.viewTransition) return;
    cleanupVT(null, e.viewTransition);
    document.querySelectorAll('[data-vt-active]').forEach(n => {
      n.style.viewTransitionName = '';
      n.removeAttribute('data-vt-active');
    });

    const navUrl = e.activation?.entry?.url || '';
    const dest = navUrl ? inferTargetFromHref(navUrl) : lastPortalIntent?.dest;
    if (!dest) return;

    try {
      sessionStorage.setItem('cc-vt', JSON.stringify({ dest, ts: Date.now() }));
    } catch (err) {}

    const srcEl = (lastPortalIntent && Date.now() - lastPortalIntent.ts < 2500)
      ? lastPortalIntent.el
      : document.querySelector('.exh-slide.is-active .exh-arch, .portal-card .portal-media');

    if (srcEl) {
      const rect = srcEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
        srcEl.style.viewTransitionName = 'portal-stage';
        srcEl.setAttribute('data-vt-active', '1');
        cleanupVT(srcEl, e.viewTransition);
      }
    }
  });

  window.addEventListener('pagereveal', e => {
    if (!e.viewTransition) return;
    cleanupVT(null, e.viewTransition);
    let payload = null;
    try {
      const raw = sessionStorage.getItem('cc-vt');
      sessionStorage.removeItem('cc-vt');
      if (raw) payload = JSON.parse(raw);
    } catch (err) {}
    if (!payload || Date.now() - payload.ts > 5000) return;

    const path = window.location.pathname.split('/').pop() || 'index.html';
    const hash = window.location.hash || payload.dest?.hash || '';
    let destEl = null;

    if (path.includes('services')) {
      let sec = null;
      if (hash && hash.length > 1) {
        try { sec = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (_) {}
      }
      destEl = sec?.querySelector('.showcase-media, .showcase-figure, .rental-media, img')
        || document.querySelector('#weddings .showcase-media, .showcase-figure, .page-hero-bg');
    } else if (path.includes('gallery')) {
      destEl = document.querySelector('.case-media, .g-item, .page-hero-bg');
    } else if (path.includes('partnerships')) {
      destEl = document.querySelector('.tier-media, .pillar-media, .page-hero-bg');
    } else if (path.includes('contact')) {
      destEl = document.querySelector('.brief-card, .page-hero-bg');
    } else {
      destEl = document.querySelector('.hero .hs.on img, .hero');
    }

    if (destEl && destEl.getBoundingClientRect().height > 0) {
      destEl.style.viewTransitionName = 'portal-stage';
      destEl.setAttribute('data-vt-active', '1');
      cleanupVT(destEl, e.viewTransition);
    }
  });
})();

document.addEventListener('DOMContentLoaded', () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ── 0. LENIS MOMENTUM SCROLLING (Crisp lerp + GSAP Ticker Sync + Velocity Skew) ── */
  let lenis = null;
  if (window.Lenis && !reduce && !isMobile) {
    lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 1.0
    });
    const velMedia = document.querySelectorAll('.case-media, .rental-media, .tier-media, .pillar-img, .exh-card-media');
    velMedia.forEach(el => el.classList.add('cc-vel-media'));
    let lastSkew = 0;
    lenis.on('scroll', ({ velocity }) => {
      if (velMedia.length) {
        const target = Math.max(-1.45, Math.min(1.45, (velocity || 0) * -0.042));
        const clean = Math.abs(target) < 0.025 ? 0 : target;
        if (Math.abs(clean - lastSkew) > 0.015 || clean === 0) {
          lastSkew = clean;
          document.documentElement.style.setProperty('--scroll-skew', clean.toFixed(3) + 'deg');
        }
      }
    });
    if (window.gsap) {
      if (window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        lenis.on('scroll', ScrollTrigger.update);
      }
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const rafLenis = time => {
        lenis.raf(time);
        requestAnimationFrame(rafLenis);
      };
      requestAnimationFrame(rafLenis);
    }

    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id && id.length > 1) {
          const target = document.querySelector(id);
          if (target) {
            e.preventDefault();
            lenis.scrollTo(target, { offset: -72 });
          }
        }
      });
    });
  }

  /* ── 1. LUXURY CHROME, SVG PRIMITIVES, AMBIENT CURSOR & TACTILE AUDIO ── */
  if (!document.getElementById('cc-svg-filters')) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.id = 'cc-svg-filters';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden';
    svg.innerHTML = `<defs>
      <filter id="cc-grain" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" result="n"/>
        <feColorMatrix type="saturate" values="0" in="n"/>
      </filter>
      <filter id="cc-heat-haze" color-interpolation-filters="sRGB">
        <feTurbulence type="turbulence" baseFrequency="0.012 0.022" numOctaves="2" seed="7" result="haze"/>
        <feDisplacementMap in="SourceGraphic" in2="haze" scale="14" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>`;
    document.body.appendChild(svg);
  }

  if (!reduce && !document.querySelector('.film-grain')) {
    const fg = document.createElement('div');
    fg.className = 'film-grain';
    fg.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fg);
  }

  const hdrNode = document.querySelector('.site-header');
  let progressBar = hdrNode?.querySelector('.scroll-progress') || null;
  if (hdrNode && !progressBar) {
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    hdrNode.appendChild(progressBar);
  }

  let pill = null;
  let pillKey = null;
  const pillLabels = {
    portal: { el: 'ΑΝΟΙΓΜΑ', en: 'EXPLORE' },
    view: { el: 'ΠΡΟΒΟΛΗ', en: 'VIEW' },
    story: { el: 'ΙΣΤΟΡΙΑ', en: 'STORY' },
    drag: { el: 'ΣΥΡΕΤΕ', en: 'DRAG' },
    exhibit: { el: 'ΕΚΘΕΣΗ', en: 'EXHIBIT' }
  };
  let pillLabelEl = null;
  const refreshCursorPill = () => {
    if (!pill || !pillLabelEl) return;
    if (!pillKey || !pillLabels[pillKey]) {
      pill.classList.remove('has-label');
      pillLabelEl.textContent = '';
      return;
    }
    const lang = document.documentElement.lang === 'en' ? 'en' : 'el';
    pillLabelEl.textContent = pillLabels[pillKey][lang];
    pill.classList.add('has-label');
  };

  if (finePointer && !reduce && window.innerWidth > 900) {
    let cg = document.querySelector('.cursor-glow');
    if (!cg) {
      cg = document.createElement('div');
      cg.className = 'cursor-glow';
      cg.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cg);
    }

    let cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    let tx = cx, ty = cy, cRaf = 0;
    const renderCursor = () => {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      cg.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      if (Math.abs(tx - cx) > 0.25 || Math.abs(ty - cy) > 0.25) {
        cRaf = requestAnimationFrame(renderCursor);
      } else {
        cRaf = 0;
      }
    };

    window.addEventListener('mousemove', e => {
      tx = e.clientX;
      ty = e.clientY;
      cg.classList.add('active');
      if (!cRaf) cRaf = requestAnimationFrame(renderCursor);
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cg.classList.remove('active');
    });
  }

  /* ── 2. STATEMENT: WORD-BY-WORD CANDLELIGHT SCROLL ILLUMINATION ── */
  let leadST = null;
  function splitLead() {
    const p = document.querySelector('.st-copy .lead');
    if (!p) return;
    const lang = document.documentElement.lang || 'el';
    const txt = p.getAttribute('data-' + lang) || p.textContent;
    p.textContent = '';
    txt.split(' ').forEach((w, i, a) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w;
      p.appendChild(s);
      if (i < a.length - 1) p.appendChild(document.createTextNode(' '));
    });
    const ws = p.querySelectorAll('.w');
    if (ws.length) ws[ws.length - 1].style.color = '#F5B98A';
    if (window.gsap && window.ScrollTrigger && !reduce) {
      gsap.registerPlugin(ScrollTrigger);
      if (leadST) leadST.kill();
      leadST = gsap.to(ws, {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: { trigger: p, start: 'top 84%', end: 'bottom 52%', scrub: true }
      }).scrollTrigger;
    } else {
      ws.forEach(w => { w.style.opacity = '1'; });
    }
  }

  function syncNavRoll() {
    document.querySelectorAll('.nav-desktop a').forEach(a => {
      const sp = a.querySelector('span');
      const txt = sp ? sp.textContent.trim() : a.textContent.trim();
      if (txt) a.setAttribute('data-roll', txt);
    });
  }
  syncNavRoll();

  /* ── 3. BILINGUAL LANGUAGE ENGINE (data-el / data-en) ── */
  function setLang(l) {
    try { localStorage.setItem('lang', l); } catch (e) {}
    document.documentElement.lang = l;

    document.querySelectorAll('[data-el]').forEach(el => {
      const v = el.getAttribute('data-' + l);
      if (!v) return;
      if (el.children.length === 0) {
        if (el.textContent !== v) el.textContent = v;
      }
    });

    document.querySelectorAll('[data-alt-el]').forEach(el => {
      const v = el.getAttribute('data-alt-' + l);
      if (v && el.alt !== v) el.alt = v;
    });

    document.querySelectorAll('[data-ph-el], [data-placeholder-el]').forEach(el => {
      const v = el.getAttribute('data-ph-' + l) || el.getAttribute('data-placeholder-' + l);
      if (v) el.placeholder = v;
    });

    document.querySelectorAll('.lang-btn').forEach(b => {
      const active = b.dataset.lang === l;
      b.classList.toggle('active', active);
      b.classList.toggle('on', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    refreshCursorPill();
    syncNavRoll();

    splitLead();
    if (typeof initScrollWrite === 'function') initScrollWrite();
    if (typeof updateBriefSummary === 'function') updateBriefSummary();
    if (window.ScrollTrigger) {
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
      });
    }
  }

  document.querySelectorAll('.lang-btn').forEach(b => {
    b.addEventListener('click', () => setLang(b.dataset.lang));
  });

  /* ── 4. MOBILE NAVIGATION DRAWER & BACKDROP ── */
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuToggle && mobileNav) {
    let backdrop = document.querySelector('.nav-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'nav-backdrop';
      document.body.appendChild(backdrop);
    }
    const setNav = open => {
      mobileNav.classList.toggle('open', open);
      backdrop.classList.toggle('show', open);
      document.body.classList.toggle('nav-open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileNav.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) {
        const firstLink = mobileNav.querySelector('a');
        if (firstLink) firstLink.focus();
      }
    };
    menuToggle.addEventListener('click', () => setNav(!mobileNav.classList.contains('open')));
    backdrop.addEventListener('click', () => setNav(false));
    window.addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
    mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setNav(false)));
  }

  /* ── 5. HEADER COMPACT STATE + BACK TO TOP SVG PROGRESS RING ── */
  const hdr = document.querySelector('.site-header');
  const tt = document.querySelector('.to-top');
  if (tt && !tt.querySelector('.to-top-ring')) {
    const ns = 'http://www.w3.org/2000/svg';
    const ring = document.createElementNS(ns, 'svg');
    ring.setAttribute('class', 'to-top-ring');
    ring.setAttribute('viewBox', '0 0 44 44');
    ring.setAttribute('aria-hidden', 'true');
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', '22');
    c.setAttribute('cy', '22');
    c.setAttribute('r', '20.5');
    ring.appendChild(c);
    tt.appendChild(ring);
  }
  let scrollTick = false;
  const supportsScrollTimeline = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline', 'scroll()');
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const prog = Math.min(1, Math.max(0, y / maxS));
      if (hdr) hdr.classList.toggle('compact', y > 50);
      if (tt) {
        tt.classList.toggle('show', y > window.innerHeight * 0.9);
        tt.style.setProperty('--tt-prog', prog.toFixed(4));
      }
      if (progressBar && !supportsScrollTimeline) {
        progressBar.style.setProperty('--sp', prog.toFixed(4));
      }
      scrollTick = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (tt) {
    tt.addEventListener('click', () => {
      if (lenis && !reduce) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ── 6. HERO SLIDESHOW & VIEWPORT OPTIMIZATION ── */
  const slides = [...document.querySelectorAll('.hs')];
  const dots = [...document.querySelectorAll('.hero-dots i')];
  if (slides.length) {
    let si = 0;
    let slideTimer = null;
    const showSlide = i => {
      slides.forEach((s, k) => {
        const active = k === i;
        s.classList.toggle('on', active);
        const vid = s.querySelector('video');
        if (vid && active) {
          const p = vid.play();
          if (p && p.catch) p.catch(() => {});
        }
      });
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    const scheduleNext = () => {
      if (reduce || slides.length <= 1) return;
      clearTimeout(slideTimer);
      const isVideo = slides[si].classList.contains('hs-video');
      slideTimer = setTimeout(() => {
        si = (si + 1) % slides.length;
        showSlide(si);
        scheduleNext();
      }, isVideo ? 7500 : 6500);
    };
    showSlide(0);
    scheduleNext();
    dots.forEach((d, k) => {
      d.style.cursor = 'pointer';
      d.addEventListener('click', () => { si = k; showSlide(si); scheduleNext(); });
    });
  }

  const heroEl = document.querySelector('.hero');
  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      heroEl.classList.toggle('cc-off', !es[0].isIntersecting);
    }).observe(heroEl);
  }

  /* ── 7. ATMOSPHERE & EDITORIAL REEL VIDEOS LAZY AUTOPLAY ── */
  const ambientVideos = [...document.querySelectorAll('.atmo-bg video, .st-reel video, .story-fig-float video, .split-img-secondary video, .contact-reel video, .reel-card video')];
  if (ambientVideos.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        const vid = e.target;
        if (e.isIntersecting) {
          if (!vid.getAttribute('src') && vid.dataset.src) {
            vid.src = vid.dataset.src;
          }
          vid.addEventListener('playing', () => vid.classList.add('on'), { once: true });
          const p = vid.play();
          if (p && p.catch) p.catch(() => vid.classList.add('on'));
          vid.classList.add('on');
        } else if (vid.src) {
          vid.pause();
        }
      });
    }, { rootMargin: '200px' });
    ambientVideos.forEach(vid => io.observe(vid));
  }

  /* ── 8. SERVICES: STICKY ARCH IMAGE CROSSFADE + PORTAL HOVER SYNC ── */
  const svImgs = [...document.querySelectorAll('.sv-img')];
  const svPanels = [...document.querySelectorAll('.sv-panel')];
  const svBgs = [...document.querySelectorAll('.sv-bgi')];

  if (svPanels.length && svImgs.length) {
    svPanels.forEach(p => {
      if (p.querySelector('.sv-card-img')) return;
      const fig = document.querySelector('.sv-img[data-k="' + p.dataset.k + '"]');
      if (fig) {
        const c = document.createElement('div');
        c.className = 'sv-card-img';
        c.innerHTML = fig.innerHTML;
        p.prepend(c);
      }
    });

    if (svImgs.length > svPanels.length) {
      let svIdx = 0;
      const svShow = idx => {
        svImgs.forEach((f, i) => f.classList.toggle('is-on', i === idx));
      };
      svShow(0);
      if (!reduce) {
        let svVisible = true;
        const svSec = document.getElementById('services');
        if (svSec && 'IntersectionObserver' in window) {
          new IntersectionObserver(es => {
            svVisible = es[0].isIntersecting;
          }, { rootMargin: '120px' }).observe(svSec);
        }
        setInterval(() => {
          if (!svVisible) return;
          svIdx = (svIdx + 1) % svImgs.length;
          svShow(svIdx);
        }, 3200);
      }
    } else {
      let svCur = '';
      const svSet = k => {
        if (!k || k === svCur) return;
        svCur = k;
        svImgs.forEach(f => f.classList.toggle('is-on', f.dataset.k === k));
        svBgs.forEach(f => f.classList.toggle('is-on', f.dataset.k === k));
      };

      let svTick = false;
      const svCheck = () => {
        svTick = false;
        const mid = window.innerHeight / 2;
        let k = svPanels[0].dataset.k;
        for (const p of svPanels) {
          const t = p.querySelector('.sv-title');
          if (t && t.getBoundingClientRect().top <= mid) k = p.dataset.k;
        }
        svSet(k);
      };
      window.addEventListener('scroll', () => {
        if (!svTick) {
          svTick = true;
          requestAnimationFrame(svCheck);
        }
      }, { passive: true });
      svCheck();
    }
  }

  /* ── 8b. SERVICES SHOWCASE PHOTO/VIDEO SMOOTH ROTATOR (services.html) ── */
  document.querySelectorAll('.showcase-rotator').forEach(box => {
    const items = [...box.querySelectorAll(':scope > img, :scope > video')];
    if (items.length < 2 || reduce) return;
    let idx = 0;
    let visible = false;
    let timer = null;

    const activate = nextIdx => {
      idx = nextIdx;
      items.forEach((el, i) => {
        const on = i === idx;
        el.classList.toggle('is-on', on);
        if (el.tagName === 'VIDEO') {
          if (on) {
            if (!el.getAttribute('src') && el.dataset.src) el.setAttribute('src', el.dataset.src);
            const p = el.play();
            if (p && p.catch) p.catch(() => {});
          } else {
            el.pause();
          }
        }
      });
    };

    const tick = () => {
      clearTimeout(timer);
      if (!visible) return;
      const isVid = items[idx].tagName === 'VIDEO';
      timer = setTimeout(() => {
        activate((idx + 1) % items.length);
        tick();
      }, isVid ? 6500 : 4500);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) {
          tick();
        } else {
          clearTimeout(timer);
          items.forEach(el => { if (el.tagName === 'VIDEO') el.pause(); });
        }
      }, { rootMargin: '120px' }).observe(box);
    } else {
      visible = true;
      tick();
    }
  });

  /* Also sync background blur when hovering 3D Portal Cards */
  document.querySelectorAll('.portal-card[data-k]').forEach(card => {
    card.addEventListener('mouseenter', () => {
      const k = card.dataset.k;
      svBgs.forEach(f => f.classList.toggle('is-on', f.dataset.k === k));
    });
  });

  /* ── 9. STATEMENT: ARCH SCROLL REVEAL, COUNTER & RISING GOLDEN EMBERS ── */
  const facts = document.querySelector('.facts');
  if (facts && 'IntersectionObserver' in window) {
    const cnt = facts.querySelector('.count');
    let cntRaf = 0;
    new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) {
          facts.classList.add('drawn');
          if (!cnt || reduce) return;
          cancelAnimationFrame(cntRaf);
          const to = +(cnt.dataset.to || 10);
          const suffix = cnt.dataset.suffix || '';
          const t0 = performance.now();
          const step = t => {
            const k = Math.min(1, (t - t0) / 950);
            cnt.textContent = Math.round(to * (1 - Math.pow(1 - k, 2))) + suffix;
            if (k < 1) cntRaf = requestAnimationFrame(step);
          };
          cntRaf = requestAnimationFrame(step);
        }
      });
    }, { threshold: 0.3 }).observe(facts);
  }

  function motionST() {
    if (!window.gsap || !window.ScrollTrigger || reduce) {
      const arch = document.querySelector('.st-arch');
      if (arch) arch.style.clipPath = 'none';
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const arch = document.querySelector('.st-arch');
    if (arch) {
      gsap.to('.st-arch', {
        clipPath: 'inset(0% 0 0 0 round 18px)',
        ease: 'none',
        scrollTrigger: { trigger: '.statement', start: 'top 85%', end: 'top 25%', scrub: true }
      });
      gsap.to('.st-arch img', {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    if (exhSec && typeof exhSec._initMotion === 'function') {
      exhSec._initMotion();
    }

    /* Scroll-Written Character-by-Character Reveal (Atmosphere Quote & Section Headlines) */
    if (typeof initScrollWrite === 'function') initScrollWrite();

    /* Distinct Section Signatures: About Glass Card Blur-to-Sharp Focus */
    const abCard = document.querySelector('.about .ab-card');
    if (abCard && !isMobile) {
      gsap.fromTo(abCard,
        { opacity: 0.35, y: 34, filter: 'blur(8px)' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          ease: 'power2.out',
          scrollTrigger: { trigger: '.about', start: 'top 78%', end: 'top 35%', scrub: 0.5 }
        }
      );
    }

    /* Kinetic Typography (Editorial Serif Headlines breathe with scroll) */
    if (!isMobile) {
      document.querySelectorAll('.sec-head h2, .about h2, .cta-banner h2').forEach(h => {
        gsap.fromTo(h,
          { y: 18, letterSpacing: '0.02em' },
          {
            y: 0,
            letterSpacing: '-0.01em',
            ease: 'none',
            scrollTrigger: { trigger: h, start: 'top 92%', end: 'top 45%', scrub: 0.6 }
          }
        );
      });
    }

    /* Architectural 10px Frame Figures - Perspective Scroll Reveal & Inner Image Scale */
    document.querySelectorAll('.showcase-figure, .story-fig-main, .split-img-primary').forEach(fig => {
      gsap.fromTo(fig,
        { clipPath: 'inset(18% 0 0 0 round 10px)', y: 36 },
        {
          clipPath: 'inset(0% 0 0 0 round 10px)',
          y: 0,
          duration: 1.35,
          ease: 'expo.out',
          scrollTrigger: { trigger: fig, start: 'top 88%', toggleActions: 'play none none none' }
        }
      );
      const im = fig.querySelector('img');
      if (im && !isMobile) {
        gsap.fromTo(im, { scale: 1.14 }, {
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }
    });

    /* Staggered 3D Perspective Card Grids */
    document.querySelectorAll('.portal-grid, .rental-grid, .tier-grid, .pillar-grid, .case-grid').forEach(gridEl => {
      const cards = gridEl.querySelectorAll('.portal-card, .rental-card, .tier-card, .pillar-card, .case-card');
      if (cards.length) {
        gsap.fromTo(cards,
          { opacity: 0, y: 42, rotateX: 8, transformPerspective: 1200 },
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            duration: 1.15,
            stagger: 0.11,
            ease: 'power3.out',
            clearProps: 'transform,rotateX,transformPerspective',
            scrollTrigger: { trigger: gridEl, start: 'top 86%', toggleActions: 'play none none none' }
          }
        );
      }
    });

    if (!isMobile) {
      if (document.querySelector('.ab-bg') && document.querySelector('.about')) {
        gsap.fromTo('.ab-bg', { yPercent: -6 }, {
          yPercent: 6, ease: 'none',
          scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }
      if (document.querySelector('.aud-bg') && document.querySelector('.aud')) {
        gsap.fromTo('.aud-bg', { yPercent: -5 }, {
          yPercent: 5, ease: 'none',
          scrollTrigger: { trigger: '.aud', start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }
      document.querySelectorAll('[data-parallax]').forEach(el => {
        gsap.fromTo(el, { y: 32 }, {
          y: -32, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }

    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => {
        ScrollTrigger.refresh();
        if (lenis) lenis.resize();
      }, { once: true });
    }
  }

  /* Rising Embers (Warm Candle-Light Particles on all <canvas class="embers">) */
  (function initEmbers() {
    const canvases = document.querySelectorAll('.embers');
    if (!canvases.length || reduce) return;
    canvases.forEach(cv => {
      const cx = cv.getContext('2d');
      let W = 0, H = 0, P = [], raf = 0, on = false;
      const N = isMobile ? 18 : 36;
      const size = () => {
        const r = cv.getBoundingClientRect();
        const d = Math.min(window.devicePixelRatio || 1, 2);
        W = r.width || window.innerWidth;
        H = r.height || 600;
        cv.width = W * d;
        cv.height = H * d;
        cx.setTransform(d, 0, 0, d, 0, 0);
      };
      const spawn = y => ({
        x: Math.random() * W,
        y: y ?? H + 20,
        r: 6 + Math.random() * 22,
        v: 0.16 + Math.random() * 0.46,
        a: 0.07 + Math.random() * 0.16,
        ph: Math.random() * 6.28,
        dr: (Math.random() - 0.5) * 0.3
      });
      const loop = t => {
        cx.clearRect(0, 0, W, H);
        for (const p of P) {
          p.y -= p.v;
          p.x += p.dr + Math.sin(t / 1400 + p.ph) * 0.2;
          const fl = 0.75 + Math.sin(t / 180 + p.ph) * 0.25;
          const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          g.addColorStop(0, `rgba(240,170,100,${p.a * fl * 1.7})`);
          g.addColorStop(1, 'rgba(231,161,94,0)');
          cx.fillStyle = g;
          cx.beginPath();
          cx.arc(p.x, p.y, p.r, 0, 6.29);
          cx.fill();
          if (p.y < -30) Object.assign(p, spawn());
        }
        raf = requestAnimationFrame(loop);
      };
      size();
      for (let i = 0; i < N; i++) P.push(spawn(Math.random() * H));
      window.addEventListener('resize', size, { passive: true });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => {
          es.forEach(e => {
            const v = e.intersectionRatio > 0;
            if (v && !on) { on = true; raf = requestAnimationFrame(loop); }
            else if (!v && on) { on = false; cancelAnimationFrame(raf); }
          });
        }, { threshold: [0, 0.001] }).observe(cv);
      }
    });
  })();

  /* WebGL Liquid Candlelight & Molten Amber Shader (<canvas class="liquid-shader">) */
  (function initLiquidShader() {
    const cv = document.querySelector('.liquid-shader');
    if (!cv || reduce) return;
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const vsSrc = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
    const fsSrc = `
      precision mediump float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_scroll;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i = 0; i < 4; i++){
          v += a * noise(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main(){
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        vec2 p = (gl_FragCoord.xy - 0.5 * u_res.xy) / min(u_res.x, u_res.y);
        vec2 m = (u_mouse - 0.5) * 0.6;
        float sc = u_scroll * 1.4;
        p.y -= sc * 0.14;
        float t = u_time * 0.14 + sc * 0.45;

        vec2 q = vec2(fbm(p * 1.4 + t + m), fbm(p * 1.4 + vec2(5.2, 1.3) - t * 0.8));
        float f = fbm(p * 1.8 + 1.6 * q + vec2(1.7, 9.2) + t * 0.5);

        float glow = smoothstep(0.32, 0.88, f);
        float rim = smoothstep(0.55, 0.92, f) - smoothstep(0.72, 0.98, f);

        vec3 night = vec3(0.039, 0.078, 0.157);   // #0A1428
        vec3 amber = vec3(0.906, 0.459, 0.169);   // #E7752B
        vec3 gold  = vec3(0.851, 0.608, 0.322);   // #D99B52

        vec3 col = mix(night * 0.2, amber * 0.55, glow);
        col += gold * rim * 0.65;

        float dist = length(uv - u_mouse);
        col += gold * exp(-dist * 4.5) * 0.22;

        gl_FragColor = vec4(col, glow * 0.65);
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uScroll = gl.getUniformLocation(prog, 'u_scroll');

    let mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, sc = 0, tsc = 0, raf = 0, on = false;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(1, (r.width || window.innerWidth) * dpr);
      cv.height = Math.max(1, (r.height || window.innerHeight) * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', () => {
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      tsc = Math.min(1, Math.max(0, window.scrollY / maxS));
    }, { passive: true });
    if (finePointer) {
      window.addEventListener('pointermove', e => {
        tx = e.clientX / window.innerWidth;
        ty = 1.0 - (e.clientY / window.innerHeight);
      }, { passive: true });
    }

    const render = t => {
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      sc += (tsc - sc) * 0.06;
      gl.uniform1f(uTime, t * 0.001);
      gl.uniform2f(uMouse, mx, my);
      if (uScroll) gl.uniform1f(uScroll, sc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        const vis = es[0].isIntersecting;
        if (vis && !on) { on = true; raf = requestAnimationFrame(render); }
        else if (!vis && on) { on = false; cancelAnimationFrame(raf); }
      }, { threshold: 0.01 }).observe(cv);
    } else {
      raf = requestAnimationFrame(render);
    }
  })();

  /* ── 9b. FULL-SCREEN HORIZONTAL EXHIBITION (Awwwards Digital Lookbook) ── */
  const exhSec = document.getElementById('exhibition');
  let exhPinST = null;
  if (exhSec) {
    const exhViewport = document.getElementById('exhViewport');
    const exhTrack = document.getElementById('exhTrack');
    const exhSlides = [...exhSec.querySelectorAll('.exh-slide')];
    const exhDots = [...exhSec.querySelectorAll('.exh-dot')];
    const exhCur = document.getElementById('exhCur');
    const exhFill = document.getElementById('exhFill');
    let curIdx = -1;

    const setExhActive = idx => {
      const clamped = Math.max(0, Math.min(exhSlides.length - 1, idx));
      if (clamped === curIdx) return;
      curIdx = clamped;
      if (exhCur) exhCur.textContent = String(clamped + 1).padStart(2, '0');
      exhDots.forEach((d, k) => d.classList.toggle('is-active', k === clamped));
      exhSlides.forEach((s, k) => s.classList.toggle('is-active', k === clamped));
    };
    setExhActive(0);

    exhDots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        if (exhPinST && window.matchMedia('(min-width: 901px)').matches) {
          const frac = exhSlides.length > 1 ? i / (exhSlides.length - 1) : 0;
          const targetY = exhPinST.start + frac * (exhPinST.end - exhPinST.start);
          if (lenis) lenis.scrollTo(targetY, { duration: 1.05 });
          else window.scrollTo({ top: targetY, behavior: reduce ? 'auto' : 'smooth' });
        } else if (exhViewport && exhSlides[i]) {
          exhViewport.scrollTo({
            left: exhSlides[i].offsetLeft - 24,
            behavior: reduce ? 'auto' : 'smooth'
          });
          setExhActive(i);
        }
      });
    });

    if (exhViewport) {
      let mobTick = false;
      exhViewport.addEventListener('scroll', () => {
        if (window.matchMedia('(min-width: 901px)').matches || mobTick) return;
        mobTick = true;
        requestAnimationFrame(() => {
          const mid = exhViewport.scrollLeft + exhViewport.clientWidth / 2;
          let best = 0, minDist = Infinity;
          exhSlides.forEach((s, idx) => {
            const center = s.offsetLeft + s.offsetWidth / 2;
            const d = Math.abs(center - mid);
            if (d < minDist) { minDist = d; best = idx; }
          });
          setExhActive(best);
          mobTick = false;
        });
      }, { passive: true });
    }

    exhSec._initMotion = () => {
      if (!window.gsap || !window.ScrollTrigger || reduce || !exhTrack || !exhSlides.length) return;
      const bgWord = document.getElementById('exhBgWord');
      const mm = gsap.matchMedia();
      mm.add('(min-width: 901px)', () => {
        const getDist = () => Math.max(1, exhTrack.scrollWidth - window.innerWidth);
        const horTween = gsap.to(exhTrack, {
          x: () => -getDist(),
          ease: 'none',
          scrollTrigger: {
            trigger: exhSec,
            pin: '.exh-pin',
            start: 'top top',
            end: () => '+=' + getDist(),
            scrub: 0.75,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefresh: self => { exhPinST = self; },
            onUpdate: self => {
              if (exhFill) exhFill.style.transform = `scaleX(${self.progress.toFixed(4)})`;
              const idx = Math.round(self.progress * (exhSlides.length - 1));
              setExhActive(idx);
            }
          }
        });
        exhPinST = horTween.scrollTrigger;

        if (bgWord) {
          gsap.fromTo(bgWord, { xPercent: 4, yPercent: -50 }, {
            xPercent: -24,
            yPercent: -50,
            ease: 'none',
            scrollTrigger: {
              trigger: exhSec,
              start: 'top bottom',
              end: () => '+=' + (getDist() + window.innerHeight),
              scrub: true,
              invalidateOnRefresh: true
            }
          });
        }

        exhSlides.forEach(slide => {
          const img = slide.querySelector('.exh-img-wrap img');
          const meta = slide.querySelector('.exh-meta');
          if (img) {
            gsap.fromTo(img, { xPercent: -6 }, {
              xPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: slide,
                containerAnimation: horTween,
                start: 'left right',
                end: 'right left',
                scrub: true
              }
            });
          }
          if (meta) {
            gsap.fromTo(meta, { x: 64 }, {
              x: -64,
              ease: 'none',
              scrollTrigger: {
                trigger: slide,
                containerAnimation: horTween,
                start: 'left right',
                end: 'right left',
                scrub: true
              }
            });
          }
        });

        return () => { exhPinST = null; };
      });
    };
  }

  /* ── 9c. BEFORE / AFTER DAYLIGHT -> CANDLELIGHT SLIDER ── */
  const cmpBox = document.getElementById('compareBox');
  if (cmpBox) {
    const range = cmpBox.querySelector('.cmp-range');
    if (range) {
      range.addEventListener('input', () => {
        cmpBox.style.setProperty('--pos', `${range.value}%`);
      });
    }
    const cmpBefore = cmpBox.querySelector('.cmp-before');
    const cmpAfter = cmpBox.querySelector('.cmp-after');
    document.querySelectorAll('.cmp-scene').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.cmp-scene').forEach(b => b.classList.toggle('is-active', b === btn));
        const src = btn.dataset.src;
        if (src && cmpBefore && cmpAfter) {
          cmpBefore.src = src;
          cmpAfter.src = src;
        }
      });
    });
  }

  /* ── 10. 3D PERSPECTIVE TILT ENGINE ([data-tilt]) ── */
  if (finePointer && !reduce) {
    document.querySelectorAll('[data-tilt]').forEach(el => {
      let tRaf = 0;
      el.addEventListener('mousemove', e => {
        if (tRaf) cancelAnimationFrame(tRaf);
        tRaf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          const rx = (0.5 - y) * 9.5; // deep 3D architectural perspective tilt
          const ry = (x - 0.5) * 9.5;
          el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
          el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
          el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
        });
      }, { passive: true });
      el.addEventListener('mouseleave', () => {
        if (tRaf) cancelAnimationFrame(tRaf);
        el.style.transform = '';
      });
    });
  }

  /* ── 10b. LIQUID SPRING BUTTONS (Cursor Sheen --bx/--by + Damped Spring Glide) ── */
  if (finePointer && !reduce) {
    document.querySelectorAll('.btn, .g-filter, .chip-btn, .anchor-pill, .h-call, .to-top').forEach(btn => {
      let tx = 0, ty = 0, cx = 0, cy = 0, rafId = 0;
      const tick = () => {
        cx += (tx - cx) * 0.16;
        cy += (ty - cy) * 0.16;
        btn.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
        if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
          if (tx === 0 && ty === 0) btn.style.transform = '';
        }
      };
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const bx = ((e.clientX - r.left) / r.width) * 100;
        const by = ((e.clientY - r.top) / r.height) * 100;
        btn.style.setProperty('--bx', `${bx.toFixed(1)}%`);
        btn.style.setProperty('--by', `${by.toFixed(1)}%`);
        const strength = btn.classList.contains('btn') ? 0.24 : 0.16;
        tx = (e.clientX - (r.left + r.width / 2)) * strength;
        ty = (e.clientY - (r.top + r.height / 2)) * strength;
        if (!rafId) rafId = requestAnimationFrame(tick);
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        tx = 0;
        ty = 0;
        if (!rafId) rafId = requestAnimationFrame(tick);
      });
    });
  }

  /* ── 11. SCENT & WAX ALCHEMY TABS + OLFACTORY RESONANCE (atelier.html) ── */
  const scentTabs = [...document.querySelectorAll('.scent-tab')];
  const scentPanels = [...document.querySelectorAll('.scent-panel')];
  const olfVis = document.getElementById('olfactoryVis');
  const olfValTop = document.getElementById('olfValTop');
  const olfValHeart = document.getElementById('olfValHeart');
  const olfValBase = document.getElementById('olfValBase');
  const olfWeights = {
    '01': { top: 0.35, heart: 0.40, base: 0.25 },
    '02': { top: 0.30, heart: 0.45, base: 0.25 },
    '03': { top: 0.25, heart: 0.40, base: 0.35 },
    '04': { top: 0.40, heart: 0.30, base: 0.30 }
  };
  function updateOlfactory(id) {
    const w = olfWeights[id] || olfWeights['01'];
    if (olfVis) {
      olfVis.dataset.scent = id;
      olfVis.style.setProperty('--w-top', w.top);
      olfVis.style.setProperty('--w-heart', w.heart);
      olfVis.style.setProperty('--w-base', w.base);
    }
    if (olfValTop) olfValTop.textContent = Math.round(w.top * 100) + '%';
    if (olfValHeart) olfValHeart.textContent = Math.round(w.heart * 100) + '%';
    if (olfValBase) olfValBase.textContent = Math.round(w.base * 100) + '%';
  }
  if (scentTabs.length && scentPanels.length) {
    updateOlfactory('01');
    scentTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.scent;
        scentTabs.forEach(t => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        scentPanels.forEach(panel => {
          const match = panel.dataset.scent === target;
          panel.classList.toggle('is-active', match);
          panel.hidden = !match;
        });
        updateOlfactory(target);
      });
    });
  }

  /* ── 12. GALLERY FILTERING (CANDLE-LIGHT ROW REVEAL) & LIGHTBOX ── */
  const items = [...document.querySelectorAll('.g-item')];
  const grid = document.querySelector('.g-grid');
  const gwrap = document.querySelector('.g-wrap');
  const gImg = document.querySelector('.g-bg-img');

  if (grid && items.length) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es, o) => {
        if (es[0].isIntersecting) {
          items.forEach(it => {
            const im = it.querySelector('img');
            if (im) {
              im.loading = 'eager';
              if (im.decode) im.decode().catch(() => {});
            }
          });
          o.disconnect();
        }
      }, { rootMargin: '800px' }).observe(grid);
    }

    let gBusy = false, gWant = null, gCur = 'all';
    const shown = () => items.filter(i => getComputedStyle(i).display !== 'none');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const gSteps = { all: 1.5, w: 1.33, v: 1.16, c: 1.0 };

    const gCamera = f => {
      if (!gImg || reduce) return;
      gCur = f;
      gImg.style.transform = `scale(${gSteps[f] || 1.25})`;
    };

    async function gFilter(f, btn) {
      document.querySelectorAll('.g-filters .g-filter').forEach(x => {
        const active = x === btn;
        x.classList.toggle('on', active);
        x.classList.toggle('is-active', active);
      });
      if (f !== gCur) gCamera(f);
      if (gBusy) { gWant = [f, btn]; return; }
      gBusy = true;

      const apply = () => {
        grid.classList.toggle('is-filtered', f !== 'all');
        items.forEach(it => {
          const hide = f !== 'all' && it.dataset.cat && it.dataset.cat !== f;
          it.classList.toggle('hide', hide);
        });
        if (f !== 'all') grid.classList.add('all');
      };

      if (reduce || !grid.animate || !gwrap) {
        apply();
        gBusy = false;
        return;
      }

      const h0 = gwrap.offsetHeight;
      gwrap.style.height = h0 + 'px';
      await grid.animate(
        [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)' }],
        { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }
      ).finished;

      apply();
      const inn = shown();
      inn.forEach(it => { it.style.clipPath = 'inset(100% 0 0 0)'; });
      await Promise.race([
        Promise.all(inn.map(it => {
          const im = it.querySelector('img');
          return !im || im.complete ? Promise.resolve() : im.decode().catch(() => {});
        })),
        wait(500)
      ]);

      const h1 = grid.offsetHeight;
      void gwrap.offsetHeight;
      gwrap.style.height = h1 + 'px';
      grid.getAnimations().forEach(a => a.cancel());

      const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length);
      await Promise.all(inn.map((it, i) => {
        const d = (Math.floor(i / cols) * 85) + (i % cols) * 40;
        it.style.clipPath = '';
        const im = it.querySelector('img');
        if (im) {
          im.animate(
            [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }],
            { duration: 1100, delay: d, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
          );
        }
        return it.animate(
          [{ clipPath: 'inset(100% 0 0 0)', opacity: 0.5 }, { clipPath: 'inset(0% 0 0 0)', opacity: 1 }],
          { duration: 760, delay: d, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }
        ).finished;
      }));

      gwrap.style.height = '';
      gBusy = false;
      if (gWant) {
        const [nf, nb] = gWant;
        gWant = null;
        gFilter(nf, nb);
      }
    }

    document.querySelectorAll('.g-filters .g-filter').forEach(b => {
      b.addEventListener('click', () => gFilter(b.dataset.f || 'all', b));
    });

    const moreBtn = document.querySelector('.g-more-btn');
    if (moreBtn) {
      moreBtn.addEventListener('click', () => grid.classList.add('all'));
    }
  }

  /* Unified Lightbox with Real FLIP Morph (supports <dialog class="lb"> and <div id="lightbox">) */
  const lb = document.getElementById('lightbox') || document.querySelector('.lb');
  if (lb) {
    const lbi = lb.querySelector('img');
    const lbc = lb.querySelector('.lb-cap');
    let li = 0, lbList = [], lbClosing = false, lbToken = 0;

    const visItems = () => items.filter(i => !i.classList.contains('hide') && getComputedStyle(i).display !== 'none');

    const openLb = (i, list, navDir = 0) => {
      if (lbClosing) return;
      if (list && list.length) lbList = list;
      if (!lbList.length) return;
      const wasOpen = lb.open || lb.classList.contains('lb-open');
      li = (i + lbList.length) % lbList.length;
      const cur = lbList[li];
      const imgEl = cur.querySelector('img');
      const fromRect = (!wasOpen && imgEl && !reduce && lbi && lbi.animate) ? imgEl.getBoundingClientRect() : null;
      const thumbSrc = imgEl ? (imgEl.currentSrc || imgEl.src) : '';
      const fullSrc = cur.dataset.full || thumbSrc || '';
      const token = ++lbToken;

      if (lbi) {
        lbi.getAnimations().forEach(a => a.cancel());
        // Show thumb immediately so dimensions exist frame-1, then upgrade seamlessly to fullSrc
        lbi.src = thumbSrc || fullSrc;
        lbi.alt = imgEl ? imgEl.alt : '';
        if (fullSrc && fullSrc !== thumbSrc) {
          const hi = new Image();
          hi.onload = () => {
            if (token === lbToken && (lb.open || lb.classList.contains('lb-open'))) {
              lbi.src = fullSrc;
            }
          };
          hi.src = fullSrc;
        }
      }
      if (lbc) {
        const lang = document.documentElement.lang || 'el';
        const cap = cur.getAttribute('data-cap-' + lang) || '';
        lbc.textContent = cap;
      }

      if (typeof lb.showModal === 'function' && lb.tagName === 'DIALOG') {
        if (!lb.open) lb.showModal();
      } else {
        lb.classList.add('lb-open');
        lb.setAttribute('aria-hidden', 'false');
      }

      if (!reduce && lbi && lbi.animate) {
        if (fromRect && fromRect.width > 10) {
          requestAnimationFrame(() => {
            const toRect = lbi.getBoundingClientRect();
            if (toRect.width > 10 && toRect.height > 10) {
              const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
              const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
              const sx = fromRect.width / toRect.width;
              const sy = fromRect.height / toRect.height;
              lb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
              lbi.animate(
                [{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }],
                { duration: 600, easing: 'cubic-bezier(.19, 1, .22, 1)' }
              );
              if (lbc) {
                lbc.animate(
                  [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
                  { duration: 420, delay: 140, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }
                );
              }
            }
          });
        } else if (navDir !== 0) {
          lbi.animate(
            [{ opacity: 0.25, transform: `translateX(${navDir * 28}px) scale(.985)` }, { opacity: 1, transform: 'none' }],
            { duration: 380, easing: 'cubic-bezier(.19, 1, .22, 1)' }
          );
        }
      }
    };

    const finishClose = () => {
      lbClosing = false;
      if (typeof lb.close === 'function' && lb.tagName === 'DIALOG' && lb.open) {
        lb.close();
      } else {
        lb.classList.remove('lb-open');
        lb.setAttribute('aria-hidden', 'true');
      }
    };

    const closeLb = () => {
      if (lbClosing) return;
      const cur = lbList[li];
      const targetImg = cur ? cur.querySelector('img') : null;
      const toRect = targetImg ? targetImg.getBoundingClientRect() : null;
      const inView = toRect && toRect.width > 10 && toRect.bottom > 0 && toRect.top < window.innerHeight;
      if (!reduce && lbi && lbi.animate && inView) {
        const fromRect = lbi.getBoundingClientRect();
        if (fromRect.width > 10 && fromRect.height > 10) {
          lbClosing = true;
          const dx = (toRect.left + toRect.width / 2) - (fromRect.left + fromRect.width / 2);
          const dy = (toRect.top + toRect.height / 2) - (fromRect.top + fromRect.height / 2);
          const sx = toRect.width / fromRect.width;
          const sy = toRect.height / fromRect.height;
          if (lbc) lbc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
          const imgAnim = lbi.animate(
            [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.7 }],
            { duration: 420, easing: 'cubic-bezier(.4, 0, .2, 1)' }
          );
          lb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: 40, easing: 'ease', fill: 'forwards' });
          let settled = false;
          const done = () => {
            if (settled) return;
            settled = true;
            lb.getAnimations().forEach(a => a.cancel());
            if (lbc) lbc.getAnimations().forEach(a => a.cancel());
            lbi.getAnimations().forEach(a => a.cancel());
            finishClose();
          };
          imgAnim.finished.then(done).catch(done);
          setTimeout(done, 480);
          return;
        }
      }
      finishClose();
    };

    items.forEach(it => {
      it.addEventListener('click', () => {
        const v = visItems();
        openLb(Math.max(0, v.indexOf(it)), v);
      });
    });

    const stItems = [...document.querySelectorAll('.st-it')];
    if (stItems.length) {
      const half = Math.max(1, Math.floor(stItems.length / 2));
      const stUnique = stItems.slice(0, half);
      stItems.forEach((it, idx) => {
        it.addEventListener('click', () => openLb(idx % stUnique.length, stUnique));
      });
    }

    const btnClose = lb.querySelector('.lb-x, .lb-close');
    const btnPrev = lb.querySelector('.lb-p, .lb-prev');
    const btnNext = lb.querySelector('.lb-n, .lb-next');
    if (btnClose) btnClose.addEventListener('click', closeLb);
    if (btnPrev) btnPrev.addEventListener('click', () => openLb(li - 1, null, -1));
    if (btnNext) btnNext.addEventListener('click', () => openLb(li + 1, null, 1));

    lb.addEventListener('click', e => {
      if (e.target === lb || e.target.classList.contains('lb-in')) closeLb();
    });

    window.addEventListener('keydown', e => {
      const isOpen = lb.open || lb.classList.contains('lb-open');
      if (!isOpen) return;
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') openLb(li - 1, null, -1);
      if (e.key === 'ArrowRight') openLb(li + 1, null, 1);
    });
  }

  /* ── 13. FAQ ACCORDION (contact.html) ── */
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const ans = item ? item.querySelector('.faq-a') : null;
      if (!item || !ans) return;
      const isOpen = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      ans.hidden = !isOpen;
    });
  });

  /* ── 14. CONTACT SUBMISSION HELPER & LIGHTING BRIEF BUILDER (contact.html) ── */
  const submitContactEndpoint = async payload => {
    const endpoints = ['/api/contact', PATH_ROOT + 'contact.php'];
    for (let i = 0; i < endpoints.length; i++) {
      try {
        const res = await fetch(endpoints[i], {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        const raw = await res.text();
        if (res.status === 404 || res.status === 405 || res.status === 501 || !ct.includes('application/json') || raw.trim().startsWith('<?php')) {
          continue;
        }
        const data = JSON.parse(raw);
        if (data && data.unavailable) continue;
        if (!res.ok || !data.success) {
          return { ok: false, message: data.message || '', unavailable: res.status >= 500 };
        }
        return { ok: true, message: data.message || '' };
      } catch (_) {}
    }
    return { unavailable: true };
  };

  const briefForm = document.getElementById('briefForm');
  let updateBriefSummary = null;
  if (briefForm) {
    let briefLoadedAt = Math.floor(Date.now() / 1000);
    const chips = [...briefForm.querySelectorAll('.chip-btn')];
    const scaleEl = document.getElementById('briefScale');
    const dateEl = document.getElementById('briefDate');
    const locEl = document.getElementById('briefLocation');
    const aesthEl = document.getElementById('briefAesthetic');
    const summaryText = document.getElementById('briefSummaryText');
    const confirmBox = document.getElementById('briefConfirmation');
    const mailtoLink = document.getElementById('briefMailto');

    updateBriefSummary = () => {
      if (!summaryText) return;
      const lang = document.documentElement.lang || 'el';
      const activeChip = briefForm.querySelector('.chip-btn.is-active') || chips[0];
      const service = activeChip ? (activeChip.getAttribute('data-value-' + lang) || activeChip.textContent) : '';
      const scaleOpt = scaleEl && scaleEl.selectedOptions[0];
      const scale = scaleOpt ? (scaleOpt.getAttribute('data-' + lang) || scaleOpt.textContent) : '';
      const locOpt = locEl && locEl.selectedOptions[0];
      const loc = locOpt ? (locOpt.getAttribute('data-' + lang) || locOpt.textContent) : '';
      const aesthOpt = aesthEl && aesthEl.selectedOptions[0];
      const aesth = aesthOpt ? (aesthOpt.getAttribute('data-' + lang) || aesthOpt.textContent) : '';
      const dateVal = dateEl && dateEl.value.trim() ? ` • ${dateEl.value.trim()}` : '';

      summaryText.textContent = lang === 'en'
        ? `Selected Brief: ${service} • ${scale} • ${loc}${dateVal} • ${aesth}`
        : `Επιλεγμένο Brief: ${service} • ${scale} • ${loc}${dateVal} • ${aesth}`;
    };

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.toggle('is-active', c === chip));
        updateBriefSummary();
      });
    });

    [scaleEl, dateEl, locEl, aesthEl].forEach(inp => {
      if (inp) {
        inp.addEventListener('change', updateBriefSummary);
        inp.addEventListener('input', updateBriefSummary);
      }
    });

    briefForm.addEventListener('submit', async e => {
      e.preventDefault();
      const lang = document.documentElement.lang || 'el';
      const activeChip = briefForm.querySelector('.chip-btn.is-active') || chips[0];
      const service = activeChip ? (activeChip.getAttribute('data-value-' + lang) || activeChip.textContent) : '';
      const scale = scaleEl ? scaleEl.value : '';
      const dateVal = dateEl ? dateEl.value.trim() : '';
      const loc = locEl ? locEl.value : '';
      const aesth = aesthEl ? aesthEl.value : '';
      const name = (document.getElementById('briefName')?.value || '').trim();
      const email = (document.getElementById('briefEmail')?.value || '').trim();
      const phone = (document.getElementById('briefPhone')?.value || '').trim();
      const notes = (document.getElementById('briefNotes')?.value || '').trim();
      const website = (briefForm.querySelector('[name=website]')?.value || '').trim();
      const submitBtn = briefForm.querySelector('button[type="submit"]');
      const confirmMsg = confirmBox ? confirmBox.querySelector('.confirm-msg') : null;

      if (!name || !phone) {
        if (confirmBox) confirmBox.hidden = false;
        if (confirmMsg) {
          confirmMsg.textContent = lang === 'en'
            ? 'Please fill in your full name and phone number.'
            : 'Παρακαλούμε συμπληρώστε ονοματεπώνυμο και τηλέφωνο.';
        }
        if (mailtoLink) mailtoLink.hidden = true;
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (confirmBox) confirmBox.hidden = false;
      if (confirmMsg) {
        confirmMsg.textContent = lang === 'en' ? 'Sending your request...' : 'Αποστολή του αιτήματός σας...';
      }
      if (mailtoLink) mailtoLink.hidden = true;

      const result = await submitContactEndpoint({
        formType: 'brief',
        lang,
        name,
        phone,
        email,
        date: dateVal,
        service,
        scale,
        location: loc,
        aesthetic: aesth,
        notes,
        website,
        ts: briefLoadedAt,
        elapsedMs: Math.max(0, Date.now() - briefLoadedAt * 1000)
      });

      if (submitBtn) submitBtn.disabled = false;

      if (result.ok) {
        if (confirmMsg) {
          confirmMsg.textContent = result.message || (lang === 'en'
            ? 'Thank you! Your Lighting Brief has been sent directly to our Chania team.'
            : 'Ευχαριστούμε! Το Lighting Brief στάλθηκε απευθείας στην ομάδα μας στα Χανιά.');
        }
        if (mailtoLink) mailtoLink.hidden = true;
        briefForm.reset();
        briefLoadedAt = Math.floor(Date.now() / 1000);
        updateBriefSummary();
        confirmBox.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
        return;
      }

      const subject = encodeURIComponent(`Lighting Brief: ${service} (${name || 'Client'})`);
      const body = encodeURIComponent(
        `CRETAN CANDLES · LIGHTING BRIEF\n\n` +
        `Service / Event: ${service}\n` +
        `Scale / Guests: ${scale}\n` +
        `Date / Season: ${dateVal || '-'}\n` +
        `Location: ${loc}\n` +
        `Aesthetic / Scent: ${aesth}\n\n` +
        `Client Details:\n` +
        `Name: ${name}\n` +
        `Email: ${email}\n` +
        `Phone: ${phone || '-'}\n` +
        `Notes: ${notes || '-'}\n`
      );

      if (confirmMsg) {
        confirmMsg.textContent = result.message || (lang === 'en'
          ? 'Your request is ready to send via email:'
          : 'Το αίτημά σας είναι έτοιμο για αποστολή με email:');
      }
      if (mailtoLink) {
        mailtoLink.hidden = false;
        mailtoLink.href = `mailto:contact@cretancandles.gr?subject=${subject}&body=${body}`;
      }
      if (confirmBox) {
        confirmBox.hidden = false;
        confirmBox.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      }
    });

    updateBriefSummary();
  }

  /* ── 14a. HOMEPAGE DIRECT CONTACT FORM (#cform) ── */
  const cform = document.getElementById('cform');
  if (cform) {
    const cmsg = cform.querySelector('.f-msg');
    const tsInp = cform.querySelector('[name=ts]');
    if (tsInp) tsInp.value = Math.floor(Date.now() / 1000);
    cform.addEventListener('submit', async e => {
      e.preventDefault();
      const en = document.documentElement.lang === 'en';
      const nameVal = (cform.name?.value || '').trim();
      const phoneVal = (cform.phone?.value || '').trim();
      if (!nameVal || !phoneVal) {
        if (cmsg) cmsg.textContent = en ? 'Please fill in your name and phone.' : 'Συμπληρώστε όνομα και τηλέφωνο.';
        return;
      }
      const emailVal = (cform.email?.value || '').trim();
      const dateVal = (cform.date?.value || '').trim();
      const srvVal = (cform.service?.value || '').trim();
      const msgVal = (cform.message?.value || '').trim();
      const webVal = (cform.website?.value || '').trim();
      const submitBtn = cform.querySelector('button[type="submit"]');

      if (submitBtn) submitBtn.disabled = true;
      if (cmsg) {
        cmsg.textContent = en ? 'Sending your message...' : 'Αποστολή του μηνύματός σας...';
      }

      const result = await submitContactEndpoint({
        formType: 'contact',
        lang: en ? 'en' : 'el',
        name: nameVal,
        phone: phoneVal,
        email: emailVal,
        date: dateVal,
        service: srvVal,
        message: msgVal,
        website: webVal,
        ts: tsInp && tsInp.value ? Number(tsInp.value) : Math.floor(Date.now() / 1000),
        elapsedMs: tsInp && tsInp.value ? Math.max(0, Date.now() - Number(tsInp.value) * 1000) : 3000
      });

      if (submitBtn) submitBtn.disabled = false;

      if (result.ok) {
        if (cmsg) {
          cmsg.textContent = result.message || (en
            ? 'Thank you! Your message has been sent directly to our Chania team.'
            : 'Ευχαριστούμε! Το μήνυμά σας στάλθηκε απευθείας στην ομάδα μας στα Χανιά.');
        }
        cform.reset();
        if (tsInp) tsInp.value = Math.floor(Date.now() / 1000);
        return;
      }

      if (!result.unavailable && result.message) {
        if (cmsg) cmsg.textContent = result.message;
        return;
      }

      const subject = encodeURIComponent(`Cretan Candles · ${srvVal || 'Αίτημα'} (${nameVal})`);
      const body = encodeURIComponent(
        `Ονοματεπώνυμο / Name: ${nameVal}\n` +
        `Τηλέφωνο / Phone: ${phoneVal}\n` +
        `Email: ${emailVal || '-'}\n` +
        `Ημερομηνία / Date: ${dateVal || '-'}\n` +
        `Υπηρεσία / Service: ${srvVal || '-'}\n\n` +
        `${msgVal || ''}`
      );
      if (cmsg) {
        cmsg.textContent = en
          ? 'Thank you! Opening your email client to send the request, or call us at +30 690 870 7557.'
          : 'Ευχαριστούμε! Ανοίγει το email σας για αποστολή, ή καλέστε μας στο +30 690 870 7557.';
      }
      window.location.href = `mailto:contact@cretancandles.gr?subject=${subject}&body=${body}`;
    });
  }

  /* ── 14b. INTERACTIVE B2B PARTNERSHIP CONFIGURATOR (partnerships.html) ── */
  const b2bBox = document.getElementById('b2b-configurator');
  if (b2bBox) {
    const state = { sector: 'planners', volume: 'boutique', focus: 'rental' };
    const copy = {
      el: {
        sectors: {
          planners: 'Wedding Planners',
          hotels: 'Ξενοδοχεία & Spa',
          dining: 'Εστίαση & Beach Clubs',
          corporate: 'Εταιρικά Δώρα'
        },
        volumes: { boutique: 'Boutique (50 έως 150 τεμ.)', resort: 'Resort (150 έως 500 τεμ.)', grand: 'Μεγάλη Κλίμακα (500+)' },
        descs: {
          planners: 'Προτεραιότητα κράτησης στη συλλογή κηροπηγίων, αντιανεμικό γυαλί και ακριβής αντιστοίχιση κεριών στη χρωματική παλέτα κάθε concept.',
          hotels: 'Επιλεγμένα αρώματα για σουίτες, lobby και spa, με προγραμματισμένη μηνιαία αναπλήρωση και δική σας ετικέτα.',
          dining: 'Άοσμα κεριά καθαρής καύσης για τραπέζια φαγητού, αντιανεμικοί κύλινδροι και πλωτά κεριά πισίνας που αντέχουν στο βραδινό αεράκι.',
          corporate: 'Χειροποίητα αρωματικά κεριά σε κεραμικά ή γυάλινα δοχεία, με διακριτική ανάγλυφη σφραγίδα και συσκευασία που κρατιέται.'
        },
        leads: { rental: '5 έως 10 ημέρες', privatelabel: '14 έως 21 ημέρες', supply: '3 έως 7 ημέρες' },
        benefits: {
          rental: 'Πλήρες στήσιμο & αποκομιδή',
          privatelabel: 'Δωρεάν δείγμα αρώματος & ετικέτας',
          supply: 'Ειδικός τιμοκατάλογος σεζόν'
        }
      },
      en: {
        sectors: {
          planners: 'Wedding Planners',
          hotels: 'Hotels & Spas',
          dining: 'Dining & Beach Clubs',
          corporate: 'Corporate Gifting'
        },
        volumes: { boutique: 'Boutique (50 to 150 pcs)', resort: 'Resort (150 to 500 pcs)', grand: 'Grand Scale (500+)' },
        descs: {
          planners: 'Priority booking across our candelabra archive, wind-shielded glass and bespoke beeswax or soy colour-matching for every concept.',
          hotels: 'Quietly distinct scents for suites, lobbies and spas with scheduled monthly restocking and private-label vessels.',
          dining: 'Unscented long-burn dining tapers, wind-proof hurricanes and floating pool candles built for breezy evening service.',
          corporate: 'Hand-poured scented candles in tactile ceramic or glass vessels, subtly debossed and boxed to be kept, not shelved.'
        },
        leads: { rental: '5 to 10 days', privatelabel: '14 to 21 days', supply: '3 to 7 days' },
        benefits: {
          rental: 'Full on-site placement & collection',
          privatelabel: 'Complimentary scent & label sample',
          supply: 'Dedicated seasonal trade pricing'
        }
      }
    };

    const resTitle = document.getElementById('b2bResTitle');
    const resDesc = document.getElementById('b2bResDesc');
    const resLead = document.getElementById('b2bResLead');
    const resBenefit = document.getElementById('b2bResBenefit');
    const resMailto = document.getElementById('b2bMailto');

    const renderB2B = () => {
      const lang = document.documentElement.lang === 'en' ? 'en' : 'el';
      const c = copy[lang];
      if (resTitle) resTitle.textContent = `${c.sectors[state.sector]} · ${c.volumes[state.volume]}`;
      if (resDesc) resDesc.textContent = c.descs[state.sector];
      if (resLead) resLead.textContent = c.leads[state.focus];
      if (resBenefit) resBenefit.textContent = c.benefits[state.focus];
      if (resMailto) {
        const subj = encodeURIComponent(`B2B Inquiry: ${c.sectors[state.sector]} (${c.volumes[state.volume]})`);
        const body = encodeURIComponent(`Sector: ${c.sectors[state.sector]}\nVolume: ${c.volumes[state.volume]}\nFocus: ${state.focus}\n`);
        resMailto.href = `mailto:contact@cretancandles.gr?subject=${subj}&body=${body}`;
      }
    };

    b2bBox.querySelectorAll('.b2b-pills').forEach(group => {
      const key = group.dataset.group;
      const pills = [...group.querySelectorAll('.b2b-pill')];
      pills.forEach(pill => {
        pill.addEventListener('click', () => {
          pills.forEach(p => p.classList.toggle('is-active', p === pill));
          state[key] = pill.dataset.val;
          renderB2B();
        });
      });
    });
    renderB2B();
  }

  /* ── 15. SCROLL REVEAL FALLBACK ([data-reveal]) & ARCHITECTURAL CLIP-PATH UNVEILS ── */
  if (!CSS.supports('animation-timeline: view()')) {
    if ('IntersectionObserver' in window) {
      const revIO = new IntersectionObserver(es => {
        es.forEach(e => {
          if (e.isIntersecting) e.target.classList.add('visible');
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      document.querySelectorAll('[data-reveal]').forEach(el => revIO.observe(el));
    } else {
      document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('visible'));
    }
  }

  if (!reduce && 'IntersectionObserver' in window) {
    const unveilTargets = document.querySelectorAll('.story-media, .ab-card, .split-img-primary, .showcase-figure, .gallery-teaser figure');
    const unveilIO = new IntersectionObserver((es, obs) => {
      es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-unveiled');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    unveilTargets.forEach(el => {
      el.classList.add('cc-unveil');
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) {
        requestAnimationFrame(() => el.classList.add('is-unveiled'));
      } else {
        unveilIO.observe(el);
      }
    });
  }

  /* ── 15b. SMOOTH SECTION FLOW (soft entrance per section) ── */
  if (!reduce && 'IntersectionObserver' in window) {
    const flowSecs = [...document.querySelectorAll('section.statement, section.gallery, section.aud, section.contact')]
      .filter(s => s.querySelector(':scope > .wrap'));
    const flowIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('sec-in');
          flowIO.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.04 });
    flowSecs.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.88) return;
      s.classList.add('sec-flow');
      flowIO.observe(s);
    });
  }

  /* ── 16. FOOTER YEAR & EARLY IMAGE DECODING ── */
  const yrEl = document.getElementById('yr');
  if (yrEl) yrEl.textContent = new Date().getFullYear();

  let earlyOn = false;
  function earlyLoad() {
    if (earlyOn || !('IntersectionObserver' in window)) return;
    earlyOn = true;
    const early = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        early.unobserve(e.target);
        const imgs = e.target.tagName === 'IMG' ? [e.target] : e.target.querySelectorAll('img');
        imgs.forEach(im => {
          if (im.loading === 'lazy') im.loading = 'eager';
          if (im.decode) im.decode().catch(() => {});
        });
      });
    }, { rootMargin: '1500px 0px' });
    document.querySelectorAll('img[loading="lazy"]').forEach(im => early.observe(im));
  }

  /* ── 17. PRELOADER CURTAIN (EXACT SIGNATURE CANDLE FILM + WAX LOGO REVEAL) ── */
  const pl = document.getElementById('preloader');
  let stDone = false;
  function stInit() {
    if (stDone) return;
    stDone = true;
    splitLead();
    motionST();
  }

  let heroDone = false;
  function heroIn() {
    if (heroDone) return;
    heroDone = true;
    const B = document.body;
    if (!window.gsap || reduce) {
      B.classList.remove('hero-hold');
      return;
    }
    if (document.querySelector('.hero h1 .ln>span')) {
      gsap.set('.hero h1 .ln>span', { y: 0, yPercent: 110 });
      gsap.set(['.hero-label', '.hero-side'], { opacity: 0, y: 24 });
      gsap.set('.site-header .brand', { opacity: 0, y: -12 });
      B.classList.remove('hero-hold');
      gsap.to('.hero h1 .ln>span', { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: 0.15 });
      gsap.to(['.hero-label', '.hero-side'], { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.15, delay: 0.4 });
      gsap.to('.site-header .brand', { opacity: 1, y: 0, duration: 1, ease: 'power2.out', delay: 0.3 });
    } else {
      B.classList.remove('hero-hold');
    }
  }

  if (pl) {
    let plDone = false;
    const endPreloader = () => {
      if (plDone) return;
      plDone = true;
      if (window.gsap && window.ScrollTrigger && !reduce) stInit();
      heroIn();
      pl.remove();
      if (window.requestIdleCallback) requestIdleCallback(earlyLoad, { timeout: 1500 });
      else setTimeout(earlyLoad, 600);
      document.body.classList.remove('is-loading');
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      if (lenis) requestAnimationFrame(() => lenis.resize());
    };

    const skipBtn = pl.querySelector('.pl-skip');
    if (skipBtn) skipBtn.addEventListener('click', endPreloader);
    setTimeout(endPreloader, 12000); /* hard fallback: never stuck */

    if (reduce) {
      pl.classList.add('film-on', 'pl-still');
      setTimeout(() => {
        pl.style.opacity = '0';
        setTimeout(endPreloader, 60);
      }, 2400);
    } else {
      const fv = pl.querySelector('.pl-film');
      const L = pl.querySelector('.pl-logo');
      let filmOK = false;

      const markReady = () => {
        if (filmOK) return;
        filmOK = true;
        pl.classList.add('film-on');
      };

      if (fv) {
        if (fv.tagName === 'VIDEO') {
          fv.playbackRate = 1;
          if (!fv.getAttribute('src') && fv.dataset.src) fv.src = fv.dataset.src;
          const p = fv.play();
          if (p && p.catch) p.catch(() => {});
          if (fv.dataset.playing || (!fv.paused && fv.readyState >= 2)) markReady();
          else fv.addEventListener('playing', markReady, { once: true });
        } else {
          if (fv.dataset.playing || (fv.complete && fv.naturalWidth > 0)) markReady();
          else fv.addEventListener('load', markReady, { once: true });
        }
        if (fv.dataset.err) fv.remove();
        else fv.addEventListener('error', () => fv.remove(), { once: true });
      }

      const logoIn = (tl, at) => tl.fromTo(
        L,
        { opacity: 0, scale: 1.05, filter: 'blur(14px) drop-shadow(0 1px 2px rgba(0,0,0,.85)) drop-shadow(0 3px 10px rgba(0,0,0,.7)) drop-shadow(0 10px 40px rgba(0,0,0,.55))' },
        { opacity: 1, scale: 1, filter: 'blur(0px) drop-shadow(0 1px 2px rgba(0,0,0,.85)) drop-shadow(0 3px 10px rgba(0,0,0,.7)) drop-shadow(0 10px 40px rgba(0,0,0,.55))', duration: 1.3, ease: 'power2.out' },
        at
      );

      const run = () => {
        if (!window.gsap || !L) {
          setTimeout(endPreloader, 1200);
          return;
        }
        gsap.registerPlugin(ScrollTrigger);
        setTimeout(stInit, 1100);
        const tl = gsap.timeline({ onComplete: endPreloader });
        if (filmOK) {
          /* Let the flickering candle lights breathe first (~2.1s), then reveal Cretan Candles logo, hold, and lift */
          logoIn(tl, 2.1);
          tl.to({}, { duration: 1.15 })
            .call(heroIn)
            .to(pl, { yPercent: -100, duration: 1.15, ease: 'expo.inOut' }, '<');
        } else {
          logoIn(tl, 0.1);
          tl.to({}, { duration: 0.5 })
            .call(heroIn)
            .to(pl, { yPercent: -100, duration: 1.0, ease: 'expo.inOut' }, '<');
        }
      };

      const ready = new Promise(r => {
        if (filmOK || !fv) return r();
        const t = setTimeout(r, 1500);
        const done = () => { clearTimeout(t); r(); };
        if (fv.tagName === 'VIDEO') fv.addEventListener('playing', done, { once: true });
        else fv.addEventListener('load', done, { once: true });
      });
      const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve();
      Promise.all([ready, fontsReady]).then(run);
      setTimeout(() => { if (!window.gsap) endPreloader(); }, 5000);
    }
  } else {
    document.body.classList.remove('is-loading', 'hero-hold');
    stInit();
    earlyLoad();
  }

  /* ── 18. KINETIC SERIF HEADING LINE-MASK CHOREOGRAPHY (.k-line) ── */
  function initKineticHeadings() {
    const headings = [...document.querySelectorAll('.page-hero h1, .sec-head h2, .section-head h2')];
    if (!headings.length) return;

    headings.forEach(h => {
      if (h.dataset.kInit) return;
      h.dataset.kInit = '1';

      const directSpans = [...h.children].filter(el => el.tagName === 'SPAN' && el.children.length === 0);
      if (directSpans.length) {
        directSpans.forEach(sp => {
          const line = document.createElement('span');
          line.className = 'k-line';
          h.insertBefore(line, sp);
          line.appendChild(sp);
        });
      } else if (h.children.length === 0) {
        const line = document.createElement('span');
        line.className = 'k-line';
        const inner = document.createElement('span');
        if (h.hasAttribute('data-el')) {
          inner.setAttribute('data-el', h.getAttribute('data-el'));
          h.removeAttribute('data-el');
        }
        if (h.hasAttribute('data-en')) {
          inner.setAttribute('data-en', h.getAttribute('data-en'));
          h.removeAttribute('data-en');
        }
        inner.textContent = h.textContent;
        h.textContent = '';
        line.appendChild(inner);
        h.appendChild(line);
      }

      if (reduce) h.classList.add('k-ready');
    });

    if (reduce) return;

    const revealHeading = el => {
      requestAnimationFrame(() => el.classList.add('k-ready'));
    };

    if ('IntersectionObserver' in window) {
      const kObs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            revealHeading(entry.target);
            kObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -3% 0px' });

      headings.forEach(h => {
        const r = h.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.94 && r.bottom > 0) {
          requestAnimationFrame(() => revealHeading(h));
        } else {
          kObs.observe(h);
        }
      });
    } else {
      headings.forEach(h => h.classList.add('k-ready'));
    }
  }
  /* ── 18b. SCROLL-WRITTEN CHARACTER REVEAL (Letters write/illuminate as you scroll) ── */
  var scrollWriteSTs = scrollWriteSTs || [];
  function initScrollWrite() {
    if (!scrollWriteSTs) scrollWriteSTs = [];
    scrollWriteSTs.forEach(st => st && st.kill());
    scrollWriteSTs = [];
    const targets = document.querySelectorAll('.atmo-q blockquote span, .aud h2, .contact h2');
    if (!targets.length) return;
    const lang = document.documentElement.lang || 'el';

    targets.forEach(el => {
      const txt = el.getAttribute('data-' + lang) || el.textContent;
      if (!txt) return;
      el.textContent = '';
      const chars = [];
      txt.split(' ').forEach((word, wi, arr) => {
        const wSpan = document.createElement('span');
        wSpan.className = 'cword';
        for (const ch of word) {
          const cSpan = document.createElement('span');
          cSpan.className = 'cw';
          cSpan.textContent = ch;
          wSpan.appendChild(cSpan);
          chars.push(cSpan);
        }
        el.appendChild(wSpan);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });

      if (window.gsap && window.ScrollTrigger && !reduce) {
        gsap.set(chars, { opacity: 0.14, y: 5 });
        const tw = gsap.to(chars, {
          opacity: 1,
          y: 0,
          stagger: 0.025,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            end: 'top 42%',
            scrub: 0.35
          }
        });
        if (tw.scrollTrigger) scrollWriteSTs.push(tw.scrollTrigger);
      } else {
        chars.forEach(c => { c.style.opacity = '1'; });
      }
    });
  }
  initKineticHeadings();

  /* Initialize saved language */
  setLang((() => { try { return localStorage.getItem('lang'); } catch (e) { return null; } })() || 'el');
});
