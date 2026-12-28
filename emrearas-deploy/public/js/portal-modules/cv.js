export function renderCvAdmin(el, ctx) {
  const { state, api, toast, escapeHtml, tempId } = ctx;
  const cv = state.data.settings.cv || {};
  let eduList = (cv.education || []).map((x) => ({ ...x }));
  let langList = (cv.languages || []).map((x) => ({ ...x }));
  let certList = (cv.certifications || []).map((x) => ({ ...x }));

  el.innerHTML = `
    <form id="cv-form">
      <div class="settings-grid">
        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>CV / Özgeçmiş Ayarları</h3>
            <a href="/cv" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">CV Önizle / PDF İndir ↗</a>
          </div>
          <label class="checkbox-row" style="margin-bottom:14px;">
            <input type="checkbox" id="cv-enabled" ${cv.enabled !== false ? 'checked' : ''}>
            Ana ekranda “CV İndir” butonunu göster
          </label>
          <div class="form-row">
            <div class="field"><label>Buton Yazısı (TR)</label><input id="cv-lbl-tr" value="${escapeHtml(cv.buttonLabel || 'CV İndir')}"></div>
            <div class="field"><label>Buton Yazısı (EN)</label><input id="cv-lbl-en" value="${escapeHtml(cv.buttonLabelEn || 'Download CV')}"></div>
          </div>
          <div class="field">
            <label>CV Kaynağı</label>
            <div class="theme-toggle-group" id="cv-mode-group">
              <button type="button" class="theme-option ${cv.mode !== 'upload' ? 'active' : ''}" data-cv-mode="auto">Otomatik Oluşturulan (/cv)</button>
              <button type="button" class="theme-option ${cv.mode === 'upload' ? 'active' : ''}" data-cv-mode="upload">Kendi PDF Dosyam</button>
            </div>
          </div>
          <div class="field">
            <label>Yüklenen PDF URL</label>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <input id="cv-pdf-url" value="${escapeHtml(cv.uploadedUrl || '')}" placeholder="/uploads/cv-....pdf" style="flex:1;min-width:200px;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                PDF Yükle (maks 10 MB)
                <input type="file" id="cv-pdf-file" accept="application/pdf,.pdf" hidden>
              </label>
            </div>
          </div>
          <div class="form-row">
            <div class="field"><label>Özet (TR)</label><textarea id="cv-sum-tr" style="min-height:92px;">${escapeHtml(cv.summary || '')}</textarea></div>
            <div class="field"><label>Özet (EN)</label><textarea id="cv-sum-en" style="min-height:92px;">${escapeHtml(cv.summaryEn || '')}</textarea></div>
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>Eğitim Bilgileri</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-edu-btn">+ Eğitim Ekle</button>
          </div>
          <div id="edu-list" class="repeater-list"></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-header">
            <h3>Yabancı Diller</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-lang-btn">+ Dil Ekle</button>
          </div>
          <div id="lang-list" class="repeater-list"></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-header">
            <h3>Sertifikalar</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-cert-btn">+ Sertifika Ekle</button>
          </div>
          <div id="cert-list" class="repeater-list"></div>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="color:var(--text-secondary);font-size:0.88rem;">Hakkımda, Yetenekler ve Deneyim bilgileri otomatik olarak CV sayfasına aktarılır.</span>
        <button type="submit" class="btn btn-primary">CV Bilgilerini Kaydet</button>
      </div>
    </form>
  `;

  let mode = cv.mode === 'upload' ? 'upload' : 'auto';
  el.querySelectorAll('[data-cv-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.cvMode;
      el.querySelectorAll('[data-cv-mode]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  function renderEdu() {
    const h = document.getElementById('edu-list');
    h.innerHTML = eduList.map((ed, i) => `
      <div class="dynamic-row">
        <div class="dynamic-row-top"><strong>Eğitim #${i + 1}</strong><button type="button" class="icon-btn danger" data-del-edu="${i}">✕</button></div>
        <div class="form-row-3">
          <input class="input" data-edu="${i}:period" value="${escapeHtml(ed.period || '')}" placeholder="2014 — 2018">
          <input class="input" data-edu="${i}:degree" value="${escapeHtml(ed.degree || '')}" placeholder="Bölüm / Derece">
          <input class="input" data-edu="${i}:school" value="${escapeHtml(ed.school || '')}" placeholder="Okul / Üniversite">
        </div>
        <input class="input" data-edu="${i}:note" value="${escapeHtml(ed.note || '')}" placeholder="Ek not (isteğe bağlı)">
      </div>
    `).join('') || '<div style="color:var(--text-muted);font-size:0.85rem;">Kayıt yok.</div>';
    h.querySelectorAll('[data-edu]').forEach((inp) => inp.addEventListener('input', () => {
      const [idx, field] = inp.dataset.edu.split(':');
      eduList[Number(idx)][field] = inp.value;
    }));
    h.querySelectorAll('[data-del-edu]').forEach((btn) => btn.addEventListener('click', () => {
      eduList.splice(Number(btn.dataset.delEdu), 1); renderEdu();
    }));
  }

  function renderLangs() {
    const h = document.getElementById('lang-list');
    h.innerHTML = langList.map((lg, i) => `
      <div class="list-row">
        <div class="form-row" style="flex:1;margin:0;">
          <input class="input" data-lg="${i}:name" value="${escapeHtml(lg.name || '')}" placeholder="Dil">
          <input class="input" data-lg="${i}:level" value="${escapeHtml(lg.level || '')}" placeholder="Seviye">
        </div>
        <button type="button" class="icon-btn danger" data-del-lg="${i}">✕</button>
      </div>
    `).join('') || '<div style="color:var(--text-muted);font-size:0.85rem;">Kayıt yok.</div>';
    h.querySelectorAll('[data-lg]').forEach((inp) => inp.addEventListener('input', () => {
      const [idx, field] = inp.dataset.lg.split(':');
      langList[Number(idx)][field] = inp.value;
    }));
    h.querySelectorAll('[data-del-lg]').forEach((btn) => btn.addEventListener('click', () => {
      langList.splice(Number(btn.dataset.delLg), 1); renderLangs();
    }));
  }

  function renderCerts() {
    const h = document.getElementById('cert-list');
    h.innerHTML = certList.map((ct, i) => `
      <div class="dynamic-row">
        <div class="dynamic-row-top"><strong>Sertifika #${i + 1}</strong><button type="button" class="icon-btn danger" data-del-ct="${i}">✕</button></div>
        <input class="input" data-ct="${i}:title" value="${escapeHtml(ct.title || '')}" placeholder="Sertifika adı">
        <div class="form-row">
          <input class="input" data-ct="${i}:issuer" value="${escapeHtml(ct.issuer || '')}" placeholder="Kurum">
          <input class="input" data-ct="${i}:year" value="${escapeHtml(ct.year || '')}" placeholder="Yıl">
        </div>
      </div>
    `).join('') || '<div style="color:var(--text-muted);font-size:0.85rem;">Kayıt yok.</div>';
    h.querySelectorAll('[data-ct]').forEach((inp) => inp.addEventListener('input', () => {
      const [idx, field] = inp.dataset.ct.split(':');
      certList[Number(idx)][field] = inp.value;
    }));
    h.querySelectorAll('[data-del-ct]').forEach((btn) => btn.addEventListener('click', () => {
      certList.splice(Number(btn.dataset.delCt), 1); renderCerts();
    }));
  }

  renderEdu(); renderLangs(); renderCerts();

  document.getElementById('add-edu-btn').addEventListener('click', () => { eduList.push({ id: tempId('edu'), period: '', degree: '', school: '', note: '' }); renderEdu(); });
  document.getElementById('add-lang-btn').addEventListener('click', () => { langList.push({ id: tempId('lng'), name: '', level: '' }); renderLangs(); });
  document.getElementById('add-cert-btn').addEventListener('click', () => { certList.push({ id: tempId('crt'), title: '', issuer: '', year: '' }); renderCerts(); });

  document.getElementById('cv-pdf-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast('Yalnızca PDF dosyası yükleyebilirsiniz.', 'error');
      return;
    }
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('PDF okunamadı.'));
        reader.readAsDataURL(file);
      });
      const res = await api('/api/admin/upload-cv', { method: 'POST', body: { filename: file.name, dataUrl } });
      document.getElementById('cv-pdf-url').value = res.url;
      mode = 'upload';
      el.querySelectorAll('[data-cv-mode]').forEach((b) => b.classList.toggle('active', b.dataset.cvMode === 'upload'));
      toast('PDF CV yüklendi. Kaydetmeyi unutmayın.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('cv-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      cv: {
        enabled: document.getElementById('cv-enabled').checked,
        buttonLabel: document.getElementById('cv-lbl-tr').value.trim(),
        buttonLabelEn: document.getElementById('cv-lbl-en').value.trim(),
        mode,
        uploadedUrl: document.getElementById('cv-pdf-url').value.trim(),
        summary: document.getElementById('cv-sum-tr').value.trim(),
        summaryEn: document.getElementById('cv-sum-en').value.trim(),
        education: eduList,
        languages: langList,
        certifications: certList
      }
    };
    try {
      const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
      state.data.settings = updated;
      toast('CV ayarları kaydedildi.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
