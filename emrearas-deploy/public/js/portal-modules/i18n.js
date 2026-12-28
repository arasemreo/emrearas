export function renderI18nAdmin(el, ctx) {
  const { state, api, toast, escapeHtml } = ctx;
  const s = state.data.settings;
  const i18n = s.i18n || { enabled: true, defaultLang: 'tr' };
  const en = s.en || {};

  el.innerHTML = `
    <form id="i18n-form">
      <div class="settings-grid">
        <div class="panel-card settings-span-2">
          <div class="panel-card-header"><h3>Dil Değiştirici (TR / EN) Ayarları</h3></div>
          <div class="form-row">
            <label class="checkbox-row">
              <input type="checkbox" id="i18n-enabled" ${i18n.enabled !== false ? 'checked' : ''}>
              Sitede TR / EN dil seçicisini göster
            </label>
            <div class="field" style="margin-bottom:0;">
              <label for="i18n-default">Varsayılan Site Dili</label>
              <select id="i18n-default">
                <option value="tr" ${i18n.defaultLang !== 'en' ? 'selected' : ''}>Türkçe (TR)</option>
                <option value="en" ${i18n.defaultLang === 'en' ? 'selected' : ''}>English (EN)</option>
              </select>
            </div>
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header"><h3>İngilizce Marka &amp; Hero Çevirileri</h3></div>
          <div class="form-row">
            <div class="field"><label>Role / Title (EN)</label><input id="en-role" value="${escapeHtml(en.role || '')}"></div>
            <div class="field"><label>Availability Label (EN)</label><input id="en-avail" value="${escapeHtml(en.availabilityLabel || '')}"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Header CTA Button (EN)</label><input id="en-hdr-cta" value="${escapeHtml(en.headerCtaLabel || '')}"></div>
            <div class="field"><label>Hero Badge (EN)</label><input id="en-hero-badge" value="${escapeHtml(en.hero?.badge || '')}"></div>
          </div>
          <div class="field"><label>Hero Headline (EN)</label><textarea id="en-hero-head" style="min-height:70px;">${escapeHtml(en.hero?.headline || '')}</textarea></div>
          <div class="field"><label>Hero Subtitle (EN)</label><textarea id="en-hero-sub" style="min-height:78px;">${escapeHtml(en.hero?.subtitle || '')}</textarea></div>
          <div class="form-row">
            <div class="field"><label>Primary CTA (EN)</label><input id="en-hero-p" value="${escapeHtml(en.hero?.primaryCta || '')}"></div>
            <div class="field"><label>Secondary CTA (EN)</label><input id="en-hero-s" value="${escapeHtml(en.hero?.secondaryCta || '')}"></div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-card-header"><h3>About (EN)</h3></div>
          <div class="field"><label>Heading (EN)</label><input id="en-ab-head" value="${escapeHtml(en.about?.heading || '')}"></div>
          <div class="form-row">
            <div class="field"><label>Bio Title (EN)</label><input id="en-ab-biot" value="${escapeHtml(en.about?.bioTitle || '')}"></div>
            <div class="field"><label>Experience Title (EN)</label><input id="en-ab-expt" value="${escapeHtml(en.about?.experienceTitle || '')}"></div>
          </div>
          <div class="field"><label>Bio (EN)</label><textarea id="en-ab-bio" style="min-height:110px;">${escapeHtml(en.about?.bio || '')}</textarea></div>
        </div>

        <div class="panel-card">
          <div class="panel-card-header"><h3>Contact, Footer &amp; SEO (EN)</h3></div>
          <div class="field"><label>Contact Card Title (EN)</label><input id="en-ct-title" value="${escapeHtml(en.contact?.cardTitle || '')}"></div>
          <div class="field"><label>Contact Subtitle (EN)</label><textarea id="en-ct-sub" style="min-height:66px;">${escapeHtml(en.contact?.cardSubtitle || '')}</textarea></div>
          <div class="form-row">
            <div class="field"><label>Submit Button (EN)</label><input id="en-ct-btn" value="${escapeHtml(en.contact?.submitLabel || '')}"></div>
            <div class="field"><label>Footer Text (EN)</label><input id="en-ft-text" value="${escapeHtml(en.footerText || '')}"></div>
          </div>
          <div class="field"><label>Success Message (EN)</label><input id="en-ct-ok" value="${escapeHtml(en.contact?.successMessage || '')}"></div>
          <div class="field"><label>SEO Title (EN)</label><input id="en-seo-title" value="${escapeHtml(en.seo?.title || '')}"></div>
          <div class="field"><label>SEO Description (EN)</label><input id="en-seo-desc" value="${escapeHtml(en.seo?.description || '')}"></div>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="color:var(--text-secondary);font-size:0.88rem;">Proje, hizmet, bölüm ve blog yazılarının İngilizce alanlarını kendi düzenleme pencerelerinden girebilirsiniz.</span>
        <button type="submit" class="btn btn-primary">Çevirileri Kaydet</button>
      </div>
    </form>
  `;

  document.getElementById('i18n-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      i18n: {
        enabled: document.getElementById('i18n-enabled').checked,
        defaultLang: document.getElementById('i18n-default').value
      },
      en: {
        role: document.getElementById('en-role').value.trim(),
        availabilityLabel: document.getElementById('en-avail').value.trim(),
        headerCtaLabel: document.getElementById('en-hdr-cta').value.trim(),
        hero: {
          badge: document.getElementById('en-hero-badge').value.trim(),
          headline: document.getElementById('en-hero-head').value.trim(),
          subtitle: document.getElementById('en-hero-sub').value.trim(),
          primaryCta: document.getElementById('en-hero-p').value.trim(),
          secondaryCta: document.getElementById('en-hero-s').value.trim()
        },
        about: {
          heading: document.getElementById('en-ab-head').value.trim(),
          bioTitle: document.getElementById('en-ab-biot').value.trim(),
          experienceTitle: document.getElementById('en-ab-expt').value.trim(),
          bio: document.getElementById('en-ab-bio').value.trim()
        },
        contact: {
          cardTitle: document.getElementById('en-ct-title').value.trim(),
          cardSubtitle: document.getElementById('en-ct-sub').value.trim(),
          submitLabel: document.getElementById('en-ct-btn').value.trim(),
          successMessage: document.getElementById('en-ct-ok').value.trim()
        },
        footerText: document.getElementById('en-ft-text').value.trim(),
        seo: {
          title: document.getElementById('en-seo-title').value.trim(),
          description: document.getElementById('en-seo-desc').value.trim()
        }
      }
    };
    try {
      const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
      state.data.settings = updated;
      toast('Dil ve çeviri ayarları kaydedildi.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
