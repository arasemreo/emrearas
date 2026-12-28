const STATUS_LABELS = {
  pending: 'Bekliyor',
  confirmed: 'Onaylandı',
  completed: 'Tamamlandı',
  cancelled: 'İptal'
};

const DAY_NAMES = [
  [1, 'Pzt'], [2, 'Sal'], [3, 'Çar'], [4, 'Per'], [5, 'Cum'], [6, 'Cmt'], [0, 'Paz']
];

export function renderBookingsAdmin(el, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, updateUnreadBadge } = ctx;
  const sub = state.bookingsSubtab || 'list';
  const filter = state.bookingsFilter || 'all';
  const bookings = state.data.bookings || [];
  const filtered = bookings.filter((b) => filter === 'all' || b.status === filter);
  const cfg = state.data.settings.booking || {};

  el.innerHTML = `
    <div class="subtabs">
      <button type="button" class="subtab ${sub === 'list' ? 'active' : ''}" data-bk-tab="list">Gelen Talepler (${bookings.length})</button>
      <button type="button" class="subtab ${sub === 'config' ? 'active' : ''}" data-bk-tab="config">Takvim &amp; Saat Ayarları</button>
    </div>
    <div id="bk-body"></div>
  `;

  el.querySelectorAll('[data-bk-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.bookingsSubtab = btn.dataset.bkTab;
      renderBookingsAdmin(el, ctx);
    });
  });

  const body = document.getElementById('bk-body');
  if (sub === 'list') {
    body.innerHTML = `
      <div class="section-toolbar">
        <div class="toolbar-filters">
          ${['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((st) => `
            <button type="button" class="btn btn-sm ${filter === st ? 'btn-primary' : 'btn-secondary'}" data-bk-filter="${st}">
              ${st === 'all' ? 'Tümü' : STATUS_LABELS[st]}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="item-list">
        ${filtered.length ? filtered.map((b) => `
          <div class="panel-card" style="padding:18px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
              <div>
                <strong style="font-size:1.02rem;">${escapeHtml(b.name)}</strong>
                <span class="status-badge ${b.status === 'confirmed' || b.status === 'completed' ? 'active' : (b.status === 'pending' ? 'read' : 'draft')}" style="margin-left:8px;">
                  ${STATUS_LABELS[b.status] || b.status}
                </span>
                <div style="font-size:0.84rem;color:var(--text-secondary);margin-top:3px;">
                  <a href="mailto:${escapeHtml(b.email)}" style="color:var(--accent);">${escapeHtml(b.email)}</a>
                  · <strong>${escapeHtml(b.date)} ${escapeHtml(b.time)}</strong> · ${escapeHtml(b.meetingType)}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${b.status !== 'confirmed' ? `<button type="button" class="btn btn-primary btn-sm" data-bk-act="${escapeHtml(b.id)}:confirmed">Onayla</button>` : ''}
                ${b.status !== 'completed' ? `<button type="button" class="btn btn-secondary btn-sm" data-bk-act="${escapeHtml(b.id)}:completed">Tamamlandı</button>` : ''}
                ${b.status !== 'cancelled' ? `<button type="button" class="btn btn-secondary btn-sm" data-bk-act="${escapeHtml(b.id)}:cancelled">İptal Et</button>` : ''}
                <button type="button" class="icon-btn danger" data-bk-del="${escapeHtml(b.id)}" title="Sil">✕</button>
              </div>
            </div>
            ${b.notes ? `<p style="font-size:0.89rem;color:var(--text-secondary);margin-bottom:10px;">${escapeHtml(b.notes)}</p>` : ''}
            <div style="display:flex;gap:8px;align-items:center;">
              <input class="input" data-bk-note="${escapeHtml(b.id)}" value="${escapeHtml(b.adminNote || '')}" placeholder="İç not (Meet linki, özet vb.)">
              <button type="button" class="btn btn-secondary btn-sm" data-bk-savenote="${escapeHtml(b.id)}">Notu Kaydet</button>
            </div>
          </div>
        `).join('') : '<div class="panel-card" style="text-align:center;color:var(--text-muted);">Bu filtrede randevu talebi yok.</div>'}
      </div>
    `;

    body.querySelectorAll('[data-bk-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { state.bookingsFilter = btn.dataset.bkFilter; renderBookingsAdmin(el, ctx); });
    });
    body.querySelectorAll('[data-bk-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const [id, status] = btn.dataset.bkAct.split(':');
        try {
          const updated = await api(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'PUT', body: { status } });
          const target = state.data.bookings.find((x) => x.id === id);
          if (target) Object.assign(target, updated);
          updateUnreadBadge();
          toast(`Randevu durumu: ${STATUS_LABELS[status]}`);
          renderBookingsAdmin(el, ctx);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    body.querySelectorAll('[data-bk-savenote]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.bkSavenote;
        const note = body.querySelector(`[data-bk-note="${id}"]`)?.value || '';
        try {
          const updated = await api(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'PUT', body: { adminNote: note } });
          const target = state.data.bookings.find((x) => x.id === id);
          if (target) Object.assign(target, updated);
          toast('Not kaydedildi.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
    body.querySelectorAll('[data-bk-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await askConfirm('Randevuyu Sil', 'Bu randevu talebini silmek istiyor musunuz?', 'Sil');
        if (!ok) return;
        try {
          await api(`/api/admin/bookings/${encodeURIComponent(btn.dataset.bkDel)}`, { method: 'DELETE' });
          state.data.bookings = state.data.bookings.filter((x) => x.id !== btn.dataset.bkDel);
          updateUnreadBadge();
          toast('Randevu silindi.');
          renderBookingsAdmin(el, ctx);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  } else {
    const wd = new Set(cfg.workingDays || [1, 2, 3, 4, 5]);
    body.innerHTML = `
      <form id="bk-config-form" class="panel-card">
        <div class="panel-card-header"><h3>Müsaitlik &amp; Takvim Ayarları</h3></div>
        <label class="checkbox-row" style="margin-bottom:16px;">
          <input type="checkbox" id="bk-enabled" ${cfg.enabled !== false ? 'checked' : ''}>
          Sitede online randevu alımını aktif et
        </label>
        <div class="field">
          <label>Çalışma Günleri</label>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            ${DAY_NAMES.map(([dNum, lbl]) => `
              <label class="swatch" style="cursor:pointer;">
                <input type="checkbox" data-wd="${dNum}" ${wd.has(dNum) ? 'checked' : ''}> ${lbl}
              </label>
            `).join('')}
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="bk-slots">Saat Dilimleri (her satıra bir saat, SS:DD)</label>
            <textarea id="bk-slots" style="min-height:130px;">${escapeHtml((cfg.slots || []).join('\n'))}</textarea>
          </div>
          <div class="field">
            <label for="bk-types">Görüşme Türleri (her satıra bir seçenek)</label>
            <textarea id="bk-types" style="min-height:130px;">${escapeHtml((cfg.meetingTypes || []).join('\n'))}</textarea>
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="bk-dur">Varsayılan Süre (dakika)</label>
            <input type="number" id="bk-dur" min="10" max="240" value="${Number(cfg.durationMinutes) || 30}">
          </div>
          <div class="field">
            <label for="bk-tz">Saat Dilimi</label>
            <input id="bk-tz" value="${escapeHtml(cfg.timezone || 'Europe/Istanbul')}">
          </div>
        </div>
        <div class="field">
          <label for="bk-note">Bilgilendirme Notu</label>
          <input id="bk-note" value="${escapeHtml(cfg.note || '')}">
        </div>
        <button type="submit" class="btn btn-primary">Takvim Ayarlarını Kaydet</button>
      </form>
    `;

    document.getElementById('bk-config-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const workingDays = [...body.querySelectorAll('[data-wd]:checked')].map((x) => Number(x.dataset.wd));
      const payload = {
        ...state.data.settings,
        booking: {
          enabled: document.getElementById('bk-enabled').checked,
          workingDays,
          slots: document.getElementById('bk-slots').value.split('\n').map((x) => x.trim()).filter(Boolean),
          meetingTypes: document.getElementById('bk-types').value.split('\n').map((x) => x.trim()).filter(Boolean),
          durationMinutes: Number(document.getElementById('bk-dur').value) || 30,
          timezone: document.getElementById('bk-tz').value.trim(),
          note: document.getElementById('bk-note').value.trim()
        }
      };
      try {
        const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
        state.data.settings = updated;
        toast('Takvim ayarları kaydedildi.');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
}
