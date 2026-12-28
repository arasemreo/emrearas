const TAB_TITLES = {
  watch: 'Canlı İzleme',
  inbox: 'Gelenler',
  control: 'Anlık Müdahale',
  live: 'Canlı Site & Araçlar'
};

const EVENT_LABELS = {
  view: 'Site ziyareti',
  project_click: 'Proje görüntülendi',
  post_read: 'Blog yazısı okundu',
  contact: 'Yeni mesaj geldi',
  booking: 'Yeni randevu talebi',
  cv_download: 'CV görüntülendi'
};

const STATUS_LABELS = {
  new: 'Yeni',
  read: 'Okundu',
  replied: 'Yanıtlandı',
  archived: 'Arşiv',
  pending: 'Bekliyor',
  confirmed: 'Onaylandı',
  completed: 'Tamamlandı',
  cancelled: 'İptal',
  live: 'Yayında',
  in_progress: 'Geliştiriliyor',
  planned: 'Planlanıyor',
  published: 'Yayında',
  draft: 'Taslak'
};

let appState = {
  data: null,
  tab: 'watch',
  inboxMode: 'messages',
  lastSync: null
};
let pollTimer = null;

function esc(v) {
  return String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(msg, isErr = false) {
  const el = document.getElementById('app-toast');
  el.textContent = msg;
  el.className = `ios-toast${isErr ? ' error' : ''}`;
  el.hidden = false;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.hidden = true; }, 2800);
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff} sn önce`;
  if (diff < 3600) return `${Math.floor(diff / 60)} dk önce`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} sa önce`;
  return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.headers || {})
    },
    ...opts,
    body: opts.body && typeof opts.body !== 'string' ? JSON.stringify(opts.body) : opts.body
  });
  if (res.status === 401 && !url.startsWith('/api/auth/login')) {
    showLogin();
    throw new Error('Oturum sona erdi.');
  }
  const text = await res.text();
  let json = {};
  try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
  if (!res.ok) throw new Error(json.error || 'İşlem başarısız.');
  return json;
}

function openSheet(title, html) {
  document.getElementById('app-sheet-title').textContent = title;
  document.getElementById('app-sheet-body').innerHTML = html;
  document.getElementById('app-sheet-backdrop').hidden = false;
}

function closeSheet() {
  document.getElementById('app-sheet-backdrop').hidden = true;
}

function updateBadges() {
  const d = appState.data;
  if (!d) return;
  const unread = (d.messages || []).filter((m) => m.status === 'new').length;
  const pending = (d.bookings || []).filter((b) => b.status === 'pending').length;
  const total = unread + pending;
  const badge = document.getElementById('app-inbox-badge');
  badge.textContent = String(total);
  badge.hidden = total === 0;
}

function applyTheme() {
  const mode = appState.data?.settings?.theme?.mode === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = mode;
}

function showLogin() {
  stopPolling();
  document.getElementById('app-shell').hidden = true;
  document.getElementById('app-login').hidden = false;
}

function showShell() {
  document.getElementById('app-login').hidden = true;
  document.getElementById('app-shell').hidden = false;
  maybeShowInstallBanner();
  applyTheme();
  updateBadges();
  renderTab();
  startPolling();
}

function maybeShowInstallBanner() {
  const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  let dismissed = false;
  try { dismissed = localStorage.getItem('ios_install_dismissed') === '1'; } catch { /* ignore */ }
  document.getElementById('ios-install-banner').hidden = isStandalone || dismissed;
}

function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => {
    if (!document.hidden && appState.tab === 'watch') {
      refreshData(true);
    }
  }, 20000);
}

function stopPolling() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
}

async function refreshData(silent = false) {
  try {
    appState.data = await api('/api/admin/bootstrap');
    appState.lastSync = new Date();
    const syncLbl = document.getElementById('app-sync-label');
    if (syncLbl) {
      syncLbl.textContent = appState.lastSync.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }
    applyTheme();
    updateBadges();
    renderTab();
    if (!silent) showToast('Veriler güncellendi');
  } catch (err) {
    if (!silent) showToast(err.message, true);
  }
}

