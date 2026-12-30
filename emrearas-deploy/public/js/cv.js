let data = null;
let lang = 'tr';

const LABELS = {
  tr: {
    summary: 'Profesyonel Özet',
    experience: 'Deneyim',
    projects: 'Seçili Projeler',
    education: 'Eğitim',
    skills: 'Yetenekler',
    languages: 'Diller',
    certifications: 'Sertifikalar',
    print: 'PDF Olarak İndir / Yazdır',
    toggle: 'EN'
  },
  en: {
    summary: 'Professional Summary',
    experience: 'Experience',
    projects: 'Selected Projects',
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
    certifications: 'Certifications',
    print: 'Download PDF / Print',
    toggle: 'TR'
  }
};

function esc(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function render() {
  if (!data) return;
  const s = data.settings;
  const cv = s.cv || {};
  const l = LABELS[lang];
  const isEn = lang === 'en';

  document.title = `${s.ownerName} — CV`;
  document.getElementById('cv-lang-btn').textContent = l.toggle;
  document.getElementById('cv-print-btn').textContent = l.print;

  if (s.theme?.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(s.theme?.customColor || '')) {
    document.documentElement.style.setProperty('--accent', s.theme.customColor);
  }

  const role = isEn && s.en?.role ? s.en.role : s.role;
  const summary = isEn && cv.summaryEn ? cv.summaryEn : (cv.summary || s.about?.bio || '');

  const expHtml = (data.experience || []).map((e) => `
    <div class="cv-item">
      <div class="cv-item-head">
        <strong>${esc(e.role)}</strong>
        <span class="cv-period">${esc(e.period)}</span>
      </div>
      <div class="cv-sub">${esc(e.company)}</div>
      <p class="cv-desc">${esc(e.description)}</p>
    </div>
  `).join('');

  const prjHtml = (data.projects || []).slice(0, 4).map((p) => `
    <div class="cv-item">
      <div class="cv-item-head">
        <strong>${esc(isEn && p.titleEn ? p.titleEn : p.title)}</strong>
        <span class="cv-period">${esc(p.year)}</span>
      </div>
      <p class="cv-desc">${esc(isEn && p.summaryEn ? p.summaryEn : p.summary)}</p>
    </div>
  `).join('');

  const eduHtml = (cv.education || []).map((ed) => `
    <div class="cv-item">
      <strong>${esc(ed.degree)}</strong>
      <div class="cv-sub">${esc(ed.school)} · ${esc(ed.period)}</div>
      ${ed.note ? `<p class="cv-desc">${esc(ed.note)}</p>` : ''}
    </div>
  `).join('');

  const skillsHtml = (data.skills || []).map((sk) => `<span class="skill-tag">${esc(sk.name)}</span>`).join('');
  const langsHtml = (cv.languages || []).map((lg) => `<div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:6px;"><strong>${esc(lg.name)}</strong><span style="color:#64748b;">${esc(lg.level)}</span></div>`).join('');
  const certsHtml = (cv.certifications || []).map((ct) => `<div class="cv-item" style="margin-bottom:10px;"><strong style="font-size:0.86rem;">${esc(ct.title)}</strong><div class="cv-sub">${esc(ct.issuer)} · ${esc(ct.year)}</div></div>`).join('');

  document.getElementById('cv-sheet').innerHTML = `
    <header class="cv-header">
      <div class="cv-brand-row">
        <div>
          <h1 class="cv-name">${(() => {
            const fullName = String(s.ownerName || 'Emre Aras').trim();
            const parts = fullName.split(/\s+/).filter(Boolean);
            const first = parts[0] || 'Emre';
            const rest = parts.slice(1).join(' ');
            return `<span class="cv-code-tag">&lt;</span><span>${esc(first)}</span>${rest ? `<span class="cv-last">${esc(rest)}</span>` : ''}<span class="cv-code-tag">/&gt;</span>`;
          })()}</h1>
          <p class="cv-role">${esc(role)}</p>
        </div>
      </div>
      <div class="cv-contact">
        ${s.contact?.email ? `<div>${esc(s.contact.email)}</div>` : ''}
        ${s.contact?.phone ? `<div>${esc(s.contact.phone)}</div>` : ''}
        ${s.contact?.location ? `<div>${esc(s.contact.location)}</div>` : ''}
      </div>
    </header>

    <section class="cv-section">
      <h2>${esc(l.summary)}</h2>
      <p class="cv-desc" style="font-size:0.93rem;">${esc(summary)}</p>
    </section>

    <div class="cv-grid">
      <div>
        <section class="cv-section">
          <h2>${esc(l.experience)}</h2>
          ${expHtml}
        </section>
        <section class="cv-section">
          <h2>${esc(l.projects)}</h2>
          ${prjHtml}
        </section>
      </div>
      <div>
        <section class="cv-section">
          <h2>${esc(l.skills)}</h2>
          <div class="skill-tags">${skillsHtml}</div>
        </section>
        ${eduHtml ? `<section class="cv-section"><h2>${esc(l.education)}</h2>${eduHtml}</section>` : ''}
        ${langsHtml ? `<section class="cv-section"><h2>${esc(l.languages)}</h2>${langsHtml}</section>` : ''}
        ${certsHtml ? `<section class="cv-section"><h2>${esc(l.certifications)}</h2>${certsHtml}</section>` : ''}
      </div>
    </div>
  `;
}

document.getElementById('cv-lang-btn').addEventListener('click', () => {
  lang = lang === 'tr' ? 'en' : 'tr';
  render();
});

document.getElementById('cv-print-btn').addEventListener('click', () => {
  window.print();
});

fetch('/api/public/site?preview=1')
  .then((r) => r.json())
  .then((json) => {
    data = json;
    render();
  })
  .catch(() => {
    document.getElementById('cv-sheet').textContent = 'CV yüklenemedi.';
  });
