const EVENT_LABELS = {
  view: 'Site Ziyareti',
  project_click: 'Proje Tıklaması',
  post_read: 'Yazı Okuma',
  contact: 'İletişim Formu',
  booking: 'Randevu Talebi',
  cv_download: 'CV İndirme / Görüntüleme'
};

export function buildDateSeries(daily = [], days = 14) {
  const byDate = new Map((Array.isArray(daily) ? daily : []).map((d) => [d.date, d]));
  const result = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const existing = byDate.get(key);
    result.push({
      date: key,
      views: Number(existing?.views) || 0,
      uniqueVisitors: Number(existing?.uniqueVisitors) || 0,
      projectClicks: Number(existing?.projectClicks) || 0,
      postReads: Number(existing?.postReads) || 0,
      contacts: Number(existing?.contacts) || 0,
      bookings: Number(existing?.bookings) || 0,
      cvDownloads: Number(existing?.cvDownloads) || 0
    });
  }
  return result;
}

export function renderAnalytics(el, ctx) {
  const { state, api, toast, askConfirm, escapeHtml, formatDate } = ctx;
  const range = state.analyticsRange || 14;
  const analytics = state.data.analytics || {
    daily: [], projectClicks: {}, postViews: {}, devices: {}, referrers: {}, recentEvents: []
  };
  const daily = buildDateSeries(analytics.daily, range);

  const totalViews = daily.reduce((sum, d) => sum + d.views, 0);
  const totalUniqueRange = daily.reduce((sum, d) => sum + d.uniqueVisitors, 0);
  const totalClicks = daily.reduce((sum, d) => sum + d.projectClicks, 0);
  const totalReads = daily.reduce((sum, d) => sum + d.postReads, 0);
  const totalLeads = daily.reduce((sum, d) => sum + d.contacts + d.bookings, 0);
  const convRate = totalViews > 0 ? ((totalLeads / totalViews) * 100).toFixed(1) : '0.0';

  const maxV = Math.max(1, ...daily.map((d) => d.views));
  const chartW = 720;
  const chartH = 190;
  const padX = 20;
  const padY = 18;
  const stepX = daily.length > 1 ? (chartW - padX * 2) / (daily.length - 1) : 0;

  const pts = daily.map((d, i) => {
    const x = padX + i * stepX;
    const y = chartH - padY - (d.views / maxV) * (chartH - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = pts.length
    ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)} ${chartH - padY} L${pts[0].x.toFixed(1)} ${chartH - padY} Z`
    : '';

  const devices = analytics.devices || { desktop: 0, mobile: 0, tablet: 0 };
  const rawDevSum = (Number(devices.desktop) || 0) + (Number(devices.mobile) || 0) + (Number(devices.tablet) || 0);
  const devTotal = Math.max(1, rawDevSum);
  const devPct = (k) => rawDevSum === 0 ? 0 : Math.round(((Number(devices[k]) || 0) / devTotal) * 100);

  const referrerEntries = Object.entries(analytics.referrers || {})
    .map(([name, count]) => ({ name, count: Number(count) || 0 }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxRef = Math.max(1, ...referrerEntries.map((r) => r.count));

  const topProjects = state.data.projects
    .map((p) => ({ title: p.title, count: Number(analytics.projectClicks?.[p.id]) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxPrj = Math.max(1, ...topProjects.map((p) => p.count));

  const topPosts = (state.data.posts || [])
    .map((p) => ({ title: p.title, count: Number(analytics.postViews?.[p.id] ?? p.views) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const maxPost = Math.max(1, ...topPosts.map((p) => p.count));

  el.innerHTML = `
    <div class="section-toolbar">
      <div class="theme-toggle-group">
        <button type="button" class="theme-option ${range === 7 ? 'active' : ''}" data-range="7">Son 7 Gün</button>
        <button type="button" class="theme-option ${range === 14 ? 'active' : ''}" data-range="14">Son 14 Gün</button>
        <button type="button" class="theme-option ${range === 30 ? 'active' : ''}" data-range="30">Son 30 Gün</button>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-secondary btn-sm" id="analytics-refresh-btn">Yenile</button>
        <button type="button" class="btn btn-danger btn-sm" id="analytics-reset-btn">İstatistikleri Sıfırla</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Dönem Ziyareti</div>
        <div class="kpi-value">${totalViews}</div>
        <div class="kpi-sub">Toplam: ${Number(state.data.stats?.views) || 0} · Tekil: ${Number(state.data.stats?.uniqueVisitors) || 0}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Proje Tıklaması</div>
        <div class="kpi-value">${totalClicks}</div>
        <div class="kpi-sub">Gerçek detay açılışı</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Blog Okuması</div>
        <div class="kpi-value">${totalReads}</div>
        <div class="kpi-sub">Günlük tekil: ${totalUniqueRange}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Dönüşüm Oranı</div>
        <div class="kpi-value" style="color:var(--accent);">%${convRate}</div>
        <div class="kpi-sub">${totalLeads} mesaj + randevu talebi</div>
      </div>
    </div>

    <div class="panel-card" style="margin-bottom:20px;">
      <div class="panel-card-header">
        <h3>Günlük Ziyaretçi Grafiği (Gerçek Veri)</h3>
        <span style="color:var(--text-muted);font-size:0.82rem;">Zirve: ${totalViews === 0 ? 0 : maxV} ziyaret/gün</span>
      </div>
      ${totalViews === 0 ? '<div style="color:var(--text-muted);font-size:0.86rem;margin-bottom:10px;">Henüz gerçek ziyaret kaydı yok. Siteniz ziyaret edildikçe bu grafik canlı olarak dolacaktır.</div>' : ''}
      <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:auto;display:block;">
        <defs>
          <linearGradient id="anaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${areaPath}" fill="url(#anaGrad)"></path>
        <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
        ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--accent)"><title>${p.date}: ${p.views} ziyaret (${p.uniqueVisitors} tekil)</title></circle>`).join('')}
      </svg>
      <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text-muted);margin-top:6px;">
        <span>${escapeHtml(daily[0]?.date || '')}</span>
        <span>${escapeHtml(daily[daily.length - 1]?.date || '')}</span>
      </div>
    </div>

    <div class="dashboard-split" style="margin-bottom:20px;">
      <div class="panel-card">
        <div class="panel-card-header"><h3>En Çok Tıklanan Projeler</h3></div>
        <div class="item-list">
          ${topProjects.map((p) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:5px;">
                <span>${escapeHtml(p.title)}</span>
                <strong>${p.count}</strong>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${p.count === 0 ? 0 : Math.round((p.count / maxPrj) * 100)}%;"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card-header"><h3>En Çok Okunan Yazılar</h3></div>
        <div class="item-list">
          ${topPosts.length ? topPosts.map((p) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:5px;">
                <span>${escapeHtml(p.title)}</span>
                <strong>${p.count}</strong>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${p.count === 0 ? 0 : Math.round((p.count / maxPost) * 100)}%;"></div></div>
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:0.86rem;">Henüz blog yazısı yok.</div>'}
        </div>
      </div>
    </div>

    <div class="dashboard-split" style="margin-bottom:20px;">
      <div class="panel-card">
        <div class="panel-card-header"><h3>Cihaz Dağılımı</h3></div>
        <div class="item-list">
          ${[['desktop', 'Masaüstü'], ['mobile', 'Mobil'], ['tablet', 'Tablet']].map(([k, lbl]) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:5px;">
                <span>${lbl}</span>
                <strong>${Number(devices[k]) || 0} (%${devPct(k)})</strong>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${devPct(k)}%;"></div></div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card-header"><h3>Trafik Kaynakları (Referrer)</h3></div>
        <div class="item-list">
          ${referrerEntries.length ? referrerEntries.map((r) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;margin-bottom:5px;">
                <span>${escapeHtml(r.name)}</span>
                <strong>${r.count}</strong>
              </div>
              <div class="bar-track"><div class="bar-fill" style="width:${Math.round((r.count / maxRef) * 100)}%;"></div></div>
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:0.86rem;">Henüz trafik kaynağı kaydı yok.</div>'}
        </div>
      </div>
    </div>

    <div class="panel-card">
      <div class="panel-card-header"><h3>Son Gerçek Aktiviteler</h3></div>
      <div class="item-list" style="max-height:260px;overflow-y:auto;">
        ${(analytics.recentEvents || []).slice(0, 15).map((ev) => `
          <div class="list-row" style="padding:10px 12px;">
            <div class="list-row-main">
              <div class="list-row-title" style="font-size:0.85rem;">${escapeHtml(EVENT_LABELS[ev.type] || ev.type)}</div>
              <div class="list-row-sub">${escapeHtml(ev.label)} · ${escapeHtml(ev.device || 'desktop')}</div>
            </div>
            <span style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(formatDate(ev.at))}</span>
          </div>
        `).join('') || '<div style="color:var(--text-muted);font-size:0.86rem;">Henüz aktivite kaydı yok.</div>'}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-range]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.analyticsRange = Number(btn.dataset.range);
      renderAnalytics(el, ctx);
    });
  });

  document.getElementById('analytics-refresh-btn').addEventListener('click', async () => {
    try {
      const res = await api('/api/admin/analytics');
      state.data.analytics = res.analytics;
      state.data.stats = res.stats;
      toast('Analitik verileri yenilendi.');
      renderAnalytics(el, ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('analytics-reset-btn').addEventListener('click', async () => {
    const ok = await askConfirm('İstatistikleri Sıfırla', 'Tüm ziyaretçi grafikleri, tekil sayaçlar ve tıklama sayıları sıfırlanacak. Emin misiniz?', 'Sıfırla');
    if (!ok) return;
    try {
      const res = await api('/api/admin/analytics/reset', { method: 'POST' });
      state.data.analytics = res.analytics;
      state.data.stats = res.stats;
      if (Array.isArray(state.data.posts)) {
        for (const p of state.data.posts) p.views = 0;
      }
      toast('İstatistikler sıfırlandı.');
      renderAnalytics(el, ctx);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