async function saveSettingsPatch(patchFn, successMsg = 'Kaydedildi') {
  const next = JSON.parse(JSON.stringify(appState.data.settings));
  patchFn(next);
  try {
    appState.data.settings = await api('/api/admin/settings', { method: 'PUT', body: next });
    applyTheme();
    showToast(successMsg);
    renderTab();
  } catch (err) {
    showToast(err.message, true);
  }
}

function switchTab(tab) {
  appState.tab = tab;
  document.querySelectorAll('.ios-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('app-header-title').textContent = TAB_TITLES[tab] || 'Emre Portal';
  renderTab();
}

function renderTab() {
  const el = document.getElementById('app-content');
  if (!appState.data) {
    el.innerHTML = '<div class="ios-empty">Yükleniyor…</div>';
    return;
  }
  if (appState.tab === 'watch') renderWatchTab(el);
  else if (appState.tab === 'inbox') renderInboxTab(el);
  else if (appState.tab === 'control') renderControlTab(el);
  else renderLiveTab(el);
}

/* ==================== TAB 1: WATCH ==================== */
function renderWatchTab(el) {
  const d = appState.data;
  const s = d.settings || {};
  const unread = (d.messages || []).filter((m) => m.status === 'new').length;
  const pending = (d.bookings || []).filter((b) => b.status === 'pending').length;
  const events = (d.analytics?.recentEvents || []).slice(0, 8);
  const storageLabel = d.storage === 'upstash' ? 'Upstash Bulut Aktif' : 'Yerel Depolama';

  el.innerHTML = `
    <div class="ios-kpi-grid">
      <div class="ios-kpi-card">
        <div class="ios-kpi-label">Toplam Ziyaret</div>
        <div class="ios-kpi-val">${Number(d.stats?.views) || 0}</div>
        <div class="ios-kpi-sub">Tekil: ${Number(d.stats?.uniqueVisitors) || 0}</div>
      </div>
      <div class="ios-kpi-card">
        <div class="ios-kpi-label">Bekleyen Talep</div>
        <div class="ios-kpi-val" style="color:${unread + pending > 0 ? '#818cf8' : 'inherit'};">${unread + pending}</div>
        <div class="ios-kpi-sub">${unread} mesaj · ${pending} randevu</div>
      </div>
      <div class="ios-kpi-card">
        <div class="ios-kpi-label">Projeler</div>
        <div class="ios-kpi-val">${(d.projects || []).length}</div>
        <div class="ios-kpi-sub">${(d.projects || []).filter((p) => p.status === 'published').length} yayında</div>
      </div>
      <div class="ios-kpi-card">
        <div class="ios-kpi-label">Bildirim &amp; Bulut</div>
        <div class="ios-kpi-val" style="font-size:1rem;padding-top:6px;">${d.notifyConfigured ? 'Telegram OK' : 'Kurulmadı'}</div>
        <div class="ios-kpi-sub">${esc(storageLabel)}</div>
      </div>
    </div>

    <div class="ios-section-title">Tek Dokunuşla Anında Müdahale</div>
    <div class="ios-card">
      <div class="ios-row">
        <div class="ios-row-main">
          <div class="ios-row-title">Yeni Projelere Açık</div>
          <div class="ios-row-sub">Sitedeki yeşil durum rozeti</div>
        </div>
        <label class="ios-switch">
          <input type="checkbox" id="sw-avail" ${s.availability?.available !== false ? 'checked' : ''}>
          <span class="ios-slider"></span>
        </label>
      </div>
      <div class="ios-row">
        <div class="ios-row-main">
          <div class="ios-row-title">Üst Duyuru Bandı</div>
          <div class="ios-row-sub">${esc(s.announcement?.text || 'Metin eklemek için Müdahale sekmesini aç')}</div>
        </div>
        <label class="ios-switch">
          <input type="checkbox" id="sw-ann" ${s.announcement?.enabled ? 'checked' : ''}>
          <span class="ios-slider"></span>
        </label>
      </div>
      <div class="ios-row">
        <div class="ios-row-main">
          <div class="ios-row-title">Site Bakım Modu</div>
          <div class="ios-row-sub">Ziyaretçilere geçici bakım ekranı gösterir</div>
        </div>
        <label class="ios-switch">
          <input type="checkbox" id="sw-maint" ${s.maintenance?.enabled ? 'checked' : ''}>
          <span class="ios-slider danger"></span>
        </label>
      </div>
      <div class="ios-row">
        <div class="ios-row-main">
          <div class="ios-row-title">Koyu Site Teması</div>
          <div class="ios-row-sub">Varsayılan koyu / aydınlık görünüm</div>
        </div>
        <label class="ios-switch">
          <input type="checkbox" id="sw-dark" ${s.theme?.mode !== 'light' ? 'checked' : ''}>
          <span class="ios-slider"></span>
        </label>
      </div>
    </div>

    <div class="ios-section-title">Canlı Olay Akışı</div>
    <div class="ios-card">
      ${events.length
        ? events.map((ev) => `
            <div class="ios-row">
              <div class="ios-row-main">
                <div class="ios-row-title">${esc(EVENT_LABELS[ev.type] || ev.type)}</div>
                <div class="ios-row-sub">${esc(ev.label || '')} · ${esc(ev.device || 'web')}</div>
              </div>
              <span style="font-size:0.72rem;color:#9ca3af;white-space:nowrap;">${esc(timeAgo(ev.at))}</span>
            </div>
          `).join('')
        : '<div class="ios-empty">Henüz canlı olay kaydı yok.</div>'}
    </div>
  `;

  document.getElementById('sw-avail').addEventListener('change', (e) => {
    saveSettingsPatch((st) => {
      st.availability.available = e.target.checked;
      st.availability.label = e.target.checked ? 'Yeni projelere açığım' : 'Şu an yeni projelere kapalıyım';
    }, e.target.checked ? 'Projeler için açıldı' : 'Yoğun olarak işaretlendi');
  });
  document.getElementById('sw-ann').addEventListener('change', (e) => {
    saveSettingsPatch((st) => { st.announcement.enabled = e.target.checked; }, e.target.checked ? 'Duyuru açıldı' : 'Duyuru kapatıldı');
  });
  document.getElementById('sw-maint').addEventListener('change', (e) => {
    saveSettingsPatch((st) => { st.maintenance.enabled = e.target.checked; }, e.target.checked ? 'Bakım modu AKTİF' : 'Site tekrar yayında');
  });
  document.getElementById('sw-dark').addEventListener('change', (e) => {
    saveSettingsPatch((st) => { st.theme.mode = e.target.checked ? 'dark' : 'light'; }, 'Tema güncellendi');
  });
}

/* ==================== TAB 2: INBOX ==================== */
function renderInboxTab(el) {
  const d = appState.data;
  const msgs = d.messages || [];
  const bks = d.bookings || [];
  const unread = msgs.filter((m) => m.status === 'new').length;
  const pending = bks.filter((b) => b.status === 'pending').length;

  el.innerHTML = `
    <div class="ios-segmented">
      <button type="button" class="ios-seg-btn ${appState.inboxMode === 'messages' ? 'active' : ''}" data-imode="messages">
        Mesajlar ${unread ? `(${unread})` : ''}
      </button>
      <button type="button" class="ios-seg-btn ${appState.inboxMode === 'bookings' ? 'active' : ''}" data-imode="bookings">
        Randevular ${pending ? `(${pending})` : ''}
      </button>
    </div>
    <div class="ios-card">
      ${appState.inboxMode === 'messages'
        ? (msgs.length ? msgs.map((m) => `
            <button type="button" class="ios-row ios-row-tap" data-open-msg="${esc(m.id)}">
              <div class="ios-row-main">
                <div class="ios-row-title">${esc(m.name)}</div>
                <div class="ios-row-sub">${esc(m.projectType || 'Genel')} · ${esc(m.message.slice(0, 50))}</div>
              </div>
              <span class="ios-pill ${esc(m.status)}">${esc(STATUS_LABELS[m.status] || m.status)}</span>
            </button>
          `).join('') : '<div class="ios-empty">Henüz gelen mesaj yok.</div>')
        : (bks.length ? bks.map((b) => `
            <button type="button" class="ios-row ios-row-tap" data-open-bk="${esc(b.id)}">
              <div class="ios-row-main">
                <div class="ios-row-title">${esc(b.name)}</div>
                <div class="ios-row-sub">${esc(b.date)} · ${esc(b.time)} — ${esc(b.meetingType || 'Görüşme')}</div>
              </div>
              <span class="ios-pill ${esc(b.status)}">${esc(STATUS_LABELS[b.status] || b.status)}</span>
            </button>
          `).join('') : '<div class="ios-empty">Henüz randevu talebi yok.</div>')}
    </div>
  `;

  el.querySelectorAll('[data-imode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.inboxMode = btn.dataset.imode;
      renderInboxTab(el);
    });
  });

  el.querySelectorAll('[data-open-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = msgs.find((x) => x.id === btn.dataset.openMsg);
      if (m) openMessageSheet(m);
    });
  });

  el.querySelectorAll('[data-open-bk]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const b = bks.find((x) => x.id === btn.dataset.openBk);
      if (b) openBookingSheet(b);
    });
  });
}

