// Conversion, Trust Guarantees, Scenarios, 4-Step Project Wizard & EA-Branded PDF Brief

const WIZARD_GOALS = [
  {
    id: 'web',
    tr: 'Kurumsal / Kişisel Web Sitesi',
    en: 'Business / Personal Website',
    descTr: 'Hızlı açılan, mobil uyumlu, SEO hazır vitrin sitesi.',
    descEn: 'Fast, responsive, SEO-ready showcase website.',
    minW: 1,
    maxW: 2,
    type: 'Web Geliştirme',
    stackTr: 'Node.js · Modern HTML/CSS/JS · Teknik SEO'
  },
  {
    id: 'portal',
    tr: 'Yönetim Panelli Web Uygulaması',
    en: 'Web App with Admin Portal',
    descTr: 'İçeriğini kod yazmadan yönetebileceğin özel CMS sistemi.',
    descEn: 'Custom CMS portal to manage content without coding.',
    minW: 2,
    maxW: 4,
    type: 'Web Geliştirme',
    stackTr: 'Node.js · Özel CMS Portal · Upstash Redis'
  },
  {
    id: 'automation',
    tr: 'Otomasyon / Nöbet / Takip Sistemi',
    en: 'Automation / Scheduling System',
    descTr: 'Manuel tabloları bitiren kural bazlı özel yazılım.',
    descEn: 'Rule-based custom software replacing manual spreadsheets.',
    minW: 2,
    maxW: 5,
    type: 'Web Geliştirme',
    stackTr: 'Node.js · Kural Motoru · Telegram Bildirim'
  },
  {
    id: 'refresh',
    tr: 'Mevcut Site Yenileme & SEO',
    en: 'Site Redesign & SEO Speed-Up',
    descTr: 'Arayüz modernizasyonu, hızlandırma ve Google görünürlüğü.',
    descEn: 'UI refresh, speed tuning, and Google search visibility.',
    minW: 1,
    maxW: 2,
    type: 'UI/UX Tasarım',
    stackTr: 'UI/UX Yenileme · SSR/SEO · Core Web Vitals'
  }
];

const WIZARD_MODULES = [
  { id: 'portal', tr: 'Özel Yönetim Portalı (CMS)', en: 'Custom Admin Portal (CMS)', minW: 1, maxW: 1.5 },
  { id: 'i18n', tr: 'Çift Dil (TR / EN)', en: 'Bilingual (TR / EN)', minW: 0.5, maxW: 1 },
  { id: 'seo', tr: 'Teknik SEO & Google Kaydı', en: 'Technical SEO & Google Setup', minW: 0.5, maxW: 1 },
  { id: 'notify', tr: 'Telegram / WhatsApp Bildirim', en: 'Telegram / WhatsApp Alerts', minW: 0.5, maxW: 0.5 },
  { id: 'booking', tr: 'Online Randevu Takvimi', en: 'Online Booking Calendar', minW: 0.5, maxW: 1 },
  { id: 'automation', tr: 'Özel Kural / Otomasyon Motoru', en: 'Custom Rule / Automation Engine', minW: 1, maxW: 2 },
  { id: 'web', tr: 'Mobil Öncelikli Arayüz', en: 'Mobile-First Responsive UI', minW: 0.5, maxW: 1 }
];

const TIMELINES = [
  { id: 'fast', tr: 'Hızlı (1–2 Hafta)', en: 'Fast (1–2 Weeks)' },
  { id: 'standard', tr: 'Standart (3–5 Hafta)', en: 'Standard (3–5 Weeks)' },
  { id: 'flexible', tr: 'Esnek / Aşamalı', en: 'Flexible / Phased' }
];

const GUARANTEES = [
  {
    num: '01',
    trTitle: 'Ücretsiz 15 dk Ön Görüşme',
    trDesc: 'İhtiyacı dinleyip net yol haritası çıkarıyorum; hiçbir taahhüt gerekmez.',
    enTitle: 'Free 15-Min Discovery Call',
    enDesc: 'We clarify goals and scope into a clear roadmap with zero commitment.'
  },
  {
    num: '02',
    trTitle: 'Kodlamadan Önce Tasarım Onayı',
    trDesc: 'Ekran yapısını ve kullanıcı akışını canlı geliştirmeden önce birlikte onaylıyoruz.',
    enTitle: 'Design Sign-Off First',
    enDesc: 'You approve the layout and user flow before full development begins.'
  },
  {
    num: '03',
    trTitle: 'Kod Bilmeden Yönetim Portalı',
    trDesc: 'Metin, görsel, proje ve yazıları kendi telefonundan tek tıkla güncelleyebiliyorsun.',
    enTitle: 'No-Code Admin Portal',
    enDesc: 'Update text, images, projects, and articles easily right from your phone.'
  },
  {
    num: '04',
    trTitle: 'Teslim Sonrası Teknik Destek',
    trDesc: 'Yayın sonrası performans, güvenlik ve küçük düzenlemelerde ulaşılabilirim.',
    enTitle: 'Post-Launch Support',
    enDesc: 'Ongoing help with performance, security updates, and small refinements.'
  }
];

