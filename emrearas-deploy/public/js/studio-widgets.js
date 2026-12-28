// Modular Interactive Studio Widgets:
// 1. Cinematic Atölye Mührü Intro Curtain
// 2. Live "Now / Roadmap" Panel
// 3. Interactive Before / After Comparison Slider
// 4. Interactive Milestones Story Track
// 5. Moderated Visitor Guestbook Wall
// 6. Floating "Emre Asistan" Smart Chat Assistant

/* ==================== 1. CINEMATIC INTRO CURTAIN ==================== */
export function runIntroCurtain(settings, isPreview = false) {
  const curtain = document.getElementById('intro-curtain');
  if (!curtain) return;
  if (isPreview || settings?.intro?.enabled === false) {
    curtain.hidden = true;
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    curtain.hidden = true;
    return;
  }
  let seen = false;
  try { seen = sessionStorage.getItem('ea_intro_seen') === '1'; } catch { /* ignore */ }
  if (seen) {
    curtain.hidden = true;
    return;
  }
  try { sessionStorage.setItem('ea_intro_seen', '1'); } catch { /* ignore */ }

  const tagEl = document.getElementById('intro-tagline');
  if (tagEl) tagEl.textContent = settings?.intro?.tagline || 'EMRE ARAS · STUDIO';

  curtain.hidden = false;
  curtain.classList.remove('leaving');
  setTimeout(() => {
    curtain.classList.add('leaving');
    setTimeout(() => { curtain.hidden = true; }, 520);
  }, 950);
}