function openMessageSheet(m) {
  openSheet(m.name, `
    <p style="font-size:0.82rem;color:#9ca3af;margin:0 0 12px;">
      ${esc(m.email)} · ${esc(m.projectType || 'Genel')} · ${esc(m.budget || 'Belirtilmedi')}
    </p>
    <div style="padding:14px;border-radius:14px;background:rgba(255,255,255,0.05);font-size:0.93rem;line-height:1.5;white-space:pre-wrap;margin-bottom:14px;">${esc(m.message)}</div>
    <a class="ios-btn ios-btn-primary" href="mailto:${esc(m.email)}?subject=${encodeURIComponent('Emre Aras — Talebiniz Hakkında')}">E-posta ile Yanıtla</a>
    <div class="ios-btn-row">
      <button type="button" class="ios-btn ios-btn-success" id="sh-msg-read">Okundu</button>
      <button type="button" class="ios-btn ios-btn-secondary" id="sh-msg-replied">Yanıtlandı</button>
    </div>
    <div class="ios-btn-row">
      <button type="button" class="ios-btn ios-btn-secondary" id="sh-msg-arch">Arşivle</button>
      <button type="button" class="ios-btn ios-btn-danger" id="sh-msg-del">Sil</button>
    </div>
  `);

  const setStatus = async (status) => {
    const upd = await api(`/api/admin/messages/${encodeURIComponent(m.id)}`, { method: 'PUT', body: { status } });
    Object.assign(m, upd);
    updateBadges();
    closeSheet();
    showToast(`Durum: ${STATUS_LABELS[status]}`);
    renderTab();
  };
  document.getElementById('sh-msg-read').addEventListener('click', () => setStatus('read'));
  document.getElementById('sh-msg-replied').addEventListener('click', () => setStatus('replied'));
  document.getElementById('sh-msg-arch').addEventListener('click', () => setStatus('archived'));
  document.getElementById('sh-msg-del').addEventListener('click', async () => {
    await api(`/api/admin/messages/${encodeURIComponent(m.id)}`, { method: 'DELETE' });
    appState.data.messages = appState.data.messages.filter((x) => x.id !== m.id);
    updateBadges();
    closeSheet();
    showToast('Mesaj silindi');
    renderTab();
  });
}

