export function renderNewsletterAdmin(el, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, formatDate, updateUnreadBadge } = ctx;
  const s = state.data.settings || {};
  const nl = s.newsletter || {};
  const subs = state.data.subscribers || [];
  const weekAgo = Date.now() - 7 * 86400000;
  const last7 = subs.filter((x) => new Date(x.createdAt || 0).getTime() >= weekAgo).length;

  el.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Toplam Abone</div>
        <div class="kpi-value">${subs.length}</div>
        <div class="kpi-sub">Gerçek e-bülten kaydı</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Son 7 Gün</div>
        <div class="kpi-value" style="color:${last7 > 0 ? 'var(--accent)' : 'inherit'};">${last7}</div>
        <div class="kpi-sub">Yeni kayıt</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Bülten Durumu</div>
        <div class="kpi-value" style="font-size:1.15rem;padding-top:6px;">${nl.enabled !== false ? 'Açık' : 'Kapalı'}</div>
        <div class="kpi-sub">Altbilgi üstü kayıt bandı</div>
      </div>
    </div>

    <div class="panel-card" style="margin-bottom:20px;">
      <div class="panel-card-header">
        <h3>Abone Listesi</h3>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input class="input" id="nl-search" placeholder="E-posta veya ad ara…" style="width:220px;">
          <a href="/api/admin/subscribers/export" class="btn btn-secondary btn-sm">CSV İndir</a>
        </div>
      </div>
      <div id="nl-list" class="item-list"></div>
    </div>

    <form id="nl-settings-form" class="panel-card">
      <div class="panel-card-header">
        <h3>E-Bülten Ayarları</h3>
      </div>
      <label class="checkbox-row" style="margin-bottom:14px;">
        <input type="checkbox" id="nl-enabled" ${nl.enabled !== false ? 'checked' : ''}>
        Sitede e-bülten abonelik bandını göster
      </label>
      <div class="form-row">
        <div class="field">
          <label for="nl-eyebrow">Üst Etiket (TR)</label>
          <input id="nl-eyebrow" value="${escapeHtml(nl.eyebrow || 'Güncellemeler')}">
        </div>
        <div class="field">
          <label for="nl-eyebrow-en">Üst Etiket (EN)</label>
          <input id="nl-eyebrow-en" value="${escapeHtml(nl.eyebrowEn || 'Newsletter')}">
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="nl-title">Başlık (TR)</label>
          <input id="nl-title" value="${escapeHtml(nl.title || 'Yeni Projelerden Haberdar Ol')}">
        </div>
        <div class="field">
          <label for="nl-title-en">Başlık (EN)</label>
          <input id="nl-title-en" value="${escapeHtml(nl.titleEn || 'Stay Updated on New Projects')}">
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="nl-desc">Açıklama (TR)</label>
          <textarea id="nl-desc" style="min-height:68px;">${escapeHtml(nl.description || '')}</textarea>
        </div>
        <div class="field">
          <label for="nl-desc-en">Açıklama (EN)</label>
          <textarea id="nl-desc-en" style="min-height:68px;">${escapeHtml(nl.descriptionEn || '')}</textarea>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="nl-btn">Buton Yazısı (TR)</label>
          <input id="nl-btn" value="${escapeHtml(nl.buttonLabel || 'Abone Ol')}">
        </div>
        <div class="field">
          <label for="nl-btn-en">Buton Yazısı (EN)</label>
          <input id="nl-btn-en" value="${escapeHtml(nl.buttonLabelEn || 'Subscribe')}">
        </div>
      </div>
      <button type="submit" class="btn btn-primary">Bülten Ayarlarını Kaydet</button>
    </form>
  `;

  function drawList(query = '') {
    const q = query.trim().toLowerCase();
    const listEl = document.getElementById('nl-list');
    const filtered = (state.data.subscribers || []).filter((item) =>
      !q || `${item.email} ${item.name || ''} ${item.source || ''}`.toLowerCase().includes(q)
    );
    listEl.innerHTML = filtered.length
      ? filtered.map((item) => `
          <div class="list-row">
            <div class="list-row-main">
              <div class="list-row-title">${escapeHtml(item.email)}</div>
              <div class="list-row-sub">
                ${item.name ? `${escapeHtml(item.name)} · ` : ''}Kaynak: ${escapeHtml(item.source || 'Doğrudan')} · ${escapeHtml(formatDate(item.createdAt))}
              </div>
            </div>
            <div class="list-row-actions">
              <button type="button" class="icon-btn danger" data-del-sub="${escapeHtml(item.id)}" title="Sil">✕</button>
            </div>
          </div>
        `).join('')
      : '<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:0.88rem;">Henüz abone kaydı bulunmuyor.</div>';

    listEl.querySelectorAll('[data-del-sub]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sub = (state.data.subscribers || []).find((x) => x.id === btn.dataset.delSub);
        if (!sub) return;
        const ok = await askConfirm('Aboneyi Sil', `${sub.email} adresini listeden kaldırmak istiyor musunuz?`, 'Sil');
        if (!ok) return;
        try {
          await api(`/api/admin/subscribers/${encodeURIComponent(sub.id)}`, { method: 'DELETE' });
          state.data.subscribers = state.data.subscribers.filter((x) => x.id !== sub.id);
          updateUnreadBadge();
          toast('Abone silindi.');
          renderNewsletterAdmin(el, ctx);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  drawList('');
  document.getElementById('nl-search').addEventListener('input', (e) => drawList(e.target.value));

  document.getElementById('nl-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      newsletter: {
        enabled: document.getElementById('nl-enabled').checked,
        eyebrow: document.getElementById('nl-eyebrow').value.trim(),
        eyebrowEn: document.getElementById('nl-eyebrow-en').value.trim(),
        title: document.getElementById('nl-title').value.trim(),
        titleEn: document.getElementById('nl-title-en').value.trim(),
        description: document.getElementById('nl-desc').value.trim(),
        descriptionEn: document.getElementById('nl-desc-en').value.trim(),
        buttonLabel: document.getElementById('nl-btn').value.trim(),
        buttonLabelEn: document.getElementById('nl-btn-en').value.trim()
      }
    };
    try {
      state.data.settings = await api('/api/admin/settings', { method: 'PUT', body: payload });
      toast('E-bülten ayarları kaydedildi.');
      renderNewsletterAdmin(el, ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