const SCENARIOS = [
  {
    goal: 'web',
    modules: ['web', 'portal', 'seo'],
    badgeTr: 'Marka & Vitrin',
    badgeEn: 'Brand & Showcase',
    titleTr: 'Yeni Marka & İşletme Web Sitesi',
    titleEn: 'New Brand & Business Website',
    descTr: 'Google’da bulunan, hızlı açılan ve kendi panelinden yönetilebilen modern web sitesi.',
    descEn: 'Fast, Google-friendly website paired with an easy self-service admin portal.'
  },
  {
    goal: 'automation',
    modules: ['automation', 'portal', 'notify'],
    badgeTr: 'Zaman Tasarrufu',
    badgeEn: 'Time Saver',
    titleTr: 'Özel Otomasyon & Nöbet Sistemi',
    titleEn: 'Custom Automation & Scheduling',
    descTr: 'Excel karmaşasını bitiren, çakışmasız ve anlık bildirimli özel kural motoru.',
    descEn: 'Conflict-free rule engines with instant alerts that eliminate spreadsheet chaos.'
  },
  {
    goal: 'refresh',
    modules: ['seo', 'web'],
    badgeTr: 'Hız & SEO',
    badgeEn: 'Speed & SEO',
    titleTr: 'Mevcut Site Yenileme & SEO Hızlandırma',
    titleEn: 'Site Refresh & SEO Speed-Up',
    descTr: 'Eski görünümü modernleştirip arama motorlarında öne çıkmaya hazır hale getir.',
    descEn: 'Modernize design, boost load speed, and unlock stronger search engine visibility.'
  }
];

let wizardState = {
  step: 1,
  goal: 'web',
  modules: new Set(['portal', 'seo']),
  timeline: 'standard',
  budget: ''
};

export function buildGuaranteesAndScenariosHtml(currentLang, escapeHtml) {
  const isEn = currentLang === 'en';
  const gHtml = GUARANTEES.map((g) => `
    <article class="guarantee-card">
      <span class="guarantee-num">${escapeHtml(g.num)}</span>
      <h3>${escapeHtml(isEn ? g.enTitle : g.trTitle)}</h3>
      <p>${escapeHtml(isEn ? g.enDesc : g.trDesc)}</p>
    </article>
  `).join('');

  const sHtml = SCENARIOS.map((sc) => `
    <article class="scenario-card spotlight-card">
      <span class="scenario-badge">${escapeHtml(isEn ? sc.badgeEn : sc.badgeTr)}</span>
      <h3>${escapeHtml(isEn ? sc.titleEn : sc.titleTr)}</h3>
      <p>${escapeHtml(isEn ? sc.descEn : sc.descTr)}</p>
      <button type="button" class="scenario-btn" data-scenario-goal="${escapeHtml(sc.goal)}" data-scenario-modules="${escapeHtml(sc.modules.join(','))}">
        ${escapeHtml(isEn ? 'Select This Scenario →' : 'Bu Senaryoyu Seç →')}
      </button>
    </article>
  `).join('');

  return `
    <div class="guarantees-block">
      <div class="sub-block-head">
        <span class="eyebrow">${escapeHtml(isEn ? 'Why Work Together?' : 'Neden Güvenle Başlayabilirsin?')}</span>
        <h3>${escapeHtml(isEn ? '4 Clear Working Guarantees' : '4 Net Çalışma Garantisi')}</h3>
      </div>
      <div class="guarantees-grid">${gHtml}</div>
    </div>

    <div class="scenarios-block">
      <div class="sub-block-head">
        <span class="eyebrow">${escapeHtml(isEn ? 'Quick Start' : 'Hızlı Başlangıç')}</span>
        <h3>${escapeHtml(isEn ? 'Which Scenario Fits You Best?' : 'Hangi Senaryo Sana Uygun?')}</h3>
      </div>
      <div class="scenarios-grid">${sHtml}</div>
    </div>

    <div class="nos-demo-callout">
      <div>
        <span class="nos-callout-pill">${escapeHtml(isEn ? 'LIVE PROOF · FREE TOOL' : 'CANLI KANIT · ÜCRETSİZ ARAÇ')}</span>
        <h3>${escapeHtml(isEn ? 'Try the Free NOS Mini Shift Scheduler' : 'Kanıtı Canlı Gör: Ücretsiz NOS Nöbet Simülatörü')}</h3>
        <p>${escapeHtml(isEn ? 'Enter staff names and leave days to generate a fair, conflict-free duty schedule in seconds — right in your browser.' : 'Ekip isimlerini ve izin günlerini gir; saniyeler içinde çakışmasız ve hafta sonu dengeli örnek çizelge oluştur.')}</p>
      </div>
      <a href="/araclar/nobet-olusturucu" class="btn btn-primary">${escapeHtml(isEn ? 'Open NOS Mini Demo →' : 'Simülatörü Dene →')}</a>
    </div>
  `;
}