function openBookingSheet(b) {
  openSheet(b.name, `
    <p style="font-size:0.86rem;color:#9ca3af;margin:0 0 8px;"><strong>${esc(b.date)} · ${esc(b.time)}</strong></p>
    <p style="font-size:0.84rem;color:#9ca3af;margin:0 0 12px;">${esc(b.meetingType || 'Görüşme')} · ${esc(b.email)}</p>
    ${b.notes ? `<div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.05);font-size:0.9rem;margin-bottom:14px;">${esc(b.notes)}</div>` : ''}
    <div class="ios-btn-row">
      <button type="button" class="ios-btn ios-btn-success" id="sh-bk-ok">Onayla</button>
      <button type="button" class="ios-btn ios-btn-secondary" id="sh-bk-done">Tamamla</button>
    </div>
    <div class="ios-btn-row">
      <button type="button" class="ios-btn ios-btn-secondary" id="sh-bk-cancel">İptal Et</button>
      <button type="button" class="ios-btn ios-btn-danger" id="sh-bk-del">Sil</button>
    </div>
  `);
  const setStatus = async (status) => {
    const upd = await api(`/api/admin/bookings/${encodeURIComponent(b.id)}`, { method: 'PUT', body: { status } });
    Object.assign(b, upd);
    updateBadges();
    closeSheet();
    showToast(`Randevu: ${STATUS_LABELS[status]}`);
    renderTab();
  };
  document.getElementById('sh-bk-ok').addEventListener('click', () => setStatus('confirmed'));
  document.getElementById('sh-bk-done').addEventListener('click', () => setStatus('completed'));
  document.getElementById('sh-bk-cancel').addEventListener('click', () => setStatus('cancelled'));
  document.getElementById('sh-bk-del').addEventListener('click', async () => {
    await api(`/api/admin/bookings/${encodeURIComponent(b.id)}`, { method: 'DELETE' });
    appState.data.bookings = appState.data.bookings.filter((x) => x.id !== b.id);
    updateBadges();
    closeSheet();
    showToast('Randevu silindi');
    renderTab();
  });
}

/* ==================== TAB 3: CONTROL ==================== */
function renderControlTab(el) {
  const d = appState.data;
  const s = d.settings || {};

  el.innerHTML = `
    <div class="ios-btn-row" style="margin-top:0;margin-bottom:14px;">
      <button type="button" class="ios-btn ios-btn-primary" id="btn-quick-project">+ Hızlı Proje</button>
      <button type="button" class="ios-btn ios-btn-secondary" id="btn-quick-post">+ Hızlı Yazı</button>
    </div>

    <div class="ios-section-title">Hızlı Metin &amp; Duyuru</div>
    <div class="ios-card">
      <button type="button" class="ios-row ios-row-tap" id="btn-edit-hero">
        <div class="ios-row-main">
          <div class="ios-row-title">Ana Başlık &amp; Duyuru Bandı</div>
          <div class="ios-row-sub">${esc((s.hero?.headline || '').slice(0, 56))}</div>
        </div>
        <span style="color:#9ca3af;">›</span>
      </button>
      <button type="button" class="ios-row ios-row-tap" id="btn-edit-wa">
        <div class="ios-row-main">
          <div class="ios-row-title">WhatsApp Hızlı İletişim</div>
          <div class="ios-row-sub">${esc(s.whatsapp?.phone || 'Numara eklenmedi')}</div>
        </div>
        <span style="color:#9ca3af;">›</span>
      </button>
    </div>

    <div class="ios-section-title">Projeler (Dokun → Durum Değiştir)</div>
    <div class="ios-card">
      ${(d.projects || []).map((p) => `
        <div class="ios-row">
          <div class="ios-row-main">
            <div class="ios-row-title">${esc(p.title)}</div>
            <div class="ios-row-sub">${esc(p.category)} · ${esc(STATUS_LABELS[p.stage || 'live'])}</div>
          </div>
          <button type="button" class="ios-btn ios-btn-sm ${p.status === 'published' ? 'ios-btn-success' : 'ios-btn-secondary'}" data-prj-toggle="${esc(p.id)}">
            ${p.status === 'published' ? 'Yayında' : 'Taslak'}
          </button>
        </div>
      `).join('')}
    </div>

    <div class="ios-section-title">Sayfa Bölümlerini Aç / Kapat</div>
    <div class="ios-card">
      ${(d.sections || []).map((sec) => `
        <div class="ios-row">
          <div class="ios-row-main">
            <div class="ios-row-title">${esc(sec.title)}</div>
            <div class="ios-row-sub">#${esc(sec.anchor || sec.type)}</div>
          </div>
          <label class="ios-switch">
            <input type="checkbox" data-sec-toggle="${esc(sec.id)}" ${sec.visible !== false ? 'checked' : ''}>
            <span class="ios-slider"></span>
          </label>
        </div>
      `).join('')}
    </div>
  `;

  document.getElementById('btn-quick-project').addEventListener('click', openQuickProjectSheet);
  document.getElementById('btn-quick-post').addEventListener('click', openQuickPostSheet);
  document.getElementById('btn-edit-hero').addEventListener('click', () => {
    openSheet('Başlık & Duyuru', `
      <form id="sh-hero-form">
        <div class="ios-field">
          <label>Ana Başlık (Hero)</label>
          <textarea id="sh-hero-h">${esc(s.hero?.headline || '')}</textarea>
        </div>
        <div class="ios-field">
          <label>Üst Duyuru Metni</label>
          <input id="sh-ann-t" value="${esc(s.announcement?.text || '')}" placeholder="Örn: Yeni projeler için uygunum">
        </div>
        <div class="ios-field">
          <label>Duyuru Linki (isteğe bağlı)</label>
          <input id="sh-ann-u" value="${esc(s.announcement?.url || '')}" placeholder="#randevu">
        </div>
        <button type="submit" class="ios-btn ios-btn-primary">Kaydet &amp; Yayınla</button>
      </form>
    `);
    document.getElementById('sh-hero-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveSettingsPatch((st) => {
        st.hero.headline = document.getElementById('sh-hero-h').value.trim();
        st.announcement.text = document.getElementById('sh-ann-t').value.trim();
        st.announcement.url = document.getElementById('sh-ann-u').value.trim();
      }, 'Başlık & duyuru güncellendi');
      closeSheet();
    });
  });

  document.getElementById('btn-edit-wa').addEventListener('click', () => {
    openSheet('WhatsApp Ayarı', `
      <form id="sh-wa-form">
        <div class="ios-field">
          <label>Numara (Ülke kodu ile, boşluksuz)</label>
          <input id="sh-wa-p" value="${esc(s.whatsapp?.phone || '')}" placeholder="905551234567" inputmode="tel">
        </div>
        <div class="ios-field">
          <label>Hazır Mesaj</label>
          <textarea id="sh-wa-m">${esc(s.whatsapp?.message || '')}</textarea>
        </div>
        <button type="submit" class="ios-btn ios-btn-primary">Kaydet</button>
      </form>
    `);
    document.getElementById('sh-wa-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      await saveSettingsPatch((st) => {
        st.whatsapp.phone = document.getElementById('sh-wa-p').value.trim();
        st.whatsapp.message = document.getElementById('sh-wa-m').value.trim();
      }, 'WhatsApp kaydedildi');
      closeSheet();
    });
  });

  el.querySelectorAll('[data-prj-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = d.projects.find((x) => x.id === btn.dataset.prjToggle);
      if (!p) return;
      const status = p.status === 'published' ? 'draft' : 'published';
      const upd = await api(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        body: { ...p, status }
      });
      Object.assign(p, upd);
      showToast(status === 'published' ? 'Proje yayında' : 'Taslağa alındı');
      renderControlTab(el);
    });
  });

  el.querySelectorAll('[data-sec-toggle]').forEach((chk) => {
    chk.addEventListener('change', async () => {
      const sec = d.sections.find((x) => x.id === chk.dataset.secToggle);
      if (!sec) return;
      const upd = await api(`/api/admin/sections/${encodeURIComponent(sec.id)}`, {
        method: 'PUT',
        body: { ...sec, visible: chk.checked }
      });
      Object.assign(sec, upd);
      showToast(chk.checked ? `${sec.title} açıldı` : `${sec.title} gizlendi`);
    });
  });
}

function openQuickProjectSheet() {
  let uploadedCover = '/assets/project-1.svg';
  openSheet('Hızlı Proje Ekle', `
    <form id="sh-prj-form">
      <div class="ios-field">
        <label>Proje Başlığı *</label>
        <input id="qp-title" required placeholder="Örn: Yeni Otomasyon Aracı">
      </div>
      <div class="ios-field">
        <label>Kategori</label>
        <input id="qp-cat" value="Web Uygulaması">
      </div>
      <div class="ios-field">
        <label>Aşama</label>
        <select id="qp-stage">
          <option value="live">Yayında</option>
          <option value="in_progress">Geliştiriliyor</option>
          <option value="planned">Planlanıyor</option>
        </select>
      </div>
      <div class="ios-field">
        <label>Kısa Özet</label>
        <textarea id="qp-summary" placeholder="Projenin ne yaptığını kısaca yazın…"></textarea>
      </div>
      <div class="ios-field">
        <label>Fotoğraf Çek / Galeriden Seç</label>
        <input type="file" id="qp-file" accept="image/png,image/jpeg,image/webp,image/gif">
      </div>
      <button type="submit" class="ios-btn ios-btn-primary" id="qp-save">Yayınla</button>
    </form>
  `);

  document.getElementById('qp-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || ''));
        r.onerror = () => reject(new Error('Okunamadı'));
        r.readAsDataURL(file);
      });
      const up = await api('/api/admin/upload', { method: 'POST', body: { filename: file.name, dataUrl } });
      uploadedCover = up.url;
      showToast('Fotoğraf yüklendi');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('sh-prj-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const created = await api('/api/admin/projects', {
      method: 'POST',
      body: {
        title: document.getElementById('qp-title').value.trim(),
        category: document.getElementById('qp-cat').value.trim(),
        stage: document.getElementById('qp-stage').value,
        summary: document.getElementById('qp-summary').value.trim(),
        coverImage: uploadedCover,
        gallery: [uploadedCover],
        status: 'published'
      }
    });
    appState.data.projects.unshift(created);
    closeSheet();
    showToast('Proje eklendi ve yayınlandı');
    renderTab();
  });
}

function openQuickPostSheet() {
  openSheet('Hızlı Blog Yazısı', `
    <form id="sh-post-form">
      <div class="ios-field">
        <label>Başlık *</label>
        <input id="qb-title" required placeholder="Yazı başlığı">
      </div>
      <div class="ios-field">
        <label>Kategori</label>
        <input id="qb-cat" value="Güncelleme">
      </div>
      <div class="ios-field">
        <label>İçerik *</label>
        <textarea id="qb-body" required placeholder="Düşüncelerinizi veya güncelleme notunu yazın…"></textarea>
      </div>
      <button type="submit" class="ios-btn ios-btn-primary">Yayınla</button>
    </form>
  `);
  document.getElementById('sh-post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = document.getElementById('qb-body').value.trim();
    const created = await api('/api/admin/posts', {
      method: 'POST',
      body: {
        title: document.getElementById('qb-title').value.trim(),
        category: document.getElementById('qb-cat').value.trim(),
        excerpt: content.slice(0, 140),
        content,
        coverImage: '/assets/project-portal.svg',
        status: 'published'
      }
    });
    appState.data.posts.unshift(created);
    closeSheet();
    showToast('Yazı yayınlandı');
    renderTab();
  });
}

/* ==================== TAB 4: LIVE & TOOLS ==================== */
function renderLiveTab(el) {
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <strong style="font-size:0.9rem;">Canlı Site Önizlemesi</strong>
      <button type="button" class="ios-btn ios-btn-secondary ios-btn-sm" id="lv-reload">Yenile</button>
    </div>
    <iframe src="/?preview=1&t=${Date.now()}" class="ios-preview-frame" id="lv-frame" title="Canlı önizleme"></iframe>

    <div class="ios-section-title">Hızlı Araçlar</div>
    <div class="ios-card">
      <button type="button" class="ios-row ios-row-tap" id="lv-test-notify">
        <div class="ios-row-main">
          <div class="ios-row-title">Telegram Test Bildirimi Gönder</div>
          <div class="ios-row-sub">Bildirim bağlantısını kontrol et</div>
        </div>
        <span style="color:#9ca3af;">›</span>
      </button>
      <a class="ios-row ios-row-tap" href="/" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="ios-row-main">
          <div class="ios-row-title">Siteyi Safari’de Aç</div>
          <div class="ios-row-sub">Gerçek ziyaretçi görünümü</div>
        </div>
        <span style="color:#9ca3af;">›</span>
      </a>
      <a class="ios-row ios-row-tap" href="/portal" target="_blank" rel="noopener" style="text-decoration:none;">
        <div class="ios-row-main">
          <div class="ios-row-title">Tam Yönetim Portalı (/portal)</div>
          <div class="ios-row-sub">Tüm gelişmiş ayarlar ve tasarım</div>
        </div>
        <span style="color:#9ca3af;">›</span>
      </a>
      <button type="button" class="ios-row ios-row-tap" id="lv-logout">
        <div class="ios-row-main">
          <div class="ios-row-title" style="color:#fb7185;">Çıkış Yap</div>
          <div class="ios-row-sub">Oturumu güvenli kapat</div>
        </div>
      </button>
    </div>
  `;

  document.getElementById('lv-reload').addEventListener('click', () => {
    document.getElementById('lv-frame').src = `/?preview=1&t=${Date.now()}`;
  });
  document.getElementById('lv-test-notify').addEventListener('click', async () => {
    try {
      const res = await api('/api/admin/notifications/test', { method: 'POST', body: {} });
      if (res.sent) showToast(`Bildirim gönderildi (${res.channels.join(', ')})`);
      else showToast((res.errors || ['Önce Telegram ayarlayın']).join(' '), true);
    } catch (err) {
      showToast(err.message, true);
    }
  });
  document.getElementById('lv-logout').addEventListener('click', async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    appState.data = null;
    showLogin();
  });
}

/* ==================== BOOT ==================== */
function bindEvents() {
  document.getElementById('app-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('app-login-error');
    errEl.hidden = true;
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: {
          username: document.getElementById('app-user').value.trim(),
          password: document.getElementById('app-pass').value
        }
      });
      await refreshData(true);
      showShell();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  document.getElementById('app-refresh-btn').addEventListener('click', () => refreshData(false));
  document.querySelectorAll('.ios-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('app-sheet-close').addEventListener('click', closeSheet);
  document.getElementById('app-sheet-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'app-sheet-backdrop') closeSheet();
  });
  document.getElementById('ios-install-dismiss').addEventListener('click', () => {
    document.getElementById('ios-install-banner').hidden = true;
    try { localStorage.setItem('ios_install_dismissed', '1'); } catch { /* ignore */ }
  });
}

async function init() {
  bindEvents();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw-app.js').catch(() => {});
  }
  try {
    const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => r.json());
    if (me.authenticated) {
      appState.data = await api('/api/admin/bootstrap');
      appState.lastSync = new Date();
      showShell();
    } else {
      showLogin();
    }
  } catch {
    showLogin();
  }
}

init();