/* ==================== 2. NOW / ROADMAP SECTION ==================== */
export function buildNowSection(sec, settings, lang, esc, pick, sectionHeaderHtml) {
  const now = settings?.now || {};
  const focus = pick(now.focus || '', now.focusEn || '');
  const items = Array.isArray(now.items) ? now.items : [];
  if (!focus && !items.length) return '';

  const cards = items.map((it) => {
    const pct = Math.max(0, Math.min(100, Number(it.progress) || 0));
    const statusCls = String(it.status || '').toLowerCase().includes('tamam')
      ? 'done'
      : (String(it.status || '').toLowerCase().includes('sıra') ? 'queued' : 'active');
    return `
      <article class="now-card spotlight-card">
        <div class="now-card-top">
          <span class="now-status ${statusCls}">${esc(it.status || 'Aktif')}</span>
          <span class="now-pct">${pct}%</span>
        </div>
        <h3 class="now-card-title">${esc(it.title)}</h3>
        ${it.note ? `<p class="now-card-note">${esc(it.note)}</p>` : ''}
        <div class="now-progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
          <div class="now-progress-fill" style="width:${pct}%"></div>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section class="section" id="${esc(sec.anchor || 'su-an')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="now-focus-bar">
          <div class="now-focus-left">
            <span class="now-pulse-dot" aria-hidden="true"></span>
            <div>
              <div class="now-focus-label">${lang === 'en' ? 'CURRENT FOCUS' : 'GÜNCEL ODAK'}</div>
              <div class="now-focus-text">${esc(focus || 'Aktif geliştirme sürüyor')}</div>
            </div>
          </div>
          ${now.updatedAt ? `<span class="now-updated">${lang === 'en' ? 'Updated:' : 'Güncelleme:'} ${esc(now.updatedAt)}</span>` : ''}
        </div>
        <div class="now-grid">${cards}</div>
      </div>
    </section>
  `;
}

/* ==================== 3. BEFORE / AFTER SLIDER ==================== */
export function buildBeforeAfterSection(sec, settings, lang, esc, pick, safeUrl, sectionHeaderHtml) {
  const ba = settings?.beforeAfter || {};
  const bLabel = pick(ba.beforeLabel || 'Önce', ba.beforeLabelEn || 'Before');
  const aLabel = pick(ba.afterLabel || 'Sonra', ba.afterLabelEn || 'After');
  const bImg = safeUrl(ba.beforeImage || '');
  const aImg = safeUrl(ba.afterImage || '');

  const beforeVisual = bImg
    ? `<img src="${esc(bImg)}" alt="${esc(bLabel)}" class="ba-photo">`
    : `
      <div class="ba-mock ba-mock-before">
        <div class="ba-mock-header">⚠ ${esc(lang === 'en' ? 'Manual Sheet · Errors Found' : 'Manuel Çizelge · Çakışma Tespit Edildi')}</div>
        <div class="ba-sheet-grid">
          <div class="ba-cell err">Pzt: Ali</div><div class="ba-cell">Sal: —</div><div class="ba-cell err">Çar: Ali</div>
          <div class="ba-cell">Per: Ayşe</div><div class="ba-cell warn">Cum: ???</div><div class="ba-cell err">Cmt: Ali</div>
          <div class="ba-cell warn">Paz: Eksik</div><div class="ba-cell err">İzin Çakıştı</div><div class="ba-cell">Elle Kontrol</div>
        </div>
        <p class="ba-mock-note">${esc(ba.beforeSummary || 'Dağınık tablolar, saatler süren elle kontrol ve çakışma riski.')}</p>
      </div>
    `;

  const afterVisual = aImg
    ? `<img src="${esc(aImg)}" alt="${esc(aLabel)}" class="ba-photo">`
    : `
      <div class="ba-mock ba-mock-after">
        <div class="ba-mock-header ok">✓ ${esc(lang === 'en' ? 'NOS Automated Engine · 0 Conflicts' : 'NOS Otomasyon Motoru · 0 Çakışma')}</div>
        <div class="ba-sheet-grid">
          <div class="ba-cell ok">Pzt: Ali ✓</div><div class="ba-cell ok">Sal: Ayşe ✓</div><div class="ba-cell ok">Çar: Mert ✓</div>
          <div class="ba-cell ok">Per: Deniz ✓</div><div class="ba-cell ok">Cum: Ali ✓</div><div class="ba-cell ok">Cmt: Ayşe ✓</div>
          <div class="ba-cell ok">Paz: Mert ✓</div><div class="ba-cell ok">Dengeli Dağılım</div><div class="ba-cell ok">Tek Tık Çıktı</div>
        </div>
        <p class="ba-mock-note">${esc(ba.afterSummary || 'Otomatik adil dağılım, sıfır çakışma ve modern yönetim paneli.')}</p>
      </div>
    `;

  return `
    <section class="section" id="${esc(sec.anchor || 'fark')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="ba-wrapper">
          <div class="ba-stage" id="ba-stage" style="--ba-pos: 50%;">
            <div class="ba-layer ba-after">${afterVisual}</div>
            <div class="ba-layer ba-before">${beforeVisual}</div>
            <span class="ba-pill left">${esc(bLabel)}</span>
            <span class="ba-pill right">${esc(aLabel)}</span>
            <div class="ba-divider" aria-hidden="true">
              <div class="ba-handle">⇆</div>
            </div>
            <input type="range" class="ba-range" id="ba-range" min="4" max="96" value="50" aria-label="${esc(lang === 'en' ? 'Compare before and after' : 'Önce ve sonra karşılaştırma kaydırıcısı')}">
          </div>
          <div class="ba-captions">
            <div><strong>${esc(bLabel)}</strong><span>${esc(ba.beforeSummary || '')}</span></div>
            <div style="text-align:right;"><strong>${esc(aLabel)}</strong><span>${esc(ba.afterSummary || '')}</span></div>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindBeforeAfterSlider() {
  const stage = document.getElementById('ba-stage');
  const range = document.getElementById('ba-range');
  if (!stage || !range) return;
  const apply = (val) => {
    const clamped = Math.max(4, Math.min(96, Number(val) || 50));
    stage.style.setProperty('--ba-pos', `${clamped}%`);
    range.value = String(clamped);
  };
  range.addEventListener('input', (e) => apply(e.target.value));
}

/* ==================== 4. INTERACTIVE MILESTONES ==================== */
export function buildMilestonesSection(sec, milestones, lang, esc, sectionHeaderHtml) {
  const list = Array.isArray(milestones) ? milestones : [];
  if (!list.length) return '';
  const first = list[list.length - 1];

  return `
    <section class="section" id="${esc(sec.anchor || 'yolculuk')}">
      <div class="container">
        ${sectionHeaderHtml(sec, `
          <div class="ms-nav-btns">
            <button type="button" class="icon-btn-circle" id="ms-prev" aria-label="${lang === 'en' ? 'Previous' : 'Önceki'}">‹</button>
            <button type="button" class="icon-btn-circle" id="ms-next" aria-label="${lang === 'en' ? 'Next' : 'Sonraki'}">›</button>
          </div>
        `)}
        <div class="milestones-track" id="milestones-track" role="tablist">
          ${list.map((m, idx) => `
            <button type="button" class="milestone-card ${idx === list.length - 1 ? 'active' : ''}" data-ms-idx="${idx}" role="tab">
              <div class="ms-top">
                <span class="ms-date">${esc(m.date || '')}</span>
                ${m.tag ? `<span class="ms-tag">${esc(m.tag)}</span>` : ''}
              </div>
              <div class="ms-title">${esc(m.title)}</div>
            </button>
          `).join('')}
        </div>
        <div class="milestone-detail spotlight-card" id="milestone-detail">
          <div class="ms-detail-meta">
            <span class="ms-date" id="ms-d-date">${esc(first.date || '')}</span>
            <span class="ms-tag" id="ms-d-tag">${esc(first.tag || '')}</span>
          </div>
          <h3 id="ms-d-title">${esc(first.title)}</h3>
          <p id="ms-d-desc">${esc(first.description || '')}</p>
        </div>
      </div>
    </section>
  `;
}

export function bindMilestonesTrack(milestones) {
  const track = document.getElementById('milestones-track');
  if (!track || !Array.isArray(milestones) || !milestones.length) return;
  const cards = [...track.querySelectorAll('.milestone-card')];
  let activeIdx = milestones.length - 1;

  const select = (idx) => {
    activeIdx = (idx + milestones.length) % milestones.length;
    const m = milestones[activeIdx];
    cards.forEach((c, i) => c.classList.toggle('active', i === activeIdx));
    document.getElementById('ms-d-date').textContent = m.date || '';
    const tagEl = document.getElementById('ms-d-tag');
    tagEl.textContent = m.tag || '';
    tagEl.hidden = !m.tag;
    document.getElementById('ms-d-title').textContent = m.title || '';
    document.getElementById('ms-d-desc').textContent = m.description || '';
    cards[activeIdx]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  cards.forEach((btn) => btn.addEventListener('click', () => select(Number(btn.dataset.msIdx))));
  document.getElementById('ms-prev')?.addEventListener('click', () => select(activeIdx - 1));
  document.getElementById('ms-next')?.addEventListener('click', () => select(activeIdx + 1));
}

/* ==================== 5. MODERATED GUESTBOOK ==================== */
export function buildGuestbookSection(sec, entries, lang, esc, sectionHeaderHtml) {
  const list = Array.isArray(entries) ? entries : [];
  const cardsHtml = list.length
    ? list.map((g) => `
        <article class="guestbook-card spotlight-card">
          <p class="gb-message">“${esc(g.message)}”</p>
          <div class="gb-meta">
            <strong>${esc(g.name)}</strong>
            ${g.role ? `<span>${esc(g.role)}</span>` : ''}
          </div>
        </article>
      `).join('')
    : `<div class="gb-empty">${lang === 'en' ? 'Be the first to leave a note! Approved notes appear right here.' : 'İlk notu sen bırak! Onaylanan ziyaretçi notları bu duvarda yayınlanır.'}</div>`;

  return `
    <section class="section" id="${esc(sec.anchor || 'ziyaretci-defteri')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="guestbook-layout">
          <div class="guestbook-grid">${cardsHtml}</div>
          <div class="guestbook-form-card spotlight-card">
            <h3>${lang === 'en' ? 'Leave a Note' : 'Bir Not Bırak'}</h3>
            <p class="gb-form-sub">${lang === 'en' ? 'Notes are reviewed before publishing to keep the wall clean.' : 'Spamı önlemek için notlar onaylandıktan sonra duvarda görünür.'}</p>
            <div id="gb-feedback" class="form-feedback" hidden></div>
            <form id="guestbook-form" novalidate>
              <input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0;" aria-hidden="true">
              <div class="field">
                <label for="gb-name">${lang === 'en' ? 'Your Name *' : 'Adın *'}</label>
                <input id="gb-name" name="name" required maxlength="60" placeholder="${lang === 'en' ? 'e.g. Deniz' : 'Örn: Deniz'}">
              </div>
              <div class="field">
                <label for="gb-role">${lang === 'en' ? 'Role / City (optional)' : 'Unvan / Şehir (isteğe bağlı)'}</label>
                <input id="gb-role" name="role" maxlength="60" placeholder="${lang === 'en' ? 'e.g. Developer' : 'Örn: Eczacı, Yazılımcı…'}">
              </div>
              <div class="field">
                <label for="gb-msg">${lang === 'en' ? 'Your Message *' : 'Notun *'}</label>
                <textarea id="gb-msg" name="message" required maxlength="400" style="min-height:86px;" placeholder="${lang === 'en' ? 'What do you think about the site or NOS?' : 'Site veya projeler hakkındaki kısa düşüncen…'}"></textarea>
              </div>
              <button type="submit" class="btn btn-primary" id="gb-submit" style="width:100%;">${lang === 'en' ? 'Send Note' : 'Not Gönder'}</button>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function bindGuestbookForm(lang) {
  const form = document.getElementById('guestbook-form');
  const fb = document.getElementById('gb-feedback');
  const btn = document.getElementById('gb-submit');
  if (!form || !fb || !btn) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fb.hidden = true;
    btn.disabled = true;
    try {
      const res = await fetch('/api/public/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.value.trim(),
          role: form.role.value.trim(),
          message: form.message.value.trim(),
          website: form.website.value
        })
      });
      const json = await res.json();
      if (!res.ok) {
        fb.className = 'form-feedback error';
        fb.textContent = json.error || 'Gönderilemedi.';
      } else {
        fb.className = 'form-feedback success';
        fb.textContent = lang === 'en'
          ? 'Thank you! Your note was sent for approval.'
          : 'Teşekkürler! Notun onaylandıktan sonra duvarda yayınlanacak.';
        form.reset();
      }
      fb.hidden = false;
    } catch {
      fb.className = 'form-feedback error';
      fb.textContent = lang === 'en' ? 'Connection error.' : 'Bağlantı hatası.';
      fb.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
}

/* ==================== 6. EMRE ASISTAN (FLOATING SMART CHAT) ==================== */
let assistantBound = false;
let assistantMessages = [];

function buildAssistantReply(query, siteData, lang) {
  const q = String(query || '').toLowerCase();
  const s = siteData?.settings || {};
  const projects = siteData?.projects || [];
  const services = siteData?.services || [];
  const customQa = s.assistant?.customQa || [];

  // Check custom Q&As configured in Portal first
  for (const qa of customQa) {
    const words = String(qa.question || '').toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
    if (words.some((w) => q.includes(w))) {
      return { text: qa.answer, link: null };
    }
  }

  if (q.includes('nos') || q.includes('nöbet') || q.includes('nobet') || q.includes('shift')) {
    const nos = projects.find((p) => p.id === 'prj_nos_nobet') || projects[0];
    return {
      text: lang === 'en'
        ? (nos?.descriptionEn || 'NOS automates fair, conflict-free shift scheduling.')
        : (nos?.description || 'NOS, nöbet çizelgelerini adil ve çakışmasız biçimde otomatik oluşturur.'),
      link: { label: lang === 'en' ? 'View Projects' : 'Projeleri Gör', href: '#projeler' }
    };
  }
  if (q.includes('proje') || q.includes('project') || q.includes('aras ai') || q.includes('portal')) {
    const names = projects.map((p) => `• ${lang === 'en' && p.titleEn ? p.titleEn : p.title}`).join('\n');
    return {
      text: (lang === 'en' ? 'Featured projects:\n' : 'Sitedeki gerçek projeler:\n') + names,
      link: { label: lang === 'en' ? 'Jump to Projects' : 'Projelere Git', href: '#projeler' }
    };
  }
  if (q.includes('hizmet') || q.includes('service') || q.includes('fiyat') || q.includes('price') || q.includes('ne yapı')) {
    const list = services.map((sv) => `• ${lang === 'en' && sv.titleEn ? sv.titleEn : sv.title} (${sv.duration || '—'})`).join('\n');
    return {
      text: (lang === 'en' ? 'Here is how I can help:\n' : 'Sunduğum hizmetler:\n') + list,
      link: { label: lang === 'en' ? 'Services' : 'Hizmetleri Gör', href: '#hizmetler' }
    };
  }
  if (q.includes('randevu') || q.includes('toplantı') || q.includes('görüş') || q.includes('book') || q.includes('call')) {
    return {
      text: lang === 'en'
        ? 'You can pick a day and time directly from the online booking calendar.'
        : 'Online randevu takviminden uygun gün ve saati seçerek hemen görüşme talep edebilirsin.',
      link: { label: lang === 'en' ? 'Book a Call' : 'Randevu Takvimine Git', href: '#randevu' }
    };
  }
  if (q.includes('iletişim') || q.includes('mail') || q.includes('ulaş') || q.includes('contact') || q.includes('instagram') || q.includes('github')) {
    const email = s.contact?.email || '';
    const socials = (s.socialLinks || []).map((x) => x.label).join(', ');
    return {
      text: lang === 'en'
        ? `Email: ${email || 'via contact form'}\nSocial: ${socials || '—'}`
        : `E-posta: ${email || 'İletişim formu üzerinden'}\nSosyal: ${socials || '—'}`,
      link: { label: lang === 'en' ? 'Contact Form' : 'İletişime Git', href: '#iletisim' }
    };
  }
  if (q.includes('şimdi') || q.includes('şu an') || q.includes('now') || q.includes('çalış')) {
    return {
      text: lang === 'en'
        ? `Current focus: ${s.now?.focusEn || s.now?.focus || 'Active development.'}`
        : `Güncel odak: ${s.now?.focus || 'Aktif geliştirme sürüyor.'}`,
      link: { label: lang === 'en' ? 'View Now Panel' : 'Canlı Stüdyoya Git', href: '#su-an' }
    };
  }
  if (q.includes('cv') || q.includes('özgeçmiş') || q.includes('resume')) {
    return {
      text: lang === 'en' ? 'You can view or print the up-to-date CV page directly.' : 'Güncel ve yazdırılabilir CV sayfasını doğrudan açabilirsin.',
      link: { label: lang === 'en' ? 'Open CV' : 'CV Sayfasını Aç', href: '/cv' }
    };
  }
  return {
    text: lang === 'en'
      ? 'I can tell you about NOS, projects, services, current focus, booking, or contact details. Pick a topic below or use the contact form!'
      : 'NOS, projeler, hizmetler, güncel odak, randevu veya iletişim hakkında yanıt verebilirim. Aşağıdaki kısayollardan birini seçebilirsin!',
    link: { label: lang === 'en' ? 'Contact Form' : 'Teklif / İletişim Formu', href: '#iletisim' }
  };
}

export function initAssistantWidget(siteData, lang, esc, pick) {
  const launcher = document.getElementById('assistant-launcher');
  const drawer = document.getElementById('assistant-drawer');
  if (!launcher || !drawer) return;
  const cfg = siteData?.settings?.assistant || {};
  if (cfg.enabled === false) {
    launcher.hidden = true;
    drawer.hidden = true;
    return;
  }

  launcher.hidden = false;
  document.getElementById('assistant-title').textContent = cfg.name || 'Emre Asistan';
  const greeting = pick(cfg.greeting || 'Merhaba! Sana nasıl yardımcı olabilirim?', cfg.greetingEn || 'Hi! How can I help?');

  if (!assistantMessages.length) {
    assistantMessages = [{ role: 'bot', text: greeting, link: null }];
  }

  const chips = lang === 'en'
    ? ['What is NOS?', 'Projects', 'Services', 'Book a call', 'Contact']
    : ['NOS nedir?', 'Projeler', 'Hizmetler', 'Randevu', 'İletişim'];

  const renderMsgs = () => {
    const body = document.getElementById('assistant-messages');
    body.innerHTML = assistantMessages.map((m) => `
      <div class="ast-msg ${m.role}">
        <div class="ast-bubble">${esc(m.text).replaceAll('\n', '<br>')}</div>
        ${m.link ? `<a href="${esc(m.link.href)}" class="ast-jump">${esc(m.link.label)} →</a>` : ''}
      </div>
    `).join('');
    body.scrollTop = body.scrollHeight;
  };

  const renderChips = () => {
    const chipBox = document.getElementById('assistant-chips');
    chipBox.innerHTML = chips.map((c) => `<button type="button" class="ast-chip">${esc(c)}</button>`).join('');
    chipBox.querySelectorAll('.ast-chip').forEach((btn) => {
      btn.addEventListener('click', () => sendQuery(btn.textContent));
    });
  };

  const sendQuery = (text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    assistantMessages.push({ role: 'user', text: clean, link: null });
    const reply = buildAssistantReply(clean, siteData, lang);
    assistantMessages.push({ role: 'bot', text: reply.text, link: reply.link });
    renderMsgs();
  };

  renderMsgs();
  renderChips();

  if (assistantBound) return;
  assistantBound = true;

  launcher.addEventListener('click', () => {
    drawer.hidden = !drawer.hidden;
    if (!drawer.hidden) {
      renderMsgs();
      document.getElementById('assistant-input')?.focus();
    }
  });
  document.getElementById('assistant-close')?.addEventListener('click', () => { drawer.hidden = true; });
  document.getElementById('assistant-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('assistant-input');
    sendQuery(inp.value);
    inp.value = '';
  });
}