export function buildProjectWizardHtml(settings, currentLang, escapeHtml) {
  const isEn = currentLang === 'en';
  const budgets = settings?.contact?.budgetOptions || ['Belirtilmedi'];
  if (!wizardState.budget || !budgets.includes(wizardState.budget)) {
    wizardState.budget = budgets[0] || '';
  }

  return `
    <div id="sihirbaz" class="wizard-anchor">
      <div class="scope-calculator wizard-card" id="scope-calculator">
        <div class="wizard-head">
          <div>
            <span class="eyebrow" style="margin-bottom:4px;">${escapeHtml(isEn ? '30-Second Planner' : '30 Saniyede Planla')}</span>
            <h3>${escapeHtml(isEn ? 'Plan Your Project & Get an Instant Brief' : '30 Saniyede Projeni Planla')}</h3>
            <p>${escapeHtml(isEn ? 'Answer 3 quick clicks to see estimated timeline and download an EA-branded PDF summary.' : '3 kısa seçimle tahmini süreni gör, formu tek tıkla doldur veya EA logolu PDF özet indir.')}</p>
          </div>
          <div class="wizard-steps" role="tablist" aria-label="Adımlar">
            ${[1, 2, 3, 4].map((n) => `
              <button type="button" class="wizard-step-dot ${wizardState.step === n ? 'active' : ''}" data-w-step-jump="${n}">
                <span>${n}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="wizard-body" data-wizard-pane="1" ${wizardState.step === 1 ? '' : 'hidden'}>
          <div class="wizard-q">${escapeHtml(isEn ? '1. What would you like to build?' : '1. Ne yaptırmak istiyorsun?')}</div>
          <div class="wizard-option-grid">
            ${WIZARD_GOALS.map((g) => `
              <button type="button" class="wizard-goal-card ${wizardState.goal === g.id ? 'active' : ''}" data-w-goal="${escapeHtml(g.id)}">
                <strong>${escapeHtml(isEn ? g.en : g.tr)}</strong>
                <span>${escapeHtml(isEn ? g.descEn : g.descTr)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="wizard-body" data-wizard-pane="2" ${wizardState.step === 2 ? '' : 'hidden'}>
          <div class="wizard-q">${escapeHtml(isEn ? '2. Pick the features you need (optional):' : '2. İhtiyacın olan özellikleri işaretle:')}</div>
          <div class="scope-calc-chips">
            ${WIZARD_MODULES.map((m) => `
              <label class="scope-chip ${wizardState.modules.has(m.id) ? 'selected' : ''}">
                <input type="checkbox" value="${escapeHtml(m.id)}" ${wizardState.modules.has(m.id) ? 'checked' : ''}>
                <span>${escapeHtml(isEn ? m.en : m.tr)}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <div class="wizard-body" data-wizard-pane="3" ${wizardState.step === 3 ? '' : 'hidden'}>
          <div class="wizard-q">${escapeHtml(isEn ? '3. Timeline & estimated budget:' : '3. Zaman planı ve tahmini bütçe:')}</div>
          <div class="wizard-pill-row" style="margin-bottom:14px;">
            ${TIMELINES.map((tl) => `
              <button type="button" class="wizard-pill ${wizardState.timeline === tl.id ? 'active' : ''}" data-w-timeline="${escapeHtml(tl.id)}">${escapeHtml(isEn ? tl.en : tl.tr)}</button>
            `).join('')}
          </div>
          <div class="wizard-pill-row">
            ${budgets.map((b) => `
              <button type="button" class="wizard-pill ${wizardState.budget === b ? 'active' : ''}" data-w-budget="${escapeHtml(b)}">${escapeHtml(b)}</button>
            `).join('')}
          </div>
        </div>

        <div class="wizard-body" data-wizard-pane="4" ${wizardState.step === 4 ? '' : 'hidden'}>
          <div class="wizard-summary-box" id="wizard-summary-box"></div>
        </div>

        <div class="wizard-footer">
          <button type="button" class="btn btn-ghost btn-sm" id="wizard-prev-btn" ${wizardState.step === 1 ? 'disabled' : ''}>${escapeHtml(isEn ? '← Back' : '← Geri')}</button>
          <div class="wizard-footer-right">
            <button type="button" class="btn btn-primary btn-sm" id="wizard-next-btn" ${wizardState.step === 4 ? 'hidden' : ''}>${escapeHtml(isEn ? 'Next Step →' : 'Sonraki Adım →')}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="wizard-pdf-btn" ${wizardState.step === 4 ? '' : 'hidden'}>${escapeHtml(isEn ? 'EA PDF Summary' : 'EA Logolu PDF Özet')}</button>
            <button type="button" class="btn btn-primary btn-sm" id="wizard-apply-btn" ${wizardState.step === 4 ? '' : 'hidden'}>${escapeHtml(isEn ? 'Prefill Form →' : 'Formu Otomatik Doldur →')}</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function computeSummary(currentLang) {
  const isEn = currentLang === 'en';
  const goal = WIZARD_GOALS.find((g) => g.id === wizardState.goal) || WIZARD_GOALS[0];
  const mods = WIZARD_MODULES.filter((m) => wizardState.modules.has(m.id));
  const tl = TIMELINES.find((t) => t.id === wizardState.timeline) || TIMELINES[1];
  const minW = Math.max(1, Math.round(goal.minW + mods.reduce((s, m) => s + m.minW, 0)));
  const maxW = Math.max(minW + 1, Math.ceil(goal.maxW + mods.reduce((s, m) => s + m.maxW, 0)));
  return {
    goal,
    goalLabel: isEn ? goal.en : goal.tr,
    mods,
    modLabels: mods.map((m) => (isEn ? m.en : m.tr)),
    timelineLabel: isEn ? tl.en : tl.tr,
    budget: wizardState.budget || (isEn ? 'Not specified' : 'Belirtilmedi'),
    minW,
    maxW
  };
}

function openEaPdfBrief(settings, currentLang, escapeHtml) {
  const s = computeSummary(currentLang);
  const owner = settings?.ownerName || 'Emre Aras';
  const email = settings?.contact?.email || 'arase992@gmail.com';
  const origin = window.location.origin;
  const dateStr = new Date().toLocaleDateString('tr-TR');

  const html = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Proje Kapsam Özeti — ${escapeHtml(owner)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; color: #0f172a; background: #f1f5f9; margin: 0; padding: 28px; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; padding: 42px 46px; border-radius: 14px; box-shadow: 0 18px 40px rgba(15,23,42,0.12); }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 2px solid #4f46e5; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { display: flex; align-items: center; gap: 14px; }
    .brand img { width: 52px; height: 52px; border-radius: 50%; border: 1px solid rgba(100,82,62,0.35); }
    .brand h1 { margin: 0; font-size: 1.45rem; }
    .brand span { font-size: 0.85rem; color: #475569; }
    .meta { text-align: right; font-size: 0.85rem; color: #475569; }
    .kpi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 18px 0 24px; }
    .kpi div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; }
    .kpi small { display: block; color: #64748b; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.06em; }
    .kpi strong { font-size: 0.98rem; }
    h2 { font-size: 0.88rem; text-transform: uppercase; letter-spacing: 0.08em; color: #4f46e5; margin: 20px 0 10px; }
    ul { margin: 0; padding-left: 20px; line-height: 1.7; }
    .print-bar { text-align: center; margin-bottom: 18px; }
    .print-bar button { background: #4f46e5; color: #fff; border: none; padding: 10px 20px; border-radius: 999px; font-weight: 700; cursor: pointer; }
    .foot { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 0.82rem; color: #64748b; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    @media print { body { background: #fff; padding: 0; } .print-bar { display: none; } .sheet { box-shadow: none; padding: 18px; } }
  </style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">PDF Olarak Kaydet / Yazdır</button></div>
  <div class="sheet">
    <div class="head">
      <div class="brand">
        <div>
          <h1 style="display:inline-flex;align-items:baseline;gap:2px;"><span style="font-family:Consolas,monospace;color:#4f46e5;font-size:0.9em;">&lt;</span><span>${escapeHtml(String(owner).split(/\s+/)[0] || owner)}</span>${String(owner).split(/\s+/).length > 1 ? `<span style="margin-left:0.22em;background:linear-gradient(115deg,#6b5344 0%,#4338ca 58%,#0284c7 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${escapeHtml(String(owner).split(/\s+/).slice(1).join(' '))}</span>` : ''}<span style="font-family:Consolas,monospace;color:#4f46e5;font-size:0.9em;">/&gt;</span></h1>
          <span style="display:block;">Proje Kapsam &amp; Planlama Özeti</span>
        </div>
      </div>
      <div class="meta">Tarih: ${escapeHtml(dateStr)}<br>${escapeHtml(email)}</div>
    </div>
    <p style="font-size:1.05rem;font-weight:700;margin:0 0 6px;">Seçilen Hedef: ${escapeHtml(s.goalLabel)}</p>
    <p style="font-size:0.9rem;color:#475569;margin:0;">Önerilen Yaklaşım: ${escapeHtml(s.goal.stackTr)}</p>
    <div class="kpi">
      <div><small>Tahmini Süre</small><strong>${s.minW}–${s.maxW} Hafta</strong></div>
      <div><small>Zaman Planı</small><strong>${escapeHtml(s.timelineLabel)}</strong></div>
      <div><small>Bütçe Aralığı</small><strong>${escapeHtml(s.budget)}</strong></div>
    </div>
    <h2>Seçilen Özellikler &amp; Modüller</h2>
    <ul>${s.modLabels.length ? s.modLabels.map((m) => `<li>${escapeHtml(m)}</li>`).join('') : '<li>Temel kurulum kapsamı</li>'}</ul>
    <h2>Çalışma Garantileri</h2>
    <ul>${GUARANTEES.map((g) => `<li><strong>${escapeHtml(g.trTitle)}:</strong> ${escapeHtml(g.trDesc)}</li>`).join('')}</ul>
    <div class="foot">
      <span>${escapeHtml(origin)}</span>
      <span>Bu belge ön bilgilendirme amaçlıdır; kesin teklif görüşme sonrası paylaşılır.</span>
    </div>
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'emre-aras-proje-ozeti.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
}

export function bindConversionWidgets(settings, currentLang, escapeHtml) {
  const wrap = document.getElementById('scope-calculator');

  const syncWizardUI = () => {
    if (!wrap) return;
    wrap.querySelectorAll('[data-wizard-pane]').forEach((pane) => {
      pane.hidden = Number(pane.dataset.wizardPane) !== wizardState.step;
    });
    wrap.querySelectorAll('[data-w-step-jump]').forEach((dot) => {
      const n = Number(dot.dataset.wStepJump);
      dot.classList.toggle('active', n === wizardState.step);
      dot.classList.toggle('done', n < wizardState.step);
    });
    wrap.querySelectorAll('[data-w-goal]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wGoal === wizardState.goal);
    });
    wrap.querySelectorAll('input[type="checkbox"]').forEach((inp) => {
      inp.checked = wizardState.modules.has(inp.value);
      inp.closest('.scope-chip')?.classList.toggle('selected', inp.checked);
    });
    wrap.querySelectorAll('[data-w-timeline]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wTimeline === wizardState.timeline);
    });
    wrap.querySelectorAll('[data-w-budget]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.wBudget === wizardState.budget);
    });

    const prevBtn = document.getElementById('wizard-prev-btn');
    const nextBtn = document.getElementById('wizard-next-btn');
    const pdfBtn = document.getElementById('wizard-pdf-btn');
    const applyBtn = document.getElementById('wizard-apply-btn');
    if (prevBtn) prevBtn.disabled = wizardState.step === 1;
    if (nextBtn) nextBtn.hidden = wizardState.step === 4;
    if (pdfBtn) pdfBtn.hidden = wizardState.step !== 4;
    if (applyBtn) applyBtn.hidden = wizardState.step !== 4;

    if (wizardState.step === 4) {
      const sum = computeSummary(currentLang);
      const isEn = currentLang === 'en';
      const box = document.getElementById('wizard-summary-box');
      if (box) {
        box.innerHTML = `
          <div class="ws-grid">
            <div><small>${escapeHtml(isEn ? 'Project Goal' : 'Proje Hedefi')}</small><strong>${escapeHtml(sum.goalLabel)}</strong></div>
            <div><small>${escapeHtml(isEn ? 'Estimated Timeline' : 'Tahmini Süre')}</small><strong class="ws-accent">${sum.minW}–${sum.maxW} ${escapeHtml(isEn ? 'weeks' : 'hafta')}</strong></div>
            <div><small>${escapeHtml(isEn ? 'Budget Range' : 'Bütçe Aralığı')}</small><strong>${escapeHtml(sum.budget)}</strong></div>
          </div>
          <div class="ws-stack"><strong>${escapeHtml(isEn ? 'Recommended Stack:' : 'Önerilen Altyapı:')}</strong> ${escapeHtml(sum.goal.stackTr)}</div>
          <div class="ws-mods">${sum.modLabels.length ? sum.modLabels.map((m) => `<span class="tag">${escapeHtml(m)}</span>`).join('') : `<span class="tag">${escapeHtml(isEn ? 'Core Setup' : 'Temel Kurulum')}</span>`}</div>
        `;
      }
    }
  };

  // Bind scenario quick-pick buttons inside Services section
  document.querySelectorAll('[data-scenario-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizardState.goal = btn.dataset.scenarioGoal || 'web';
      const modList = (btn.dataset.scenarioModules || '').split(',').filter(Boolean);
      wizardState.modules = new Set(modList);
      wizardState.step = 4;
      syncWizardUI();
      document.getElementById('sihirbaz')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  if (!wrap) return;
  syncWizardUI();

  wrap.querySelectorAll('[data-w-step-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizardState.step = Number(btn.dataset.wStepJump) || 1;
      syncWizardUI();
    });
  });
  wrap.querySelectorAll('[data-w-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizardState.goal = btn.dataset.wGoal;
      syncWizardUI();
    });
  });
  wrap.querySelectorAll('input[type="checkbox"]').forEach((inp) => {
    inp.addEventListener('change', () => {
      if (inp.checked) wizardState.modules.add(inp.value);
      else wizardState.modules.delete(inp.value);
      inp.closest('.scope-chip')?.classList.toggle('selected', inp.checked);
    });
  });
  wrap.querySelectorAll('[data-w-timeline]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizardState.timeline = btn.dataset.wTimeline;
      syncWizardUI();
    });
  });
  wrap.querySelectorAll('[data-w-budget]').forEach((btn) => {
    btn.addEventListener('click', () => {
      wizardState.budget = btn.dataset.wBudget;
      syncWizardUI();
    });
  });

  document.getElementById('wizard-prev-btn')?.addEventListener('click', () => {
    if (wizardState.step > 1) { wizardState.step -= 1; syncWizardUI(); }
  });
  document.getElementById('wizard-next-btn')?.addEventListener('click', () => {
    if (wizardState.step < 4) { wizardState.step += 1; syncWizardUI(); }
  });
  document.getElementById('wizard-pdf-btn')?.addEventListener('click', () => {
    openEaPdfBrief(settings, currentLang, escapeHtml);
  });
  document.getElementById('wizard-apply-btn')?.addEventListener('click', () => {
    const sum = computeSummary(currentLang);
    const form = document.getElementById('contact-form');
    if (!form) return;
    if (form.projectType && [...form.projectType.options].some((o) => o.value === sum.goal.type)) {
      form.projectType.value = sum.goal.type;
    }
    if (form.budget && [...form.budget.options].some((o) => o.value === sum.budget)) {
      form.budget.value = sum.budget;
    }
    const modLines = sum.modLabels.length ? sum.modLabels.map((m) => `- ${m}`).join('\n') : '- Temel kurulum';
    form.message.value = currentLang === 'en'
      ? `Goal: ${sum.goalLabel}\nTimeline: ${sum.timelineLabel} (~${sum.minW}–${sum.maxW} weeks)\nBudget: ${sum.budget}\nModules:\n${modLines}\n\nNotes: `
      : `Hedef: ${sum.goalLabel}\nZaman Planı: ${sum.timelineLabel} (~${sum.minW}–${sum.maxW} hafta)\nBütçe: ${sum.budget}\nÖzellikler:\n${modLines}\n\nKısa notum: `;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form.name?.focus();
  });
}
