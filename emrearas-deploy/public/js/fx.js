// Interactive Coding Universe Backdrop + Hero Live Code Studio + Spotlight Hover + 3D Tilt

let backdropStarted = false;
let typerTimer = null;
let codeTypeTimer = null;
let runTimer = null;

function esc(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getAccentRgb() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  const m = raw.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  return [99, 102, 241];
}

/* ==================== 1. INTERACTIVE CODING UNIVERSE CANVAS ==================== */
export function initCodeBackdrop() {
  if (backdropStarted) return;
  const canvas = document.getElementById('code-bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  backdropStarted = true;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CODE_TOKENS = [
    'const', 'async', 'await', '{ }', '=>', '</>', 'NOS()', '01',
    'API', 'export', '[]', '&&', 'λ', 'npm', 'fn()', 'true', 'git', '200 OK'
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let scrollY = window.scrollY || 0;
  let rafId = null;

  const pointer = { x: -9999, y: -9999, active: false };
  const ripples = [];
  let nodes = [];
  let glyphs = [];

  function seedEntities() {
    const nodeCount = width < 720 ? 24 : 46;
    const glyphCount = width < 720 ? 12 : 22;

    nodes = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34,
      r: 1.4 + Math.random() * 1.9,
      depth: 0.4 + Math.random() * 0.8
    }));

    glyphs = Array.from({ length: glyphCount }, (_, i) => ({
      text: CODE_TOKENS[i % CODE_TOKENS.length],
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.14 - Math.random() * 0.22,
      size: 10 + Math.random() * 5,
      phase: Math.random() * Math.PI * 2,
      depth: 0.25 + Math.random() * 0.65
    }));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!nodes.length) seedEntities();
  }

  function renderFrame(timeMs) {
    const t = timeMs * 0.001;
    const isLight = document.documentElement.dataset.theme === 'light';
    const [ar, ag, ab] = getAccentRgb();
    const linkRgb = isLight ? [71, 85, 105] : [165, 180, 252];
    const baseAlpha = isLight ? 0.11 : 0.16;

    ctx.clearRect(0, 0, width, height);

    // Subtle cursor spotlight glow
    if (pointer.active) {
      const grad = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 240);
      grad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${isLight ? 0.09 : 0.16})`);
      grad.addColorStop(0.55, `rgba(56, 189, 248, ${isLight ? 0.03 : 0.05})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // Floating monospace code tokens (depth + scroll parallax)
    ctx.textBaseline = 'middle';
    for (const g of glyphs) {
      if (!reducedMotion) {
        g.x += g.vx;
        g.y += g.vy;
        if (g.y < -30) { g.y = height + 24; g.x = Math.random() * width; }
        if (g.x < -60) g.x = width + 40;
        if (g.x > width + 60) g.x = -40;
      }
      const py = ((g.y - scrollY * g.depth * 0.18) % (height + 80) + (height + 80)) % (height + 80) - 40;
      const distPtr = pointer.active ? Math.hypot(g.x - pointer.x, py - pointer.y) : 9999;
      const boost = distPtr < 170 ? (1 - distPtr / 170) * 0.28 : 0;
      const alpha = (isLight ? 0.08 : 0.11) + Math.sin(t * 0.9 + g.phase) * 0.03 + boost;
      ctx.font = `500 ${g.size}px "JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace`;
      ctx.fillStyle = boost > 0.05
        ? `rgba(${ar}, ${ag}, ${ab}, ${Math.min(0.62, alpha)})`
        : `rgba(${linkRgb[0]}, ${linkRgb[1]}, ${linkRgb[2]}, ${Math.max(0.03, alpha)})`;
      ctx.fillText(g.text, g.x, py);
    }

    // Update constellation nodes
    for (const n of nodes) {
      if (!reducedMotion) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      }
    }

    // Node-to-node circuit lines
    const maxLink = 135;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const ay = ((a.y - scrollY * a.depth * 0.1) % height + height) % height;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const by = ((b.y - scrollY * b.depth * 0.1) % height + height) % height;
        const dist = Math.hypot(a.x - b.x, ay - by);
        if (dist < maxLink) {
          const lineA = (1 - dist / maxLink) * baseAlpha;
          ctx.beginPath();
          ctx.moveTo(a.x, ay);
          ctx.lineTo(b.x, by);
          ctx.strokeStyle = `rgba(${linkRgb[0]}, ${linkRgb[1]}, ${linkRgb[2]}, ${lineA})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      // Magnetic circuit beams to cursor
      if (pointer.active) {
        const pDist = Math.hypot(a.x - pointer.x, ay - pointer.y);
        if (pDist < 190) {
          const beamA = (1 - pDist / 190) * (isLight ? 0.34 : 0.48);
          ctx.beginPath();
          ctx.moveTo(a.x, ay);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${beamA})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      // Draw luminous node dot
      const nearPtr = pointer.active && Math.hypot(a.x - pointer.x, ay - pointer.y) < 185;
      ctx.beginPath();
      ctx.arc(a.x, ay, nearPtr ? a.r + 0.9 : a.r, 0, Math.PI * 2);
      ctx.fillStyle = nearPtr
        ? `rgba(${ar}, ${ag}, ${ab}, ${isLight ? 0.65 : 0.88})`
        : `rgba(${linkRgb[0]}, ${linkRgb[1]}, ${linkRgb[2]}, ${isLight ? 0.25 : 0.34})`;
      ctx.fill();
    }

    // Click ripple pulses
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 3.8;
      rp.a -= 0.018;
      if (rp.a <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${rp.a})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    if (!reducedMotion && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function startLoop() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(renderFrame);
  }
  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', () => { scrollY = window.scrollY || 0; }, { passive: true });
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; });
  window.addEventListener('click', (e) => {
    if (reducedMotion) return;
    if (e.target.closest('button, a, input, textarea, select')) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 6, a: 0.48 });
    if (ripples.length > 5) ripples.shift();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (!reducedMotion) startLoop();
  });

  if (reducedMotion) renderFrame(0);
  else startLoop();
}

/* ==================== 2. SPOTLIGHT CARDS + 3D TILT ==================== */
export function initInteractiveCards() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const cards = document.querySelectorAll(
    '.project-card, .service-card, .blog-card, .custom-card, .about-panel, .contact-card, .contact-form-card, .newsletter-card, .hero-studio-card'
  );

  cards.forEach((card, idx) => {
    card.classList.add('spotlight-card');
    if (!reducedMotion && card.matches('.project-card, .service-card, .blog-card, .custom-card')) {
      card.style.transitionDelay = `${(idx % 6) * 65}ms`;
    }
    if (card.dataset.spotBound === '1') return;
    card.dataset.spotBound = '1';
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, { passive: true });
  });

  const studio = document.getElementById('hero-studio-card');
  if (studio && finePointer && !reducedMotion && studio.dataset.tiltBound !== '1') {
    studio.dataset.tiltBound = '1';
    studio.addEventListener('pointermove', (e) => {
      const rect = studio.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      studio.style.transform = `perspective(1000px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-2px)`;
    }, { passive: true });
    studio.addEventListener('pointerleave', () => {
      studio.style.transform = '';
    });
  }
}

/* ==================== 3. HERO TYPEWRITER & LIVE CODE STUDIO ==================== */
const STUDIO_FILES = {
  config: {
    label: 'emre.config.js',
    lines: [
      { tokens: [['cmt', '// Emre Aras · Kişisel Mühendislik Stüdyosu']] },
      { tokens: [['kw', 'export const '], ['fn', 'developer'], ['pl', ' = {']] },
      { tokens: [['pl', '  '], ['key', 'name'], ['pl', ': '], ['str', "'Emre Aras'"], ['pl', ',']] },
      { tokens: [['pl', '  '], ['key', 'location'], ['pl', ': '], ['str', "'Palandöken, Erzurum'"], ['pl', ',']] },
      { tokens: [['pl', '  '], ['key', 'stack'], ['pl', ': ['], ['str', "'Node.js'"], ['pl', ', '], ['str', "'React'"], ['pl', ', '], ['str', "'Redis'"], ['pl', '],']] },
      { tokens: [['pl', '  '], ['key', 'projects'], ['pl', ': ['], ['str', "'NOS'"], ['pl', ', '], ['str', "'EA Portal'"], ['pl', ', '], ['str', "'Aras AI'"], ['pl', '],']] },
      { tokens: [['pl', '  '], ['key', 'focus'], ['pl', ': '], ['str', "'Hızlı · Sade · Sıfır Sahte Veri'"], ['pl', ',']] },
      { tokens: [['pl', '  '], ['key', 'available'], ['pl', ': '], ['ok', 'true']] },
      { tokens: [['pl', '};']] }
    ]
  },
  nos: {
    label: 'nos.engine.js',
    lines: [
      { tokens: [['cmt', '// NOS — Adil & Çakışmasız Nöbet Motoru']] },
      { tokens: [['kw', 'export function '], ['fn', 'scheduleShifts'], ['pl', '(team, rules) {']] },
      { tokens: [['pl', '  '], ['kw', 'return '], ['pl', 'team.days.'], ['fn', 'map'], ['pl', '((day) => {']] },
      { tokens: [['pl', '    '], ['kw', 'const '], ['pl', 'pool = '], ['fn', 'filterAvailable'], ['pl', '(team, day);']] },
      { tokens: [['pl', '    '], ['kw', 'const '], ['pl', 'fair = '], ['fn', 'sortByBalance'], ['pl', '(pool, rules);']] },
      { tokens: [['pl', '    '], ['fn', 'assertZeroConflicts'], ['pl', '(fair['], ['num', '0'], ['pl', '], day);']] },
      { tokens: [['pl', '    '], ['kw', 'return '], ['pl', '{ day, assigned: fair['], ['num', '0'], ['pl', '] };']] },
      { tokens: [['pl', '  });']] },
      { tokens: [['pl', '}']] }
    ]
  },
  term: {
    label: 'terminal.sh',
    lines: [
      { tokens: [['ok', '$ '], ['pl', 'node server.js --mode=production']] },
      { tokens: [['cmt', '› Loading Atölye Mührü (EA) assets...']] },
      { tokens: [['ok', '✓ '], ['pl', 'NOS Otomasyon motoru doğrulandı (0 çakışma)']] },
      { tokens: [['ok', '✓ '], ['pl', 'Gerçek analitik akışı hazır (0 sahte veri)']] },
      { tokens: [['ok', '✓ '], ['pl', 'Yönetim Portalı & iPhone App (/app) aktif']] },
      { tokens: [['ok', '✓ '], ['pl', 'Live: '], ['str', 'https://emrearas-6y9q.onrender.com']] },
      { tokens: [['kw', 'status'], ['pl', ': '], ['ok', 'ONLINE · 200 OK · 12ms']] }
    ]
  }
};

function renderLinesHtml(lines, visibleLinesCount = lines.length) {
  return lines.slice(0, visibleLinesCount).map((line, i) => {
    const body = line.tokens
      .map(([kind, txt]) => kind === 'pl' ? esc(txt) : `<span class="tok-${kind}">${esc(txt)}</span>`)
      .join('');
    return `<div class="studio-line"><span class="studio-ln">${i + 1}</span><span>${body}</span></div>`;
  }).join('');
}

export function initHeroStudio({ lang = 'tr', settings = {} } = {}) {
  // Cleanup previous timers on language switch / re-render
  if (typerTimer) { clearTimeout(typerTimer); typerTimer = null; }
  if (codeTypeTimer) { clearInterval(codeTypeTimer); codeTypeTimer = null; }
  if (runTimer) { clearInterval(runTimer); runTimer = null; }

  // Role typewriter
  const typerEl = document.getElementById('hero-role-typer');
  if (typerEl) {
    const roles = lang === 'en'
      ? [
          settings.en?.role || 'Full-Stack Developer & Designer',
          'Building NOS Shift Automation',
          'Zero-Dependency CMS Architect',
          'Interactive Web Experiences'
        ]
      : [
          settings.role || 'Yazılım & Dijital Ürün Geliştirici',
          'NOS Nöbet Otomasyonu Geliştiricisi',
          'Sıfır Bağımlılık Web & Portal Mimarisi',
          'Hızlı · Sade · Özgün Arayüzler'
        ];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      typerEl.textContent = roles[0];
    } else {
      let rIdx = 0;
      let cIdx = 0;
      let deleting = false;
      const tick = () => {
        if (!document.body.contains(typerEl)) return;
        const word = roles[rIdx % roles.length];
        if (!deleting) {
          cIdx++;
          typerEl.textContent = word.slice(0, cIdx);
          if (cIdx >= word.length) {
            deleting = true;
            typerTimer = setTimeout(tick, 1900);
            return;
          }
          typerTimer = setTimeout(tick, 48);
        } else {
          cIdx--;
          typerEl.textContent = word.slice(0, cIdx);
          if (cIdx <= 0) {
            deleting = false;
            rIdx++;
            typerTimer = setTimeout(tick, 280);
            return;
          }
          typerTimer = setTimeout(tick, 26);
        }
      };
      tick();
    }
  }

  // Interactive Code Studio
  const codeEl = document.getElementById('studio-code');
  const termEl = document.getElementById('studio-term');
  const tabs = [...document.querySelectorAll('#hero-studio-card .studio-tab')];
  const runBtn = document.getElementById('studio-run-btn');
  if (!codeEl || !tabs.length) return;

  let activeFile = 'config';

  function showTab(key, animate = false) {
    activeFile = key;
    if (codeTypeTimer) { clearInterval(codeTypeTimer); codeTypeTimer = null; }
    if (runTimer) { clearInterval(runTimer); runTimer = null; }
    tabs.forEach((b) => b.classList.toggle('active', b.dataset.studioTab === key));
    if (termEl) termEl.hidden = true;
    const lines = STUDIO_FILES[key]?.lines || STUDIO_FILES.config.lines;
    if (!animate) {
      codeEl.innerHTML = renderLinesHtml(lines, lines.length);
      return;
    }
    let count = 1;
    codeEl.innerHTML = renderLinesHtml(lines, count);
    codeTypeTimer = setInterval(() => {
      if (!document.body.contains(codeEl)) { clearInterval(codeTypeTimer); return; }
      count++;
      codeEl.innerHTML = renderLinesHtml(lines, count);
      if (count >= lines.length) {
        clearInterval(codeTypeTimer);
        codeTypeTimer = null;
      }
    }, 110);
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => showTab(btn.dataset.studioTab, false));
  });

  if (runBtn && termEl) {
    runBtn.addEventListener('click', () => {
      if (runTimer) { clearInterval(runTimer); runTimer = null; }
      const steps = lang === 'en'
        ? [
            ['ok', '$ npm run launch:emrearas'],
            ['cmt', '› Checking Atölye Mührü (EA) brand assets...'],
            ['ok', '✓ NOS shift engine online · 0 conflicts'],
            ['ok', '✓ Real analytics verified · 0 fake data'],
            ['ok', '✓ Live at emrearas-6y9q.onrender.com (200 OK)']
          ]
        : [
            ['ok', '$ npm run baslat:emrearas'],
            ['cmt', '› Atölye Mührü (EA) varlıkları kontrol ediliyor...'],
            ['ok', '✓ NOS Nöbet Motoru hazır · 0 çakışma'],
            ['ok', '✓ Gerçek analitik aktif · 0 sahte veri'],
            ['ok', '✓ Sistem canlıda: 200 OK · 12ms']
          ];
      termEl.hidden = false;
      termEl.innerHTML = '';
      let i = 0;
      const pushLine = () => {
        if (!document.body.contains(termEl)) { clearInterval(runTimer); return; }
        const [kind, text] = steps[i];
        const row = document.createElement('div');
        row.className = `term-line tok-${kind}`;
        row.textContent = text;
        termEl.appendChild(row);
        i++;
        if (i >= steps.length) {
          clearInterval(runTimer);
          runTimer = null;
        }
      };
      pushLine();
      runTimer = setInterval(pushLine, 260);
    });
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  showTab('config', !reducedMotion);
}
