import { renderAnalytics, buildDateSeries } from './portal-modules/analytics.js';
import { renderBlogAdmin } from './portal-modules/blog.js';
import { renderBookingsAdmin } from './portal-modules/bookings.js';
import { renderCvAdmin } from './portal-modules/cv.js';
import { renderI18nAdmin } from './portal-modules/i18n.js';
import { renderIntegrationsAdmin } from './portal-modules/integrations.js';
import { renderNewsletterAdmin } from './portal-modules/newsletter.js';
import { renderStudioAdmin } from './portal-modules/studio.js';

const SECTION_TITLES = {
  dashboard: 'Genel Bakış',
  analytics: 'Analitik & Raporlar',
  settings: 'Site Kimliği & Görünüm',
  sections: 'Sayfa Bölümleri',
  navigation: 'Menü & Bağlantılar',
  projects: 'Projeler',
  services: 'Hizmetler',
  blog: 'Blog Yazıları',
  skills: 'Yetenek & Deneyim',
  testimonials: 'Referanslar',
  cv: 'CV / Özgeçmiş',
  i18n: 'Dil & Çeviri (TR/EN)',
  bookings: 'Randevular',
  media: 'Medya Kütüphanesi',
  messages: 'Gelen Mesajlar',
  newsletter: 'E-Bülten Aboneleri',
  studio: 'Stüdyo & Etkileşim',
  integrations: 'Bildirimler & iPhone Uygulaması',
  backup: 'Yedekleme & Güvenlik'
};

const SECTION_TYPE_LABELS = {
  hero: 'Giriş (Hero)',
  projects: 'Projeler',
  now: 'Şu An (Canlı Stüdyo)',
  before_after: 'Önce / Sonra Kaydırıcı',
  services: 'Hizmetler',
  blog: 'Blog Yazıları',
  milestones: 'Kilometre Taşları',
  about: 'Hakkımda & Yetenekler',
  testimonials: 'Referanslar',
  guestbook: 'Ziyaretçi Defteri',
  booking: 'Online Randevu Takvimi',
  contact: 'İletişim & Teklif Formu',
  custom_text: 'Özel Metin + Görsel',
  custom_cards: 'Özel Kart Izgarası',
  custom_faq: 'Sık Sorulan Sorular (SSS)',
  custom_cta: 'Çağrı Bandı (CTA)'
};

const ACCENT_PRESETS = [
  { id: 'indigo', label: 'İndigo', color: '#6366f1' },
  { id: 'emerald', label: 'Zümrüt', color: '#10b981' },
  { id: 'amber', label: 'Kehribar', color: '#f59e0b' },
  { id: 'coral', label: 'Mercan', color: '#f43f5e' },
  { id: 'sky', label: 'Gökyüzü', color: '#0ea5e9' },
  { id: 'violet', label: 'Menekşe', color: '#8b5cf6' }
];

const ICON_OPTIONS = [
  { id: 'code', label: 'Kod / Yazılım' },
  { id: 'palette', label: 'Tasarım / Palet' },
  { id: 'compass', label: 'Danışmanlık / Pusula' },
  { id: 'layers', label: 'Tasarım Sistemi' },
  { id: 'rocket', label: 'Lansman / Büyüme' },
  { id: 'smartphone', label: 'Mobil Uygulama' },
  { id: 'sparkles', label: 'Yapay Zeka / Özel' },
  { id: 'shield', label: 'Güvenlik / Audit' }
];

const SOCIAL_PLATFORMS = [
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'behance', label: 'Behance' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'dribbble', label: 'Dribbble' },
  { id: 'globe', label: 'Web Sitesi' },
  { id: 'mail', label: 'E-posta' }
];

const MSG_STATUS_LABELS = {
  new: 'Yeni',
  read: 'Okundu',
  replied: 'Yanıtlandı',
  archived: 'Arşiv'
};

let state = {
  data: null,
  activeSection: 'dashboard',
  skillsSubtab: 'skills',
  projectSearch: '',
  projectStatusFilter: 'all',
  messageStatusFilter: 'all',
  selectedMessageId: null
};

let modalSubmitHandler = null;
let confirmResolver = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(value, allowMailto = false) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const ok = allowMailto ? ['http:', 'https:', 'mailto:'] : ['http:', 'https:'];
    return ok.includes(parsed.protocol) ? trimmed : '';
  } catch {
    return '';
  }
}

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function tempId(prefix = 'tmp') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function toast(message, type = 'success') {
  const stack = document.getElementById('toast-stack');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function askConfirm(title, message, okLabel = 'Onayla') {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-ok').textContent = okLabel;
    document.getElementById('confirm-modal').classList.add('open');
  });
}

function closeConfirm(result) {
  document.getElementById('confirm-modal').classList.remove('open');
  if (confirmResolver) {
    const r = confirmResolver;
    confirmResolver = null;
    r(result);
  }
}

function openEditorModal(title, bodyHtml, onSubmit, saveLabel = 'Kaydet', wide = false) {
  const box = document.querySelector('#editor-modal .modal-box');
  box.style.width = wide ? 'min(780px, 100%)' : 'min(640px, 100%)';
  document.getElementById('editor-modal-title').textContent = title;
  document.getElementById('editor-modal-body').innerHTML = bodyHtml;
  document.getElementById('editor-modal-save').textContent = saveLabel;
  modalSubmitHandler = onSubmit;
  document.getElementById('editor-modal').classList.add('open');
}

function closeEditorModal() {
  document.getElementById('editor-modal').classList.remove('open');
  modalSubmitHandler = null;
}

async function api(url, options = {}) {
  const opts = {
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    ...options
  };
  if (opts.body && typeof opts.body !== 'string') {
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(url, opts);
  if (res.status === 401 && !url.startsWith('/api/auth/login')) {
    showLoginScreen(true);
    throw new Error('Oturum süresi doldu.');
  }
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }
  if (!res.ok) {
    throw new Error(json.error || 'İşlem başarısız.');
  }
  return json;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.readAsDataURL(file);
  });
}

async function uploadImageFile(file) {
  if (!file) return null;
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    throw new Error('Yalnızca PNG, JPG, WebP veya GIF yükleyebilirsiniz.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Dosya boyutu en fazla 5 MB olabilir.');
  }
  const dataUrl = await fileToDataUrl(file);
  const res = await api('/api/admin/upload', {
    method: 'POST',
    body: { filename: file.name, dataUrl }
  });
  if (Array.isArray(state.data?.media)) {
    state.data.media.unshift({
      name: res.name || res.url.split('/').pop(),
      url: res.url,
      size: res.size,
      createdAt: res.createdAt || new Date().toISOString(),
      builtin: false
    });
  }
  return res.url;
}

async function moveItem(collection, index, delta) {
  const list = state.data[collection];
  const target = index + delta;
  if (!Array.isArray(list) || target < 0 || target >= list.length) return;
  const next = [...list];
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  try {
    const res = await api('/api/admin/reorder', {
      method: 'PUT',
      body: { collection, ids: next.map((x) => x.id) }
    });
    state.data[collection] = res.items;
    toast('Sıralama güncellendi.');
    renderSection();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function moveButtonsHtml(collection, idx, total, idAttr = 'data-move') {
  return `
    <button type="button" class="icon-btn" ${idAttr}="${collection}:${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Yukarı taşı" aria-label="Yukarı taşı">↑</button>
    <button type="button" class="icon-btn" ${idAttr}="${collection}:${idx}:1" ${idx === total - 1 ? 'disabled' : ''} title="Aşağı taşı" aria-label="Aşağı taşı">↓</button>
  `;
}

function bindMoveButtons(container) {
  container.querySelectorAll('[data-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [col, idxStr, deltaStr] = btn.dataset.move.split(':');
      moveItem(col, Number(idxStr), Number(deltaStr));
    });
  });
}

function bindDragReorder(listEl, collection) {
  if (!listEl) return;
  let draggedId = null;

  listEl.querySelectorAll('[data-drag-id]').forEach((row) => {
    row.addEventListener('dragstart', (e) => {
      draggedId = row.dataset.dragId;
      row.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedId);
      }
    });
    row.addEventListener('dragend', () => {
      draggedId = null;
      listEl.querySelectorAll('.dragging, .drag-over').forEach((n) => n.classList.remove('dragging', 'drag-over'));
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!draggedId || row.dataset.dragId === draggedId) return;
      row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', async (e) => {
      e.preventDefault();
      row.classList.remove('drag-over');
      const targetId = row.dataset.dragId;
      if (!draggedId || !targetId || draggedId === targetId) return;
      const items = [...state.data[collection]];
      const fromIdx = items.findIndex((x) => x.id === draggedId);
      const toIdx = items.findIndex((x) => x.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = items.splice(fromIdx, 1);
      items.splice(toIdx, 0, moved);
      try {
        const res = await api('/api/admin/reorder', {
          method: 'PUT',
          body: { collection, ids: items.map((x) => x.id) }
        });
        state.data[collection] = res.items;
        toast('Sıralama kaydedildi.');
        renderSection();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function applyPortalTheme() {
  const s = state.data?.settings;
  if (!s) return;
  const th = s.theme || {};
  const html = document.documentElement;
  html.dataset.theme = th.mode === 'light' ? 'light' : 'dark';
  html.dataset.accent = th.accent || 'indigo';
  if (th.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(th.customColor || '')) {
    html.style.setProperty('--accent', th.customColor);
    html.style.setProperty('--accent-strong', th.customColor);
  } else {
    html.style.removeProperty('--accent');
    html.style.removeProperty('--accent-strong');
  }
  const ownerEl = document.getElementById('sidebar-owner');
  if (ownerEl) {
    const fullName = String(s.ownerName || 'Emre Aras').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const first = parts[0] || 'Emre';
    const rest = parts.slice(1).join(' ');
    ownerEl.innerHTML = `<span class="brand-code-tag">&lt;</span><span class="brand-first">${escapeHtml(first)}</span>${rest ? `<span class="brand-last">${escapeHtml(rest)}</span>` : ''}<span class="brand-code-tag">/&gt;</span>`;
  }
}

function updateUnreadBadge() {
  const unread = (state.data?.messages || []).filter((m) => m.status === 'new').length;
  const badge = document.getElementById('nav-unread-badge');
  if (badge) {
    badge.textContent = String(unread);
    badge.hidden = unread === 0;
  }
  const pendingBk = (state.data?.bookings || []).filter((b) => b.status === 'pending').length;
  const bkBadge = document.getElementById('nav-bookings-badge');
  if (bkBadge) {
    bkBadge.textContent = String(pendingBk);
    bkBadge.hidden = pendingBk === 0;
  }
  const subCount = (state.data?.subscribers || []).length;
  const subBadge = document.getElementById('nav-subscribers-badge');
  if (subBadge) {
    subBadge.textContent = String(subCount);
    subBadge.hidden = subCount === 0;
  }
  const pendingGb = (state.data?.guestbook || []).filter((g) => g.status === 'pending').length;
  const gbBadge = document.getElementById('nav-guestbook-badge');
  if (gbBadge) {
    gbBadge.textContent = String(pendingGb);
    gbBadge.hidden = pendingGb === 0;
  }
}

function showLoginScreen(showHint = false) {
  document.getElementById('portal-app').hidden = true;
  document.getElementById('login-screen').hidden = false;
  document.getElementById('login-hint').hidden = !showHint;
}

function showPortalApp() {
  document.getElementById('login-screen').hidden = true;
  document.getElementById('portal-app').hidden = false;
  applyPortalTheme();
  updateUnreadBadge();
  renderSection();
}

function navigateTo(section) {
  state.activeSection = section;
  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.section === section);
  });
  document.getElementById('topbar-title').textContent = SECTION_TITLES[section] || 'Portal';
  document.getElementById('sidebar').classList.remove('open');
  renderSection();
}

function getModuleContext() {
  return {
    state, api, toast, askConfirm, escapeHtml, safeUrl, formatDate, formatBytes, tempId,
    openEditorModal, closeEditorModal, uploadImageFile, moveButtonsHtml, bindMoveButtons, bindDragReorder,
    updateUnreadBadge
  };
}

function renderSection() {
  const container = document.getElementById('portal-content');
  const ctx = getModuleContext();
  switch (state.activeSection) {
    case 'dashboard': renderDashboard(container); break;
    case 'analytics': renderAnalytics(container, ctx); break;
    case 'settings': renderSettings(container); break;
    case 'sections': renderSectionsAdmin(container); break;
    case 'navigation': renderNavigationAdmin(container); break;
    case 'projects': renderProjectsAdmin(container); break;
    case 'services': renderServicesAdmin(container); break;
    case 'blog': renderBlogAdmin(container, ctx); break;
    case 'skills': renderSkillsExperienceAdmin(container); break;
    case 'testimonials': renderTestimonialsAdmin(container); break;
    case 'cv': renderCvAdmin(container, ctx); break;
    case 'i18n': renderI18nAdmin(container, ctx); break;
    case 'bookings': renderBookingsAdmin(container, ctx); break;
    case 'media': renderMediaAdmin(container); break;
    case 'messages': renderMessagesAdmin(container); break;
    case 'newsletter': renderNewsletterAdmin(container, ctx); break;
    case 'studio': renderStudioAdmin(container, ctx); break;
    case 'integrations': renderIntegrationsAdmin(container, ctx); break;
    case 'backup': renderBackupAdmin(container); break;
    default: renderDashboard(container);
  }
}

/* ==================== DASHBOARD ==================== */
function renderDashboard(el) {
  const d = state.data;
  const publishedCount = d.projects.filter((p) => p.status === 'published').length;
  const draftCount = d.projects.length - publishedCount;
  const unreadCount = d.messages.filter((m) => m.status === 'new').length;
  const visibleSections = d.sections.filter((s) => s.visible !== false).length;

  const recentMessages = d.messages.slice(0, 4);
  const recentProjects = d.projects.slice(0, 4);

  el.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Toplam Ziyaret</div>
        <div class="kpi-value">${Number(d.stats?.views) || 0}</div>
        <div class="kpi-sub">Tekil ziyaretçi: ${Number(d.stats?.uniqueVisitors) || 0}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sayfa Bölümleri</div>
        <div class="kpi-value">${d.sections.length}</div>
        <div class="kpi-sub">${visibleSections} görünür · ${d.sections.length - visibleSections} gizli</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Projeler</div>
        <div class="kpi-value">${d.projects.length}</div>
        <div class="kpi-sub">${publishedCount} yayında · ${draftCount} taslak</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Yeni Mesajlar</div>
        <div class="kpi-value" style="color:${unreadCount > 0 ? 'var(--accent)' : 'inherit'};">${unreadCount}</div>
        <div class="kpi-sub">Toplam ${d.messages.length} gelen talep</div>
      </div>
    </div>

    <div class="quick-actions">
      <button type="button" class="btn btn-primary" data-qa="new-project">+ Yeni Proje</button>
      <button type="button" class="btn btn-secondary" data-qa="new-section">+ Özel Bölüm Ekle</button>
      <button type="button" class="btn btn-secondary" data-qa="open-analytics">Analitik Grafikleri</button>
      <button type="button" class="btn btn-secondary" data-qa="open-blog">Blog Yazıları</button>
      <button type="button" class="btn btn-secondary" data-qa="open-bookings">Randevular</button>
      <button type="button" class="btn btn-secondary" data-qa="preview">Canlı Önizleme</button>
    </div>

    ${(() => {
      const last7 = buildDateSeries(d.analytics?.daily || [], 7);
      const sum7 = last7.reduce((acc, x) => acc + x.views, 0);
      const mx = Math.max(1, ...last7.map((x) => x.views));
      return `
        <div class="panel-card" style="margin-bottom:20px;">
          <div class="panel-card-header">
            <h3>Son 7 Günlük Ziyaret Özeti</h3>
            <button type="button" class="btn btn-secondary btn-sm" data-qa="open-analytics">Detaylı Analitik →</button>
          </div>
          ${sum7 === 0 ? '<div style="color:var(--text-muted);font-size:0.84rem;margin-bottom:8px;">Henüz gerçek ziyaret kaydı yok — site ziyaret edildikçe canlı güncellenir.</div>' : ''}
          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px;align-items:end;height:96px;padding-top:8px;">
            ${last7.map((day) => `
              <div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;">
                <span style="font-size:0.72rem;color:var(--text-muted);">${day.views}</span>
                <div style="width:100%;max-width:44px;border-radius:8px 8px 4px 4px;background:${day.views === 0 ? 'var(--bg-hover)' : 'linear-gradient(180deg,var(--accent),var(--accent-strong))'};height:${day.views === 0 ? 6 : Math.max(10, Math.round((day.views / mx) * 58))}px;"></div>
                <span style="font-size:0.7rem;color:var(--text-muted);">${escapeHtml(String(day.date || '').slice(5))}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    })()}

    <div class="dashboard-split">
      <div class="panel-card">
        <div class="panel-card-header">
          <h3>Son Gelen Mesajlar</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-qa="open-messages">Tümünü Gör</button>
        </div>
        <div class="item-list">
          ${recentMessages.length ? recentMessages.map((m) => `
            <div class="list-row" style="cursor:pointer;" data-open-msg="${escapeHtml(m.id)}">
              <div class="list-row-main">
                <div class="list-row-title">${escapeHtml(m.name)} <span class="status-badge ${escapeHtml(m.status)}" style="margin-left:6px;">${escapeHtml(MSG_STATUS_LABELS[m.status] || m.status)}</span></div>
                <div class="list-row-sub">${escapeHtml(m.projectType || 'Genel')} · ${escapeHtml(formatDate(m.createdAt))}</div>
              </div>
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:0.9rem;">Henüz mesaj yok.</div>'}
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card-header">
          <h3>Son Projeler</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-qa="open-projects">Tümünü Yönet</button>
        </div>
        <div class="item-list">
          ${recentProjects.length ? recentProjects.map((p) => `
            <div class="list-row">
              <img src="${escapeHtml(safeUrl(p.coverImage) || '/assets/project-1.svg')}" alt="" style="width:54px;height:38px;border-radius:8px;object-fit:cover;flex-shrink:0;">
              <div class="list-row-main">
                <div class="list-row-title">${escapeHtml(p.title)}</div>
                <div class="list-row-sub">${escapeHtml(p.category)} · ${escapeHtml(p.year || '')}</div>
              </div>
              <span class="status-badge ${escapeHtml(p.status)}">${p.status === 'published' ? 'Yayında' : 'Taslak'}</span>
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:0.9rem;">Henüz proje eklenmedi.</div>'}
        </div>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-qa]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.qa;
      if (action === 'new-project') { navigateTo('projects'); openProjectFormModal(null); }
      else if (action === 'new-section') { navigateTo('sections'); openSectionFormModal(null); }
      else if (action === 'open-nav') navigateTo('navigation');
      else if (action === 'open-media') navigateTo('media');
      else if (action === 'open-analytics') navigateTo('analytics');
      else if (action === 'open-blog') navigateTo('blog');
      else if (action === 'open-bookings') navigateTo('bookings');
      else if (action === 'open-messages') navigateTo('messages');
      else if (action === 'open-projects') navigateTo('projects');
      else if (action === 'preview') openPreviewModal();
    });
  });

  el.querySelectorAll('[data-open-msg]').forEach((row) => {
    row.addEventListener('click', () => {
      state.selectedMessageId = row.dataset.openMsg;
      navigateTo('messages');
    });
  });
}

/* ==================== SITE IDENTITY & SETTINGS ==================== */
function renderSettings(el) {
  const s = state.data.settings;
  const stats = Array.isArray(s.about?.stats) ? s.about.stats : [];
  let draftStats = stats.map((st) => ({ id: st.id || tempId('st'), value: st.value || '', label: st.label || '' }));

  el.innerHTML = `
    <form id="settings-form">
      <div class="settings-grid">
        <div class="panel-card">
          <div class="panel-card-header"><h3>Görünüm ve Tema</h3></div>
          <div class="field">
            <label>Renk Modu</label>
            <div class="theme-toggle-group" id="theme-mode-group">
              <button type="button" class="theme-option ${s.theme?.mode !== 'light' ? 'active' : ''}" data-mode="dark">Koyu Tema</button>
              <button type="button" class="theme-option ${s.theme?.mode === 'light' ? 'active' : ''}" data-mode="light">Açık Tema</button>
            </div>
          </div>
          <div class="field">
            <label>Vurgu Rengi</label>
            <div class="swatch-grid" id="accent-swatch-group">
              ${ACCENT_PRESETS.map((a) => `
                <button type="button" class="swatch ${s.theme?.accent === a.id ? 'active' : ''}" data-accent="${a.id}">
                  <span class="swatch-dot" style="background:${a.color};"></span>${a.label}
                </button>
              `).join('')}
              <label class="color-picker-wrap ${s.theme?.accent === 'custom' ? 'active' : ''}" id="custom-color-wrap" title="Serbest renk seç">
                <input type="color" id="set-customColor" value="${escapeHtml(s.theme?.customColor || '#6366f1')}">
                <span style="font-size:0.82rem;">Özel HEX</span>
              </label>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-fontPair">Yazı Tipi (Font)</label>
              <select id="set-fontPair">
                <option value="modern" ${s.theme?.fontPair === 'modern' ? 'selected' : ''}>Modern (Plus Jakarta + Inter)</option>
                <option value="editorial" ${s.theme?.fontPair === 'editorial' ? 'selected' : ''}>Editoryal (Playfair Display)</option>
                <option value="tech" ${s.theme?.fontPair === 'tech' ? 'selected' : ''}>Teknoloji (Space Grotesk)</option>
                <option value="humanist" ${s.theme?.fontPair === 'humanist' ? 'selected' : ''}>Yumuşak (Outfit)</option>
              </select>
            </div>
            <div class="field">
              <label for="set-radius">Köşe Yuvarlaklığı</label>
              <select id="set-radius">
                <option value="sharp" ${s.theme?.radius === 'sharp' ? 'selected' : ''}>Keskin</option>
                <option value="rounded" ${!s.theme?.radius || s.theme?.radius === 'rounded' ? 'selected' : ''}>Dengeli</option>
                <option value="pill" ${s.theme?.radius === 'pill' ? 'selected' : ''}>Ekstra Yuvarlak</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-cardStyle">Kart Stili</label>
              <select id="set-cardStyle">
                <option value="solid" ${!s.theme?.cardStyle || s.theme?.cardStyle === 'solid' ? 'selected' : ''}>Klasik Dolgulu</option>
                <option value="glass" ${s.theme?.cardStyle === 'glass' ? 'selected' : ''}>Cam Efekti (Glass)</option>
                <option value="bordered" ${s.theme?.cardStyle === 'bordered' ? 'selected' : ''}>Minimal Çerçeveli</option>
              </select>
            </div>
            <div class="field">
              <label for="set-bgPattern">Arka Plan Deseni</label>
              <select id="set-bgPattern">
                <option value="glow" ${!s.theme?.bgPattern || s.theme?.bgPattern === 'glow' ? 'selected' : ''}>Işık Halesi (Glow)</option>
                <option value="grid" ${s.theme?.bgPattern === 'grid' ? 'selected' : ''}>İnce Izgara (Grid)</option>
                <option value="dots" ${s.theme?.bgPattern === 'dots' ? 'selected' : ''}>Noktalı (Dots)</option>
                <option value="minimal" ${s.theme?.bgPattern === 'minimal' ? 'selected' : ''}>Sade / Düz</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Profil Fotoğrafı</label>
            <div class="upload-box">
              <img src="${escapeHtml(safeUrl(s.avatar) || '/assets/avatar-default.svg')}" alt="" class="upload-preview avatar" id="settings-avatar-preview">
              <div style="flex:1;min-width:0;">
                <input type="text" id="set-avatar" value="${escapeHtml(s.avatar || '')}" placeholder="/assets/avatar-default.svg" style="margin-bottom:8px;">
                <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                  Fotoğraf Yükle
                  <input type="file" id="set-avatar-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-card-header"><h3>Kişisel Marka Kimliği</h3></div>
          <div class="form-row">
            <div class="field">
              <label for="set-ownerName">Ad Soyad / Marka</label>
              <input id="set-ownerName" value="${escapeHtml(s.ownerName)}">
            </div>
            <div class="field">
              <label for="set-monogram">Monogram (1–4 harf)</label>
              <input id="set-monogram" maxlength="4" value="${escapeHtml(s.monogram)}">
            </div>
          </div>
          <div class="field">
            <label for="set-role">Unvan / Uzmanlık</label>
            <input id="set-role" value="${escapeHtml(s.role)}">
          </div>
          <div class="field">
            <label class="checkbox-row">
              <input type="checkbox" id="set-available" ${s.availability?.available !== false ? 'checked' : ''}>
              Yeni projelere müsaitim
            </label>
          </div>
          <div class="field">
            <label for="set-availLabel">Müsaitlik Etiketi</label>
            <input id="set-availLabel" value="${escapeHtml(s.availability?.label || '')}">
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header"><h3>Ana Ekran (Hero) Bölümü</h3></div>
          <div class="field">
            <label for="set-heroBadge">Üst Rozet Metni</label>
            <input id="set-heroBadge" value="${escapeHtml(s.hero?.badge || '')}">
          </div>
          <div class="field">
            <label for="set-heroHeadline">Ana Başlık</label>
            <textarea id="set-heroHeadline" style="min-height:74px;">${escapeHtml(s.hero?.headline || '')}</textarea>
          </div>
          <div class="field">
            <label for="set-heroSubtitle">Alt Açıklama</label>
            <textarea id="set-heroSubtitle" style="min-height:80px;">${escapeHtml(s.hero?.subtitle || '')}</textarea>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-primaryCta">Birincil Buton Metni</label>
              <input id="set-primaryCta" value="${escapeHtml(s.hero?.primaryCta || '')}">
            </div>
            <div class="field">
              <label for="set-primaryCtaUrl">Birincil Buton Hedefi</label>
              <input id="set-primaryCtaUrl" value="${escapeHtml(s.hero?.primaryCtaUrl || '#projeler')}" placeholder="#projeler veya https://...">
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-secondaryCta">İkincil Buton Metni</label>
              <input id="set-secondaryCta" value="${escapeHtml(s.hero?.secondaryCta || '')}">
            </div>
            <div class="field">
              <label for="set-secondaryCtaUrl">İkincil Buton Hedefi</label>
              <input id="set-secondaryCtaUrl" value="${escapeHtml(s.hero?.secondaryCtaUrl || '#iletisim')}" placeholder="#iletisim veya https://...">
            </div>
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>Hakkımda &amp; İstatistik Kutuları</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-stat-btn">+ İstatistik Ekle</button>
          </div>
          <div class="field">
            <label for="set-aboutHeading">Bölüm Başlığı</label>
            <input id="set-aboutHeading" value="${escapeHtml(s.about?.heading || '')}">
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-bioTitle">Sol Panel Başlığı</label>
              <input id="set-bioTitle" value="${escapeHtml(s.about?.bioTitle || 'Kısaca Ben')}">
            </div>
            <div class="field">
              <label for="set-expTitle">Deneyim Paneli Başlığı</label>
              <input id="set-expTitle" value="${escapeHtml(s.about?.experienceTitle || 'Deneyim Zaman Çizelgesi')}">
            </div>
          </div>
          <div class="field">
            <label for="set-aboutBio">Biyografi</label>
            <textarea id="set-aboutBio" style="min-height:110px;">${escapeHtml(s.about?.bio || '')}</textarea>
          </div>
          <div id="stats-editor-list" class="repeater-list"></div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header"><h3>İletişim Bilgileri &amp; Teklif Formu Seçenekleri</h3></div>
          <div class="form-row-3">
            <div class="field">
              <label for="set-email">E-posta</label>
              <input id="set-email" type="email" value="${escapeHtml(s.contact?.email || '')}">
            </div>
            <div class="field">
              <label for="set-phone">Telefon</label>
              <input id="set-phone" value="${escapeHtml(s.contact?.phone || '')}">
            </div>
            <div class="field">
              <label for="set-location">Konum</label>
              <input id="set-location" value="${escapeHtml(s.contact?.location || '')}">
            </div>
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-contactCardTitle">İletişim Kart Başlığı</label>
              <input id="set-contactCardTitle" value="${escapeHtml(s.contact?.cardTitle || 'Doğrudan İletişim')}">
            </div>
            <div class="field">
              <label for="set-submitLabel">Gönder Butonu Yazısı</label>
              <input id="set-submitLabel" value="${escapeHtml(s.contact?.submitLabel || 'Mesaj Gönder')}">
            </div>
          </div>
          <div class="field">
            <label for="set-contactCardSub">İletişim Kart Açıklaması</label>
            <textarea id="set-contactCardSub" style="min-height:66px;">${escapeHtml(s.contact?.cardSubtitle || '')}</textarea>
          </div>
          <div class="field">
            <label for="set-successMsg">Başarılı Gönderim Mesajı</label>
            <input id="set-successMsg" value="${escapeHtml(s.contact?.successMessage || '')}">
          </div>
          <div class="form-row">
            <div class="field">
              <label for="set-projectTypes">Proje Türleri (her satıra bir seçenek)</label>
              <textarea id="set-projectTypes" style="min-height:110px;">${escapeHtml((s.contact?.projectTypes || []).join('\n'))}</textarea>
            </div>
            <div class="field">
              <label for="set-budgetOptions">Bütçe Seçenekleri (her satıra bir seçenek)</label>
              <textarea id="set-budgetOptions" style="min-height:110px;">${escapeHtml((s.contact?.budgetOptions || []).join('\n'))}</textarea>
            </div>
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>SEO &amp; Arama Motoru Görünürlüğü</h3>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="/sitemap.xml" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Sitemap</a>
              <a href="/robots.txt" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">robots.txt</a>
              <a href="/rss.xml" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">RSS</a>
              <a href="/llms.txt" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">llms.txt</a>
              <a href="/araclar/nobet-olusturucu" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">NOS Demo</a>
              ${s.seo?.indexNowKey ? `<a href="/${escapeHtml(s.seo.indexNowKey)}.txt" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">IndexNow Key</a>` : ''}
            </div>
          </div>

          <div id="seo-serp-preview" style="padding:14px 16px;border-radius:12px;background:var(--bg-hover);border:1px solid var(--border);margin-bottom:16px;">
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">Google Arama Önizlemesi</div>
            <div id="serp-url" style="font-size:0.8rem;color:#34d399;margin-bottom:2px;">${escapeHtml(window.location.origin)}/</div>
            <div id="serp-title" style="font-size:1.05rem;font-weight:700;color:#93c5fd;margin-bottom:4px;">${escapeHtml(s.seo?.title || '')}</div>
            <div id="serp-desc" style="font-size:0.86rem;color:var(--text-secondary);line-height:1.45;">${escapeHtml(s.seo?.description || '')}</div>
          </div>

          <div class="field">
            <label for="set-seoTitle" style="display:flex;justify-content:space-between;align-items:center;">
              <span>Sayfa Başlığı (Google &amp; Tarayıcı Sekmesi)</span>
              <span id="seo-title-count" style="font-size:0.78rem;color:var(--text-muted);">${(s.seo?.title || '').length}/60</span>
            </label>
            <input id="set-seoTitle" value="${escapeHtml(s.seo?.title || '')}" maxlength="140">
          </div>
          <div class="field">
            <label for="set-seoDesc" style="display:flex;justify-content:space-between;align-items:center;">
              <span>Meta Açıklama</span>
              <span id="seo-desc-count" style="font-size:0.78rem;color:var(--text-muted);">${(s.seo?.description || '').length}/160</span>
            </label>
            <textarea id="set-seoDesc" style="min-height:68px;" maxlength="300">${escapeHtml(s.seo?.description || '')}</textarea>
          </div>
          <div class="field">
            <label for="set-seoKeywords">Anahtar Kelimeler (virgülle ayırın)</label>
            <input id="set-seoKeywords" value="${escapeHtml(s.seo?.keywords || '')}" maxlength="400" placeholder="yazılım geliştirici, Node.js, web yazılım, otomasyon...">
          </div>

          <div class="form-row-3">
            <div class="field">
              <label for="set-seoGoogle">Google Search Console Kodu</label>
              <input id="set-seoGoogle" value="${escapeHtml(s.seo?.googleVerification || '')}" placeholder="meta content değeri">
            </div>
            <div class="field">
              <label for="set-seoBing">Bing Webmaster Kodu</label>
              <input id="set-seoBing" value="${escapeHtml(s.seo?.bingVerification || '')}" placeholder="msvalidate.01 değeri">
            </div>
            <div class="field">
              <label for="set-seoYandex">Yandex Webmaster Kodu</label>
              <input id="set-seoYandex" value="${escapeHtml(s.seo?.yandexVerification || '')}" placeholder="yandex-verification değeri">
            </div>
          </div>

          <div style="padding:12px 14px;border-radius:10px;background:var(--bg-hover);font-size:0.82rem;color:var(--text-secondary);line-height:1.55;margin-bottom:12px;">
            <strong>Hızlı Kayıt Adımları:</strong>
            1) <a href="https://search.google.com/search-console" target="_blank" rel="noopener" style="color:var(--accent);">Google Search Console</a> veya <a href="https://www.bing.com/webmasters" target="_blank" rel="noopener" style="color:var(--accent);">Bing Webmaster Tools</a>’a site adresinizi ekleyin.
            2) HTML etiketi doğrulama kodunu yukarı yapıştırıp kaydedin.
            3) Doğrulama sonrası <code>${escapeHtml(window.location.origin)}/sitemap.xml</code> adresini gönderin.
          </div>

          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="trigger-indexnow-btn">IndexNow ile Arama Motorlarına Bildir</button>
            <span id="indexnow-result" style="font-size:0.83rem;color:var(--text-muted);"></span>
          </div>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="color:var(--text-secondary);font-size:0.88rem;">Değişiklikler kaydedildiğinde sitede anında yayınlanır.</span>
        <button type="submit" class="btn btn-primary">Ayarları Kaydet</button>
      </div>
    </form>
  `;

  function renderStatsEditor() {
    const listEl = document.getElementById('stats-editor-list');
    listEl.innerHTML = draftStats.length
      ? draftStats.map((st, idx) => `
          <div class="list-row">
            <div class="form-row" style="flex:1;margin:0;">
              <input class="input" data-st-val="${idx}" value="${escapeHtml(st.value)}" placeholder="Değer (örn: 7+)">
              <input class="input" data-st-lbl="${idx}" value="${escapeHtml(st.label)}" placeholder="Etiket (örn: Yıl deneyim)">
            </div>
            <button type="button" class="icon-btn danger" data-del-stat="${idx}" title="Sil">✕</button>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:0.85rem;">Henüz istatistik kutusu eklenmedi.</div>';

    listEl.querySelectorAll('[data-st-val]').forEach((inp) => {
      inp.addEventListener('input', () => { draftStats[Number(inp.dataset.stVal)].value = inp.value; });
    });
    listEl.querySelectorAll('[data-st-lbl]').forEach((inp) => {
      inp.addEventListener('input', () => { draftStats[Number(inp.dataset.stLbl)].label = inp.value; });
    });
    listEl.querySelectorAll('[data-del-stat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftStats.splice(Number(btn.dataset.delStat), 1);
        renderStatsEditor();
      });
    });
  }
  renderStatsEditor();

  document.getElementById('add-stat-btn').addEventListener('click', () => {
    if (draftStats.length >= 8) return toast('En fazla 8 istatistik kutusu ekleyebilirsiniz.', 'error');
    draftStats.push({ id: tempId('st'), value: '', label: '' });
    renderStatsEditor();
  });

  let selectedMode = s.theme?.mode === 'light' ? 'light' : 'dark';
  let selectedAccent = s.theme?.accent || 'indigo';
  let selectedCustomColor = s.theme?.customColor || '#6366f1';

  el.querySelectorAll('#theme-mode-group .theme-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMode = btn.dataset.mode;
      el.querySelectorAll('#theme-mode-group .theme-option').forEach((b) => b.classList.toggle('active', b === btn));
      document.documentElement.dataset.theme = selectedMode;
    });
  });

  el.querySelectorAll('#accent-swatch-group .swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAccent = btn.dataset.accent;
      el.querySelectorAll('#accent-swatch-group .swatch').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('custom-color-wrap').classList.remove('active');
      document.documentElement.dataset.accent = selectedAccent;
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--accent-strong');
    });
  });

  document.getElementById('set-customColor').addEventListener('input', (e) => {
    selectedAccent = 'custom';
    selectedCustomColor = e.target.value;
    el.querySelectorAll('#accent-swatch-group .swatch').forEach((b) => b.classList.remove('active'));
    document.getElementById('custom-color-wrap').classList.add('active');
    document.documentElement.dataset.accent = 'custom';
    document.documentElement.style.setProperty('--accent', selectedCustomColor);
    document.documentElement.style.setProperty('--accent-strong', selectedCustomColor);
  });

  document.getElementById('set-avatar').addEventListener('input', (e) => {
    const u = safeUrl(e.target.value);
    if (u) document.getElementById('settings-avatar-preview').src = u;
  });

  document.getElementById('set-avatar-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      document.getElementById('set-avatar').value = url;
      document.getElementById('settings-avatar-preview').src = url;
      toast('Profil fotoğrafı yüklendi. Kaydetmeyi unutmayın.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  const seoTitleInput = document.getElementById('set-seoTitle');
  const seoDescInput = document.getElementById('set-seoDesc');
  const updateSeoPreview = () => {
    const tVal = seoTitleInput.value.trim();
    const dVal = seoDescInput.value.trim();
    document.getElementById('serp-title').textContent = tVal || 'Sayfa Başlığı';
    document.getElementById('serp-desc').textContent = dVal || 'Meta açıklama önizlemesi…';
    const tc = document.getElementById('seo-title-count');
    const dc = document.getElementById('seo-desc-count');
    tc.textContent = `${tVal.length}/60`;
    dc.textContent = `${dVal.length}/160`;
    tc.style.color = tVal.length > 70 ? 'var(--warning, #f59e0b)' : 'var(--text-muted)';
    dc.style.color = dVal.length > 170 ? 'var(--warning, #f59e0b)' : 'var(--text-muted)';
  };
  seoTitleInput.addEventListener('input', updateSeoPreview);
  seoDescInput.addEventListener('input', updateSeoPreview);

  document.getElementById('trigger-indexnow-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = document.getElementById('indexnow-result');
    btn.disabled = true;
    out.textContent = 'Bildiriliyor…';
    try {
      const res = await api('/api/admin/seo/indexnow', { method: 'POST', body: {} });
      out.style.color = res.ok ? 'var(--success, #10b981)' : 'var(--danger, #f43f5e)';
      out.textContent = res.message || (res.ok ? 'Bildirildi.' : 'Gönderilemedi.');
      if (res.ok) toast(res.message || 'IndexNow bildirimi tamamlandı.');
    } catch (err) {
      out.style.color = 'var(--danger, #f43f5e)';
      out.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      ownerName: document.getElementById('set-ownerName').value.trim(),
      monogram: document.getElementById('set-monogram').value.trim(),
      role: document.getElementById('set-role').value.trim(),
      avatar: document.getElementById('set-avatar').value.trim(),
      availability: {
        available: document.getElementById('set-available').checked,
        label: document.getElementById('set-availLabel').value.trim()
      },
      hero: {
        badge: document.getElementById('set-heroBadge').value.trim(),
        headline: document.getElementById('set-heroHeadline').value.trim(),
        subtitle: document.getElementById('set-heroSubtitle').value.trim(),
        primaryCta: document.getElementById('set-primaryCta').value.trim(),
        primaryCtaUrl: document.getElementById('set-primaryCtaUrl').value.trim(),
        secondaryCta: document.getElementById('set-secondaryCta').value.trim(),
        secondaryCtaUrl: document.getElementById('set-secondaryCtaUrl').value.trim()
      },
      about: {
        heading: document.getElementById('set-aboutHeading').value.trim(),
        bioTitle: document.getElementById('set-bioTitle').value.trim(),
        experienceTitle: document.getElementById('set-expTitle').value.trim(),
        bio: document.getElementById('set-aboutBio').value.trim(),
        stats: draftStats.filter((st) => st.value.trim() || st.label.trim())
      },
      contact: {
        email: document.getElementById('set-email').value.trim(),
        phone: document.getElementById('set-phone').value.trim(),
        location: document.getElementById('set-location').value.trim(),
        cardTitle: document.getElementById('set-contactCardTitle').value.trim(),
        cardSubtitle: document.getElementById('set-contactCardSub').value.trim(),
        submitLabel: document.getElementById('set-submitLabel').value.trim(),
        successMessage: document.getElementById('set-successMsg').value.trim(),
        projectTypes: document.getElementById('set-projectTypes').value.split('\n').map((x) => x.trim()).filter(Boolean),
        budgetOptions: document.getElementById('set-budgetOptions').value.split('\n').map((x) => x.trim()).filter(Boolean)
      },
      theme: {
        mode: selectedMode,
        accent: selectedAccent,
        customColor: selectedCustomColor,
        fontPair: document.getElementById('set-fontPair').value,
        radius: document.getElementById('set-radius').value,
        cardStyle: document.getElementById('set-cardStyle').value,
        bgPattern: document.getElementById('set-bgPattern').value
      },
      seo: {
        title: document.getElementById('set-seoTitle').value.trim(),
        description: document.getElementById('set-seoDesc').value.trim(),
        keywords: document.getElementById('set-seoKeywords').value.trim(),
        googleVerification: document.getElementById('set-seoGoogle').value.trim(),
        bingVerification: document.getElementById('set-seoBing').value.trim(),
        yandexVerification: document.getElementById('set-seoYandex').value.trim()
      }
    };

    try {
      const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
      state.data.settings = updated;
      const aboutSec = state.data.sections.find((sec) => sec.builtin && sec.type === 'about');
      if (aboutSec && updated.about?.heading) aboutSec.title = updated.about.heading;
      applyPortalTheme();
      toast('Site ayarları kaydedildi.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== PAGE SECTIONS ==================== */
function renderSectionsAdmin(el) {
  const sections = state.data.sections || [];
  el.innerHTML = `
    <div class="section-toolbar">
      <div style="color:var(--text-secondary);font-size:0.9rem;">
        Sitedeki tüm bölümlerin sırasını, başlıklarını ve görünürlüğünü buradan yönetin veya yeni özel bölüm ekleyin.
      </div>
      <button type="button" class="btn btn-primary" id="new-section-btn">+ Yeni Özel Bölüm</button>
    </div>

    <div class="item-list" id="sections-drag-list">
      ${sections.map((sec, idx) => `
        <div class="list-row draggable-row" draggable="true" data-drag-id="${escapeHtml(sec.id)}">
          <span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span>
          <div style="display:flex;flex-direction:column;gap:4px;">
            ${moveButtonsHtml('sections', idx, sections.length)}
          </div>
          <div class="list-row-main">
            <div class="list-row-title">
              ${escapeHtml(sec.title || SECTION_TYPE_LABELS[sec.type] || sec.type)}
              <span class="status-badge ${sec.visible !== false ? 'active' : 'draft'}" style="margin-left:8px;">
                ${sec.visible !== false ? 'Görünür' : 'Gizli'}
              </span>
              <span class="status-badge ${sec.builtin ? 'read' : 'new'}" style="margin-left:4px;">
                ${sec.builtin ? 'Yerleşik' : 'Özel'}
              </span>
            </div>
            <div class="list-row-sub">
              Tür: ${escapeHtml(SECTION_TYPE_LABELS[sec.type] || sec.type)} · Bağlantı: <code>#${escapeHtml(sec.anchor)}</code>
              ${sec.type === 'custom_cards' ? ` · ${(sec.items || []).length} kart` : ''}
              ${sec.type === 'custom_faq' ? ` · ${(sec.items || []).length} soru` : ''}
            </div>
          </div>
          <div class="list-row-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-toggle-sec="${escapeHtml(sec.id)}">
              ${sec.visible !== false ? 'Gizle' : 'Göster'}
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-edit-sec="${escapeHtml(sec.id)}">Düzenle</button>
            ${sec.builtin ? '' : `
              <button type="button" class="icon-btn danger" data-del-sec="${escapeHtml(sec.id)}" title="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
              </button>
            `}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  bindMoveButtons(el);
  bindDragReorder(document.getElementById('sections-drag-list'), 'sections');
  document.getElementById('new-section-btn').addEventListener('click', () => openSectionFormModal(null));

  el.querySelectorAll('[data-toggle-sec]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sec = state.data.sections.find((x) => x.id === btn.dataset.toggleSec);
      if (!sec) return;
      try {
        const updated = await api(`/api/admin/sections/${encodeURIComponent(sec.id)}`, {
          method: 'PUT',
          body: { ...sec, visible: sec.visible === false }
        });
        Object.assign(sec, updated);
        toast(updated.visible ? 'Bölüm görünür yapıldı.' : 'Bölüm gizlendi.');
        renderSectionsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  el.querySelectorAll('[data-edit-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = state.data.sections.find((x) => x.id === btn.dataset.editSec);
      if (sec) openSectionFormModal(sec);
    });
  });

  el.querySelectorAll('[data-del-sec]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sec = state.data.sections.find((x) => x.id === btn.dataset.delSec);
      if (!sec) return;
      const ok = await askConfirm('Bölümü Sil', `“${sec.title}” özel bölümünü kalıcı olarak silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/sections/${encodeURIComponent(sec.id)}`, { method: 'DELETE' });
        state.data.sections = state.data.sections.filter((x) => x.id !== sec.id);
        toast('Özel bölüm silindi.');
        renderSectionsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function openSectionFormModal(section) {
  const isNew = !section;
  const sec = section ? JSON.parse(JSON.stringify(section)) : {
    type: 'custom_text',
    builtin: false,
    visible: true,
    anchor: '',
    eyebrow: '',
    title: '',
    description: '',
    body: '',
    image: '',
    buttonLabel: '',
    buttonUrl: '',
    secondaryLabel: '',
    secondaryUrl: '',
    items: []
  };

  let draftItems = Array.isArray(sec.items) ? sec.items : [];

  function buildTypeSpecificHtml(type) {
    if (sec.builtin) {
      return '<div style="padding:12px;border-radius:10px;background:var(--bg-hover);font-size:0.84rem;color:var(--text-secondary);">Bu yerleşik bir bölümdür. Başlık, üst etiket, açıklama ve görünürlük ayarlarını buradan güncelleyebilirsiniz. İçerik öğelerini (projeler, hizmetler vb.) ilgili sol menü sekmelerinden yönetebilirsiniz.</div>';
    }
    if (type === 'custom_text') {
      return `
        <div class="field">
          <label for="m-sec-body">İçerik Metni</label>
          <textarea id="m-sec-body" style="min-height:120px;">${escapeHtml(sec.body || '')}</textarea>
        </div>
        <div class="field">
          <label>Görsel (isteğe bağlı)</label>
          <div class="upload-box">
            <img src="${escapeHtml(safeUrl(sec.image) || '/assets/project-1.svg')}" alt="" class="upload-preview" id="m-sec-img-prev">
            <div style="flex:1;min-width:0;">
              <input id="m-sec-image" value="${escapeHtml(sec.image || '')}" placeholder="Görsel URL veya yükleyin" style="margin-bottom:8px;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Görsel Yükle
                <input type="file" id="m-sec-img-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
              </label>
            </div>
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="m-sec-btnlbl">Buton Metni (isteğe bağlı)</label>
            <input id="m-sec-btnlbl" value="${escapeHtml(sec.buttonLabel || '')}" placeholder="Detaylı Bilgi">
          </div>
          <div class="field">
            <label for="m-sec-btnurl">Buton Bağlantısı</label>
            <input id="m-sec-btnurl" value="${escapeHtml(sec.buttonUrl || '')}" placeholder="#iletisim veya https://...">
          </div>
        </div>
      `;
    }
    if (type === 'custom_cta') {
      return `
        <div class="form-row">
          <div class="field">
            <label for="m-sec-btnlbl">Birincil Buton Metni</label>
            <input id="m-sec-btnlbl" value="${escapeHtml(sec.buttonLabel || '')}" placeholder="Hemen Başlayalım">
          </div>
          <div class="field">
            <label for="m-sec-btnurl">Birincil Buton URL</label>
            <input id="m-sec-btnurl" value="${escapeHtml(sec.buttonUrl || '')}" placeholder="#iletisim">
          </div>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="m-sec-secbtnlbl">İkincil Buton Metni (isteğe bağlı)</label>
            <input id="m-sec-secbtnlbl" value="${escapeHtml(sec.secondaryLabel || '')}">
          </div>
          <div class="field">
            <label for="m-sec-secbtnurl">İkincil Buton URL</label>
            <input id="m-sec-secbtnurl" value="${escapeHtml(sec.secondaryUrl || '')}">
          </div>
        </div>
      `;
    }
    if (type === 'custom_cards') {
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <label style="font-size:0.85rem;font-weight:700;">Kartlar</label>
          <button type="button" class="btn btn-secondary btn-sm" id="add-card-item-btn">+ Kart Ekle</button>
        </div>
        <div id="sec-items-editor" class="repeater-list"></div>
      `;
    }
    if (type === 'custom_faq') {
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <label style="font-size:0.85rem;font-weight:700;">Soru &amp; Cevaplar</label>
          <button type="button" class="btn btn-secondary btn-sm" id="add-faq-item-btn">+ Soru Ekle</button>
        </div>
        <div id="sec-items-editor" class="repeater-list"></div>
      `;
    }
    return '';
  }

  openEditorModal(
    isNew ? 'Yeni Özel Bölüm Ekle' : `Bölümü Düzenle (${SECTION_TYPE_LABELS[sec.type] || sec.type})`,
    `
      ${isNew ? `
        <div class="field">
          <label for="m-sec-type">Bölüm Türü</label>
          <select id="m-sec-type">
            <option value="custom_text" ${sec.type === 'custom_text' ? 'selected' : ''}>Metin + Görsel</option>
            <option value="custom_cards" ${sec.type === 'custom_cards' ? 'selected' : ''}>Kart Izgarası (Blog, Ekip, Ödül, Süreç vb.)</option>
            <option value="custom_faq" ${sec.type === 'custom_faq' ? 'selected' : ''}>Sık Sorulan Sorular (SSS)</option>
            <option value="custom_cta" ${sec.type === 'custom_cta' ? 'selected' : ''}>Çağrı Bandı (CTA Banner)</option>
          </select>
        </div>
      ` : ''}
      <div class="form-row">
        <div class="field">
          <label for="m-sec-title">Bölüm Başlığı *</label>
          <input id="m-sec-title" required value="${escapeHtml(sec.title)}">
        </div>
        <div class="field">
          <label for="m-sec-anchor">Bağlantı Kimliği (Anchor)</label>
          <input id="m-sec-anchor" value="${escapeHtml(sec.anchor)}" placeholder="orn: sss">
          <small>Menüde <code>#kimlik</code> olarak kullanabilirsiniz.</small>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-sec-eyebrow">Üst Küçük Etiket (TR)</label>
          <input id="m-sec-eyebrow" value="${escapeHtml(sec.eyebrow || '')}" placeholder="Örn: Merak Edilenler">
        </div>
        <div class="field">
          <label for="m-sec-eyebrow-en">Üst Etiket (EN)</label>
          <input id="m-sec-eyebrow-en" value="${escapeHtml(sec.eyebrowEn || '')}" placeholder="Optional">
        </div>
      </div>
      <div class="field">
        <label for="m-sec-title-en">Bölüm Başlığı (EN — isteğe bağlı)</label>
        <input id="m-sec-title-en" value="${escapeHtml(sec.titleEn || '')}">
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-sec-desc">Kısa Açıklama (TR)</label>
          <textarea id="m-sec-desc" style="min-height:66px;">${escapeHtml(sec.description || '')}</textarea>
        </div>
        <div class="field">
          <label for="m-sec-desc-en">Kısa Açıklama (EN)</label>
          <textarea id="m-sec-desc-en" style="min-height:66px;">${escapeHtml(sec.descriptionEn || '')}</textarea>
        </div>
      </div>
      <label class="checkbox-row" style="margin-bottom:16px;">
        <input type="checkbox" id="m-sec-visible" ${sec.visible !== false ? 'checked' : ''}>
        Bu bölümü sitede göster
      </label>
      <div id="m-sec-specific">${buildTypeSpecificHtml(sec.type)}</div>
    `,
    async () => {
      const activeType = isNew ? document.getElementById('m-sec-type').value : sec.type;
      const payload = {
        type: activeType,
        title: document.getElementById('m-sec-title').value.trim(),
        titleEn: document.getElementById('m-sec-title-en').value.trim(),
        anchor: document.getElementById('m-sec-anchor').value.trim(),
        eyebrow: document.getElementById('m-sec-eyebrow').value.trim(),
        eyebrowEn: document.getElementById('m-sec-eyebrow-en').value.trim(),
        description: document.getElementById('m-sec-desc').value.trim(),
        descriptionEn: document.getElementById('m-sec-desc-en').value.trim(),
        visible: document.getElementById('m-sec-visible').checked
      };

      if (!sec.builtin) {
        if (activeType === 'custom_text') {
          payload.body = document.getElementById('m-sec-body').value.trim();
          payload.image = document.getElementById('m-sec-image').value.trim();
          payload.buttonLabel = document.getElementById('m-sec-btnlbl').value.trim();
          payload.buttonUrl = document.getElementById('m-sec-btnurl').value.trim();
        } else if (activeType === 'custom_cta') {
          payload.buttonLabel = document.getElementById('m-sec-btnlbl').value.trim();
          payload.buttonUrl = document.getElementById('m-sec-btnurl').value.trim();
          payload.secondaryLabel = document.getElementById('m-sec-secbtnlbl').value.trim();
          payload.secondaryUrl = document.getElementById('m-sec-secbtnurl').value.trim();
        } else if (activeType === 'custom_cards' || activeType === 'custom_faq') {
          payload.items = draftItems;
        }
      }

      if (isNew) {
        const created = await api('/api/admin/sections', { method: 'POST', body: payload });
        state.data.sections.push(created);
        toast('Yeni özel bölüm eklendi.');
      } else {
        const updated = await api(`/api/admin/sections/${encodeURIComponent(sec.id)}`, {
          method: 'PUT',
          body: payload
        });
        const idx = state.data.sections.findIndex((x) => x.id === sec.id);
        if (idx !== -1) state.data.sections[idx] = updated;
        if (updated.builtin && updated.type === 'about') {
          state.data.settings.about.heading = updated.title;
        }
        toast('Bölüm güncellendi.');
      }
      closeEditorModal();
      renderSection();
    },
    'Kaydet',
    true
  );

  function bindSpecificHandlers(type) {
    if (type === 'custom_text') {
      const imgInput = document.getElementById('m-sec-image');
      const imgPrev = document.getElementById('m-sec-img-prev');
      const fileInput = document.getElementById('m-sec-img-file');
      imgInput?.addEventListener('input', () => {
        const u = safeUrl(imgInput.value);
        if (u) imgPrev.src = u;
      });
      fileInput?.addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const url = await uploadImageFile(f);
          imgInput.value = url;
          imgPrev.src = url;
          toast('Görsel yüklendi.');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    if (type === 'custom_cards') {
      const renderCards = () => {
        const holder = document.getElementById('sec-items-editor');
        if (!holder) return;
        holder.innerHTML = draftItems.length
          ? draftItems.map((c, idx) => `
              <div class="dynamic-row">
                <div class="dynamic-row-top">
                  <strong style="font-size:0.84rem;">Kart #${idx + 1}</strong>
                  <button type="button" class="icon-btn danger" data-del-item="${idx}">✕</button>
                </div>
                <div class="form-row">
                  <input class="input" data-c-field="${idx}:title" value="${escapeHtml(c.title || '')}" placeholder="Başlık *">
                  <input class="input" data-c-field="${idx}:subtitle" value="${escapeHtml(c.subtitle || '')}" placeholder="Üst etiket (opsiyonel)">
                </div>
                <textarea class="textarea" data-c-field="${idx}:text" placeholder="Açıklama" style="min-height:60px;">${escapeHtml(c.text || '')}</textarea>
                <div class="form-row">
                  <input class="input" data-c-field="${idx}:image" value="${escapeHtml(c.image || '')}" placeholder="Görsel URL (opsiyonel)">
                  <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                    Görsel Yükle
                    <input type="file" data-c-upload="${idx}" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
                  </label>
                </div>
                <div class="form-row">
                  <input class="input" data-c-field="${idx}:urlLabel" value="${escapeHtml(c.urlLabel || '')}" placeholder="Link yazısı">
                  <input class="input" data-c-field="${idx}:url" value="${escapeHtml(c.url || '')}" placeholder="https:// veya #...">
                </div>
              </div>
            `).join('')
          : '<div style="color:var(--text-muted);font-size:0.85rem;">Henüz kart eklenmedi.</div>';

        holder.querySelectorAll('[data-c-field]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const [i, field] = inp.dataset.cField.split(':');
            draftItems[Number(i)][field] = inp.value;
          });
        });
        holder.querySelectorAll('[data-c-upload]').forEach((inp) => {
          inp.addEventListener('change', async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const url = await uploadImageFile(file);
              draftItems[Number(inp.dataset.cUpload)].image = url;
              toast('Kart görseli yüklendi.');
              renderCards();
            } catch (err) {
              toast(err.message, 'error');
            }
          });
        });
        holder.querySelectorAll('[data-del-item]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draftItems.splice(Number(btn.dataset.delItem), 1);
            renderCards();
          });
        });
      };
      renderCards();
      document.getElementById('add-card-item-btn')?.addEventListener('click', () => {
        draftItems.push({ id: tempId('crd'), title: '', subtitle: '', text: '', image: '', url: '', urlLabel: '' });
        renderCards();
      });
    }

    if (type === 'custom_faq') {
      const renderFaq = () => {
        const holder = document.getElementById('sec-items-editor');
        if (!holder) return;
        holder.innerHTML = draftItems.length
          ? draftItems.map((f, idx) => `
              <div class="dynamic-row">
                <div class="dynamic-row-top">
                  <strong style="font-size:0.84rem;">Soru #${idx + 1}</strong>
                  <button type="button" class="icon-btn danger" data-del-item="${idx}">✕</button>
                </div>
                <input class="input" data-f-field="${idx}:question" value="${escapeHtml(f.question || '')}" placeholder="Soru *">
                <textarea class="textarea" data-f-field="${idx}:answer" placeholder="Cevap" style="min-height:68px;">${escapeHtml(f.answer || '')}</textarea>
              </div>
            `).join('')
          : '<div style="color:var(--text-muted);font-size:0.85rem;">Henüz soru eklenmedi.</div>';

        holder.querySelectorAll('[data-f-field]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const [i, field] = inp.dataset.fField.split(':');
            draftItems[Number(i)][field] = inp.value;
          });
        });
        holder.querySelectorAll('[data-del-item]').forEach((btn) => {
          btn.addEventListener('click', () => {
            draftItems.splice(Number(btn.dataset.delItem), 1);
            renderFaq();
          });
        });
      };
      renderFaq();
      document.getElementById('add-faq-item-btn')?.addEventListener('click', () => {
        draftItems.push({ id: tempId('faq'), question: '', answer: '' });
        renderFaq();
      });
    }
  }

  bindSpecificHandlers(sec.type);

  if (isNew) {
    document.getElementById('m-sec-type').addEventListener('change', (e) => {
      draftItems = [];
      const nextType = e.target.value;
      document.getElementById('m-sec-specific').innerHTML = buildTypeSpecificHtml(nextType);
      bindSpecificHandlers(nextType);
    });
  }
}

/* ==================== NAVIGATION, SOCIAL & FOOTER ==================== */
function renderNavigationAdmin(el) {
  const s = state.data.settings;
  let draftNav = (s.navLinks || []).map((x) => ({ ...x }));
  let draftSocial = (s.socialLinks || []).map((x) => ({ ...x }));
  let draftFooterLinks = (s.footer?.links || []).map((x) => ({ ...x }));

  el.innerHTML = `
    <form id="nav-settings-form">
      <div class="settings-grid">
        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>Üst Menü Bağlantıları &amp; CTA Butonu</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-nav-btn">+ Menü Linki Ekle</button>
          </div>
          <div id="nav-links-editor" class="repeater-list"></div>
          <hr style="border:none;border-top:1px solid var(--border);margin:16px 0;">
          <label class="checkbox-row" style="margin-bottom:12px;">
            <input type="checkbox" id="hdr-show-cta" ${s.header?.showCta !== false ? 'checked' : ''}>
            Üst menüde vurgu (CTA) butonunu göster
          </label>
          <div class="form-row">
            <div class="field" style="margin-bottom:0;">
              <label for="hdr-cta-label">Buton Yazısı</label>
              <input id="hdr-cta-label" value="${escapeHtml(s.header?.ctaLabel || 'Teklif Al')}">
            </div>
            <div class="field" style="margin-bottom:0;">
              <label for="hdr-cta-url">Buton Bağlantısı</label>
              <input id="hdr-cta-url" value="${escapeHtml(s.header?.ctaUrl || '#iletisim')}">
            </div>
          </div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>Sosyal Medya &amp; Dış Bağlantılar</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-soc-btn">+ Sosyal Bağlantı Ekle</button>
          </div>
          <div id="social-links-editor" class="repeater-list"></div>
        </div>

        <div class="panel-card settings-span-2">
          <div class="panel-card-header">
            <h3>Altbilgi (Footer)</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="add-ft-btn">+ Altbilgi Linki Ekle</button>
          </div>
          <div class="field">
            <label for="ft-text">Altbilgi Telif Metni</label>
            <input id="ft-text" value="${escapeHtml(s.footer?.text || '')}">
          </div>
          <label class="checkbox-row" style="margin-bottom:16px;">
            <input type="checkbox" id="ft-show-portal" ${s.footer?.showPortalLink !== false ? 'checked' : ''}>
            Altbilgide “Yönetim Portalı” bağlantısını göster
          </label>
          <div id="footer-links-editor" class="repeater-list"></div>
        </div>
      </div>

      <div class="sticky-save-bar">
        <span style="color:var(--text-secondary);font-size:0.88rem;">Menü, sosyal medya ve altbilgi değişiklikleri kaydedildiğinde anında yansır.</span>
        <button type="submit" class="btn btn-primary">Tümünü Kaydet</button>
      </div>
    </form>
  `;

  function renderLinkList(targetId, arr, labelPrefix) {
    const holder = document.getElementById(targetId);
    holder.innerHTML = arr.length
      ? arr.map((item, idx) => `
          <div class="list-row">
            <div style="display:flex;gap:4px;">
              <button type="button" class="icon-btn" data-arr-move="${targetId}:${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button type="button" class="icon-btn" data-arr-move="${targetId}:${idx}:1" ${idx === arr.length - 1 ? 'disabled' : ''}>↓</button>
            </div>
            <div class="form-row-3" style="flex:1;margin:0;align-items:center;">
              <input class="input" data-arr-inp="${targetId}:${idx}:label" value="${escapeHtml(item.label || '')}" placeholder="${labelPrefix} yazısı">
              <input class="input" data-arr-inp="${targetId}:${idx}:url" value="${escapeHtml(item.url || '')}" placeholder="#bolum veya https://...">
              <label class="checkbox-row" style="font-size:0.82rem;">
                <input type="checkbox" data-arr-chk="${targetId}:${idx}:newTab" ${item.newTab ? 'checked' : ''}>
                Yeni sekme
              </label>
            </div>
            <button type="button" class="icon-btn danger" data-arr-del="${targetId}:${idx}" title="Sil">✕</button>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:0.85rem;">Henüz bağlantı eklenmedi.</div>';

    holder.querySelectorAll('[data-arr-inp]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const [, idx, field] = inp.dataset.arrInp.split(':');
        arr[Number(idx)][field] = inp.value;
      });
    });
    holder.querySelectorAll('[data-arr-chk]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const [, idx, field] = inp.dataset.arrChk.split(':');
        arr[Number(idx)][field] = inp.checked;
      });
    });
    holder.querySelectorAll('[data-arr-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [, idxStr, deltaStr] = btn.dataset.arrMove.split(':');
        const idx = Number(idxStr);
        const target = idx + Number(deltaStr);
        if (target < 0 || target >= arr.length) return;
        const [m] = arr.splice(idx, 1);
        arr.splice(target, 0, m);
        renderLinkList(targetId, arr, labelPrefix);
      });
    });
    holder.querySelectorAll('[data-arr-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [, idx] = btn.dataset.arrDel.split(':');
        arr.splice(Number(idx), 1);
        renderLinkList(targetId, arr, labelPrefix);
      });
    });
  }

  function renderSocialList() {
    const holder = document.getElementById('social-links-editor');
    holder.innerHTML = draftSocial.length
      ? draftSocial.map((item, idx) => `
          <div class="list-row">
            <div style="display:flex;gap:4px;">
              <button type="button" class="icon-btn" data-soc-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button type="button" class="icon-btn" data-soc-move="${idx}:1" ${idx === draftSocial.length - 1 ? 'disabled' : ''}>↓</button>
            </div>
            <div class="form-row-3" style="flex:1;margin:0;">
              <select class="select" data-soc-field="${idx}:platform">
                ${SOCIAL_PLATFORMS.map((p) => `<option value="${p.id}" ${item.platform === p.id ? 'selected' : ''}>${p.label}</option>`).join('')}
              </select>
              <input class="input" data-soc-field="${idx}:label" value="${escapeHtml(item.label || '')}" placeholder="Etiket">
              <input class="input" data-soc-field="${idx}:url" value="${escapeHtml(item.url || '')}" placeholder="https://... veya mailto:...">
            </div>
            <button type="button" class="icon-btn danger" data-soc-del="${idx}" title="Sil">✕</button>
          </div>
        `).join('')
      : '<div style="color:var(--text-muted);font-size:0.85rem;">Henüz sosyal medya bağlantısı eklenmedi.</div>';

    holder.querySelectorAll('[data-soc-field]').forEach((inp) => {
      const handler = () => {
        const [i, field] = inp.dataset.socField.split(':');
        draftSocial[Number(i)][field] = inp.value;
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
    });
    holder.querySelectorAll('[data-soc-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idxStr, deltaStr] = btn.dataset.socMove.split(':');
        const idx = Number(idxStr);
        const target = idx + Number(deltaStr);
        if (target < 0 || target >= draftSocial.length) return;
        const [m] = draftSocial.splice(idx, 1);
        draftSocial.splice(target, 0, m);
        renderSocialList();
      });
    });
    holder.querySelectorAll('[data-soc-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftSocial.splice(Number(btn.dataset.socDel), 1);
        renderSocialList();
      });
    });
  }

  renderLinkList('nav-links-editor', draftNav, 'Menü');
  renderSocialList();
  renderLinkList('footer-links-editor', draftFooterLinks, 'Altbilgi');

  document.getElementById('add-nav-btn').addEventListener('click', () => {
    draftNav.push({ id: tempId('nav'), label: '', url: '#', newTab: false });
    renderLinkList('nav-links-editor', draftNav, 'Menü');
  });
  document.getElementById('add-soc-btn').addEventListener('click', () => {
    draftSocial.push({ id: tempId('soc'), platform: 'globe', label: 'Web Sitesi', url: 'https://' });
    renderSocialList();
  });
  document.getElementById('add-ft-btn').addEventListener('click', () => {
    draftFooterLinks.push({ id: tempId('ft'), label: '', url: '#', newTab: false });
    renderLinkList('footer-links-editor', draftFooterLinks, 'Altbilgi');
  });

  document.getElementById('nav-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      ...state.data.settings,
      header: {
        showCta: document.getElementById('hdr-show-cta').checked,
        ctaLabel: document.getElementById('hdr-cta-label').value.trim(),
        ctaUrl: document.getElementById('hdr-cta-url').value.trim()
      },
      navLinks: draftNav.filter((x) => x.label.trim() && x.url.trim()),
      socialLinks: draftSocial.filter((x) => x.url.trim()),
      footer: {
        text: document.getElementById('ft-text').value.trim(),
        showPortalLink: document.getElementById('ft-show-portal').checked,
        links: draftFooterLinks.filter((x) => x.label.trim() && x.url.trim())
      }
    };
    try {
      const updated = await api('/api/admin/settings', { method: 'PUT', body: payload });
      state.data.settings = updated;
      toast('Menü, sosyal bağlantılar ve altbilgi kaydedildi.');
      renderNavigationAdmin(el);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== PROJECTS ==================== */
function renderProjectsAdmin(el) {
  const q = state.projectSearch.trim().toLowerCase();
  const isFiltered = Boolean(q) || state.projectStatusFilter !== 'all';
  const filtered = state.data.projects.filter((p) => {
    const matchStatus = state.projectStatusFilter === 'all' || p.status === state.projectStatusFilter;
    const matchText = !q || `${p.title} ${p.category} ${p.client} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q);
    return matchStatus && matchText;
  });

  el.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-filters">
        <input class="input" id="prj-search" placeholder="Proje ara…" value="${escapeHtml(state.projectSearch)}" style="width:240px;">
        <select class="select" id="prj-filter" style="width:160px;">
          <option value="all" ${state.projectStatusFilter === 'all' ? 'selected' : ''}>Tüm durumlar</option>
          <option value="published" ${state.projectStatusFilter === 'published' ? 'selected' : ''}>Yayında</option>
          <option value="draft" ${state.projectStatusFilter === 'draft' ? 'selected' : ''}>Taslak</option>
        </select>
      </div>
      <button type="button" class="btn btn-primary" id="new-project-btn">+ Yeni Proje</button>
    </div>

    <div class="admin-projects-grid">
      ${filtered.length ? filtered.map((p, idx) => `
        <article class="admin-project-card">
          <div class="admin-project-cover">
            <img src="${escapeHtml(safeUrl(p.coverImage) || '/assets/project-1.svg')}" alt="${escapeHtml(p.title)}">
            <div class="admin-project-badges">
              <span class="status-badge ${escapeHtml(p.status)}">${p.status === 'published' ? 'Yayında' : 'Taslak'}</span>
              ${p.featured ? '<span class="status-badge new">★ Öne Çıkan</span>' : ''}
            </div>
          </div>
          <div class="admin-project-body">
            <div class="admin-project-meta">${escapeHtml(p.category)} · ${escapeHtml(p.year || '')}</div>
            <div class="admin-project-title">${escapeHtml(p.title)}</div>
            <p style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(p.summary || '')}</p>
            <div class="admin-project-actions">
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${isFiltered ? '' : moveButtonsHtml('projects', idx, filtered.length)}
                <button type="button" class="btn btn-secondary btn-sm" data-toggle-status="${escapeHtml(p.id)}">
                  ${p.status === 'published' ? 'Taslak' : 'Yayınla'}
                </button>
                <button type="button" class="btn btn-secondary btn-sm" data-toggle-featured="${escapeHtml(p.id)}" title="Öne çıkar">
                  ${p.featured ? '★' : '☆'}
                </button>
              </div>
              <div style="display:flex;gap:5px;">
                <button type="button" class="icon-btn" data-edit-prj="${escapeHtml(p.id)}" title="Düzenle">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
                <button type="button" class="icon-btn danger" data-del-prj="${escapeHtml(p.id)}" title="Sil">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                </button>
              </div>
            </div>
          </div>
        </article>
      `).join('') : '<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">Kriterlere uygun proje bulunamadı.</div>'}
    </div>
  `;

  bindMoveButtons(el);
  document.getElementById('prj-search').addEventListener('input', (e) => {
    state.projectSearch = e.target.value;
    renderProjectsAdmin(el);
  });
  document.getElementById('prj-filter').addEventListener('change', (e) => {
    state.projectStatusFilter = e.target.value;
    renderProjectsAdmin(el);
  });
  document.getElementById('new-project-btn').addEventListener('click', () => openProjectFormModal(null));

  el.querySelectorAll('[data-edit-prj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.data.projects.find((item) => item.id === btn.dataset.editPrj);
      if (p) openProjectFormModal(p);
    });
  });

  el.querySelectorAll('[data-del-prj]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.data.projects.find((item) => item.id === btn.dataset.delPrj);
      if (!p) return;
      const ok = await askConfirm('Projeyi Sil', `“${p.title}” projesini kalıcı olarak silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/projects/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        state.data.projects = state.data.projects.filter((item) => item.id !== p.id);
        toast('Proje silindi.');
        renderProjectsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  el.querySelectorAll('[data-toggle-status]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.data.projects.find((item) => item.id === btn.dataset.toggleStatus);
      if (!p) return;
      const nextStatus = p.status === 'published' ? 'draft' : 'published';
      try {
        const updated = await api(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
          method: 'PUT',
          body: { ...p, status: nextStatus }
        });
        Object.assign(p, updated);
        toast(nextStatus === 'published' ? 'Proje yayınlandı.' : 'Proje taslağa alındı.');
        renderProjectsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });

  el.querySelectorAll('[data-toggle-featured]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const p = state.data.projects.find((item) => item.id === btn.dataset.toggleFeatured);
      if (!p) return;
      try {
        const updated = await api(`/api/admin/projects/${encodeURIComponent(p.id)}`, {
          method: 'PUT',
          body: { ...p, featured: !p.featured }
        });
        Object.assign(p, updated);
        toast(updated.featured ? 'Proje öne çıkarıldı.' : 'Öne çıkarma kaldırıldı.');
        renderProjectsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function openProjectFormModal(project) {
  const p = project || {
    title: '',
    category: 'Web Uygulaması',
    stage: 'live',
    summary: '',
    description: '',
    challenge: '',
    solution: '',
    outcome: '',
    client: '',
    year: String(new Date().getFullYear()),
    tags: [],
    coverImage: '/assets/project-1.svg',
    gallery: [],
    liveUrl: '',
    repoUrl: '',
    featured: false,
    status: 'published'
  };
  let draftGallery = Array.isArray(p.gallery) ? [...p.gallery] : (p.coverImage ? [p.coverImage] : []);

  openEditorModal(
    project ? 'Projeyi Düzenle' : 'Yeni Proje Ekle',
    `
      <div class="form-row-3">
        <div class="field">
          <label for="m-prj-title">Proje Başlığı *</label>
          <input id="m-prj-title" required value="${escapeHtml(p.title)}">
        </div>
        <div class="field">
          <label for="m-prj-cat">Kategori</label>
          <input id="m-prj-cat" list="prj-cats" value="${escapeHtml(p.category)}">
          <datalist id="prj-cats">
            <option value="Otomasyon Sistemi">
            <option value="Web Uygulaması">
            <option value="UI/UX Tasarım">
            <option value="Marka Kimliği">
            <option value="Mobil Uygulama">
          </datalist>
        </div>
        <div class="field">
          <label for="m-prj-stage">Aşama Rozeti</label>
          <select id="m-prj-stage">
            <option value="live" ${p.stage === 'live' || !p.stage ? 'selected' : ''}>Yayında</option>
            <option value="in_progress" ${p.stage === 'in_progress' ? 'selected' : ''}>Geliştiriliyor</option>
            <option value="planned" ${p.stage === 'planned' ? 'selected' : ''}>Planlanıyor</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>Kapak Görseli</label>
        <div class="upload-box">
          <img src="${escapeHtml(safeUrl(p.coverImage) || '/assets/project-1.svg')}" alt="" class="upload-preview" id="m-prj-preview">
          <div style="flex:1;min-width:0;">
            <input id="m-prj-cover" value="${escapeHtml(p.coverImage || '')}" placeholder="/assets/project-1.svg" style="margin-bottom:8px;">
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              Görsel Yükle
              <input type="file" id="m-prj-file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
            </label>
          </div>
        </div>
      </div>
      <div class="field">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <label style="margin:0;">Galeri Görselleri (Çoklu Ekran Görüntüsü)</label>
          <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
            + Galeri Görseli Yükle
            <input type="file" id="m-prj-gallery-file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>
          </label>
        </div>
        <div id="m-prj-gallery-list" style="display:flex;gap:8px;flex-wrap:wrap;"></div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-prj-title-en">Proje Başlığı (EN)</label>
          <input id="m-prj-title-en" value="${escapeHtml(p.titleEn || '')}">
        </div>
        <div class="field">
          <label for="m-prj-cat-en">Kategori (EN)</label>
          <input id="m-prj-cat-en" value="${escapeHtml(p.categoryEn || '')}">
        </div>
      </div>
      <div class="field">
        <label for="m-prj-summary">Kısa Özet (TR)</label>
        <textarea id="m-prj-summary" style="min-height:66px;">${escapeHtml(p.summary)}</textarea>
      </div>
      <div class="field">
        <label for="m-prj-summary-en">Kısa Özet (EN)</label>
        <textarea id="m-prj-summary-en" style="min-height:58px;">${escapeHtml(p.summaryEn || '')}</textarea>
      </div>
      <div class="field">
        <label for="m-prj-desc">Detaylı Açıklama (TR)</label>
        <textarea id="m-prj-desc" style="min-height:95px;">${escapeHtml(p.description)}</textarea>
      </div>
      <div class="field">
        <label for="m-prj-desc-en">Detaylı Açıklama (EN)</label>
        <textarea id="m-prj-desc-en" style="min-height:76px;">${escapeHtml(p.descriptionEn || '')}</textarea>
      </div>
      <div class="form-row-3">
        <div class="field">
          <label for="m-prj-challenge">Sorun / İhtiyaç (TR)</label>
          <textarea id="m-prj-challenge" style="min-height:74px;">${escapeHtml(p.challenge || '')}</textarea>
        </div>
        <div class="field">
          <label for="m-prj-solution">Çözüm Yaklaşımı (TR)</label>
          <textarea id="m-prj-solution" style="min-height:74px;">${escapeHtml(p.solution || '')}</textarea>
        </div>
        <div class="field">
          <label for="m-prj-outcome">Sonuç / Kazanım (TR)</label>
          <textarea id="m-prj-outcome" style="min-height:74px;">${escapeHtml(p.outcome || '')}</textarea>
        </div>
      </div>
      <div class="form-row-3">
        <div class="field">
          <label for="m-prj-client">Müşteri</label>
          <input id="m-prj-client" value="${escapeHtml(p.client)}">
        </div>
        <div class="field">
          <label for="m-prj-year">Yıl</label>
          <input id="m-prj-year" value="${escapeHtml(p.year)}">
        </div>
        <div class="field">
          <label for="m-prj-status">Durum</label>
          <select id="m-prj-status">
            <option value="published" ${p.status === 'published' ? 'selected' : ''}>Yayında</option>
            <option value="draft" ${p.status === 'draft' ? 'selected' : ''}>Taslak</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label for="m-prj-tags">Etiketler (virgülle ayırın)</label>
        <input id="m-prj-tags" value="${escapeHtml((p.tags || []).join(', '))}" placeholder="Dashboard, UX, React">
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-prj-live">Canlı Bağlantı URL</label>
          <input id="m-prj-live" value="${escapeHtml(p.liveUrl)}" placeholder="https://...">
        </div>
        <div class="field">
          <label for="m-prj-repo">Kaynak Kod URL</label>
          <input id="m-prj-repo" value="${escapeHtml(p.repoUrl)}" placeholder="https://github.com/...">
        </div>
      </div>
      <label class="checkbox-row">
        <input type="checkbox" id="m-prj-featured" ${p.featured ? 'checked' : ''}>
        Öne çıkan proje olarak işaretle
      </label>
    `,
    async () => {
      const cover = document.getElementById('m-prj-cover').value.trim();
      const payload = {
        title: document.getElementById('m-prj-title').value.trim(),
        titleEn: document.getElementById('m-prj-title-en').value.trim(),
        category: document.getElementById('m-prj-cat').value.trim(),
        categoryEn: document.getElementById('m-prj-cat-en').value.trim(),
        stage: document.getElementById('m-prj-stage').value,
        coverImage: cover,
        gallery: draftGallery.length ? draftGallery : (cover ? [cover] : []),
        summary: document.getElementById('m-prj-summary').value.trim(),
        summaryEn: document.getElementById('m-prj-summary-en').value.trim(),
        description: document.getElementById('m-prj-desc').value.trim(),
        descriptionEn: document.getElementById('m-prj-desc-en').value.trim(),
        challenge: document.getElementById('m-prj-challenge').value.trim(),
        solution: document.getElementById('m-prj-solution').value.trim(),
        outcome: document.getElementById('m-prj-outcome').value.trim(),
        client: document.getElementById('m-prj-client').value.trim(),
        year: document.getElementById('m-prj-year').value.trim(),
        status: document.getElementById('m-prj-status').value,
        tags: document.getElementById('m-prj-tags').value,
        liveUrl: document.getElementById('m-prj-live').value.trim(),
        repoUrl: document.getElementById('m-prj-repo').value.trim(),
        featured: document.getElementById('m-prj-featured').checked
      };
      if (project) {
        const updated = await api(`/api/admin/projects/${encodeURIComponent(project.id)}`, { method: 'PUT', body: payload });
        const idx = state.data.projects.findIndex((item) => item.id === project.id);
        if (idx !== -1) state.data.projects[idx] = updated;
        toast('Proje güncellendi.');
      } else {
        const created = await api('/api/admin/projects', { method: 'POST', body: payload });
        state.data.projects.unshift(created);
        toast('Yeni proje eklendi.');
      }
      closeEditorModal();
      renderSection();
    },
    'Kaydet',
    true
  );

  function renderGalleryEditor() {
    const holder = document.getElementById('m-prj-gallery-list');
    holder.innerHTML = draftGallery.length
      ? draftGallery.map((url, idx) => `
          <div style="position:relative;width:82px;height:52px;border-radius:8px;overflow:hidden;border:1px solid var(--border);">
            <img src="${escapeHtml(safeUrl(url))}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">
            <button type="button" data-gal-rm="${idx}" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border:none;border-radius:50%;background:rgba(0,0,0,0.75);color:#fff;font-size:11px;cursor:pointer;line-height:1;">×</button>
          </div>
        `).join('')
      : '<span style="font-size:0.8rem;color:var(--text-muted);">Kapak görseli varsayılan olarak kullanılır.</span>';
    holder.querySelectorAll('[data-gal-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        draftGallery.splice(Number(btn.dataset.galRm), 1);
        renderGalleryEditor();
      });
    });
  }
  renderGalleryEditor();

  document.getElementById('m-prj-cover').addEventListener('input', (e) => {
    const u = safeUrl(e.target.value);
    if (u) document.getElementById('m-prj-preview').src = u;
  });
  document.getElementById('m-prj-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageFile(file);
      document.getElementById('m-prj-cover').value = url;
      document.getElementById('m-prj-preview').src = url;
      if (!draftGallery.includes(url)) draftGallery.unshift(url);
      renderGalleryEditor();
      toast('Kapak görseli yüklendi.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
  document.getElementById('m-prj-gallery-file').addEventListener('change', async (e) => {
    const files = [...(e.target.files || [])];
    if (!files.length) return;
    for (const file of files) {
      if (draftGallery.length >= 8) break;
      try {
        const url = await uploadImageFile(file);
        if (url && !draftGallery.includes(url)) draftGallery.push(url);
      } catch (err) {
        toast(err.message, 'error');
      }
    }
    renderGalleryEditor();
    toast('Galeri güncellendi.');
    e.target.value = '';
  });
}

/* ==================== SERVICES ==================== */
function renderServicesAdmin(el) {
  const list = state.data.services;
  el.innerHTML = `
    <div class="section-toolbar">
      <div style="color:var(--text-secondary);font-size:0.9rem;">Sitede görünen hizmet paketlerini, sırasını ve fiyat aralıklarını yönetin.</div>
      <button type="button" class="btn btn-primary" id="new-service-btn">+ Yeni Hizmet</button>
    </div>
    <div class="item-list" id="services-drag-list">
      ${list.length ? list.map((s, idx) => `
        <div class="list-row draggable-row" draggable="true" data-drag-id="${escapeHtml(s.id)}">
          <span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span>
          <div style="display:flex;gap:4px;">${moveButtonsHtml('services', idx, list.length)}</div>
          <div class="list-row-main">
            <div class="list-row-title">
              ${escapeHtml(s.title)}
              <span class="status-badge ${s.active !== false ? 'active' : 'draft'}" style="margin-left:8px;">${s.active !== false ? 'Aktif' : 'Gizli'}</span>
            </div>
            <div class="list-row-sub">${escapeHtml(s.price || 'Teklif ile')} · ${escapeHtml(s.duration || '—')} · ${(s.features || []).length} madde</div>
          </div>
          <div class="list-row-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-srv="${escapeHtml(s.id)}">Düzenle</button>
            <button type="button" class="icon-btn danger" data-del-srv="${escapeHtml(s.id)}" title="Sil">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
            </button>
          </div>
        </div>
      `).join('') : '<div class="panel-card" style="text-align:center;color:var(--text-muted);">Henüz hizmet eklenmedi.</div>'}
    </div>
  `;

  bindMoveButtons(el);
  bindDragReorder(document.getElementById('services-drag-list'), 'services');
  document.getElementById('new-service-btn').addEventListener('click', () => openServiceFormModal(null));
  el.querySelectorAll('[data-edit-srv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = state.data.services.find((item) => item.id === btn.dataset.editSrv);
      if (s) openServiceFormModal(s);
    });
  });
  el.querySelectorAll('[data-del-srv]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const s = state.data.services.find((item) => item.id === btn.dataset.delSrv);
      if (!s) return;
      const ok = await askConfirm('Hizmeti Sil', `“${s.title}” hizmetini silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/services/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
        state.data.services = state.data.services.filter((item) => item.id !== s.id);
        toast('Hizmet silindi.');
        renderServicesAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function openServiceFormModal(service) {
  const s = service || { title: '', icon: 'code', price: '', duration: '', description: '', features: [], active: true };
  openEditorModal(
    service ? 'Hizmeti Düzenle' : 'Yeni Hizmet Ekle',
    `
      <div class="form-row">
        <div class="field">
          <label for="m-srv-title">Hizmet Başlığı *</label>
          <input id="m-srv-title" required value="${escapeHtml(s.title)}">
        </div>
        <div class="field">
          <label for="m-srv-icon">İkon</label>
          <select id="m-srv-icon">
            ${ICON_OPTIONS.map((i) => `<option value="${i.id}" ${s.icon === i.id ? 'selected' : ''}>${i.label}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-srv-price">Fiyat Bilgisi</label>
          <input id="m-srv-price" value="${escapeHtml(s.price)}" placeholder="Örn: ₺25.000+">
        </div>
        <div class="field">
          <label for="m-srv-duration">Tahmini Süre</label>
          <input id="m-srv-duration" value="${escapeHtml(s.duration)}" placeholder="Örn: 2–4 hafta">
        </div>
      </div>
      <div class="field">
        <label for="m-srv-title-en">Hizmet Başlığı (EN)</label>
        <input id="m-srv-title-en" value="${escapeHtml(s.titleEn || '')}">
      </div>
      <div class="field">
        <label for="m-srv-desc">Açıklama (TR)</label>
        <textarea id="m-srv-desc" style="min-height:76px;">${escapeHtml(s.description)}</textarea>
      </div>
      <div class="field">
        <label for="m-srv-desc-en">Açıklama (EN)</label>
        <textarea id="m-srv-desc-en" style="min-height:68px;">${escapeHtml(s.descriptionEn || '')}</textarea>
      </div>
      <div class="field">
        <label for="m-srv-features">Kapsam Maddeleri (her satıra bir madde)</label>
        <textarea id="m-srv-features" style="min-height:110px;">${escapeHtml((s.features || []).join('\n'))}</textarea>
      </div>
      <label class="checkbox-row">
        <input type="checkbox" id="m-srv-active" ${s.active !== false ? 'checked' : ''}>
        Sitede aktif olarak göster
      </label>
    `,
    async () => {
      const payload = {
        title: document.getElementById('m-srv-title').value.trim(),
        titleEn: document.getElementById('m-srv-title-en').value.trim(),
        icon: document.getElementById('m-srv-icon').value,
        price: document.getElementById('m-srv-price').value.trim(),
        duration: document.getElementById('m-srv-duration').value.trim(),
        description: document.getElementById('m-srv-desc').value.trim(),
        descriptionEn: document.getElementById('m-srv-desc-en').value.trim(),
        features: document.getElementById('m-srv-features').value.split('\n').map((x) => x.trim()).filter(Boolean),
        active: document.getElementById('m-srv-active').checked
      };
      if (service) {
        const updated = await api(`/api/admin/services/${encodeURIComponent(service.id)}`, { method: 'PUT', body: payload });
        const idx = state.data.services.findIndex((item) => item.id === service.id);
        if (idx !== -1) state.data.services[idx] = updated;
        toast('Hizmet güncellendi.');
      } else {
        const created = await api('/api/admin/services', { method: 'POST', body: payload });
        state.data.services.push(created);
        toast('Yeni hizmet eklendi.');
      }
      closeEditorModal();
      renderSection();
    }
  );
}

/* ==================== SKILLS & EXPERIENCE ==================== */
function renderSkillsExperienceAdmin(el) {
  el.innerHTML = `
    <div class="subtabs">
      <button type="button" class="subtab ${state.skillsSubtab === 'skills' ? 'active' : ''}" data-subtab="skills">Yetenekler (${state.data.skills.length})</button>
      <button type="button" class="subtab ${state.skillsSubtab === 'experience' ? 'active' : ''}" data-subtab="experience">Deneyim Zaman Çizelgesi (${state.data.experience.length})</button>
    </div>
    <div id="subtab-body"></div>
  `;

  el.querySelectorAll('[data-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.skillsSubtab = btn.dataset.subtab;
      renderSkillsExperienceAdmin(el);
    });
  });

  const body = document.getElementById('subtab-body');
  if (state.skillsSubtab === 'skills') {
    const list = state.data.skills;
    body.innerHTML = `
      <div class="section-toolbar">
        <div style="color:var(--text-secondary);font-size:0.9rem;">Yetkinlik alanlarınız, sırası ve seviye yüzdeleri.</div>
        <button type="button" class="btn btn-primary" id="new-skill-btn">+ Yeni Yetenek</button>
      </div>
      <div class="item-list" id="skills-drag-list">
        ${list.map((sk, idx) => `
          <div class="list-row draggable-row" draggable="true" data-drag-id="${escapeHtml(sk.id)}">
            <span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span>
            <div style="display:flex;gap:4px;">${moveButtonsHtml('skills', idx, list.length)}</div>
            <div class="list-row-main">
              <div class="list-row-title">${escapeHtml(sk.name)}</div>
              <div class="list-row-sub">${escapeHtml(sk.category)} · %${Number(sk.level) || 0}</div>
            </div>
            <div class="list-row-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-sk="${escapeHtml(sk.id)}">Düzenle</button>
              <button type="button" class="icon-btn danger" data-del-sk="${escapeHtml(sk.id)}" title="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    bindMoveButtons(body);
    bindDragReorder(document.getElementById('skills-drag-list'), 'skills');
    document.getElementById('new-skill-btn').addEventListener('click', () => openSkillFormModal(null));
    body.querySelectorAll('[data-edit-sk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sk = state.data.skills.find((x) => x.id === btn.dataset.editSk);
        if (sk) openSkillFormModal(sk);
      });
    });
    body.querySelectorAll('[data-del-sk]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sk = state.data.skills.find((x) => x.id === btn.dataset.delSk);
        if (!sk) return;
        const ok = await askConfirm('Yeteneği Sil', `“${sk.name}” kaydını silmek istiyor musunuz?`, 'Sil');
        if (!ok) return;
        try {
          await api(`/api/admin/skills/${encodeURIComponent(sk.id)}`, { method: 'DELETE' });
          state.data.skills = state.data.skills.filter((x) => x.id !== sk.id);
          toast('Yetenek silindi.');
          renderSkillsExperienceAdmin(el);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  } else {
    const list = state.data.experience;
    body.innerHTML = `
      <div class="section-toolbar">
        <div style="color:var(--text-secondary);font-size:0.9rem;">Kariyer ve eğitim geçmişiniz.</div>
        <button type="button" class="btn btn-primary" id="new-exp-btn">+ Yeni Deneyim</button>
      </div>
      <div class="item-list" id="experience-drag-list">
        ${list.map((exp, idx) => `
          <div class="list-row draggable-row" draggable="true" data-drag-id="${escapeHtml(exp.id)}">
            <span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span>
            <div style="display:flex;gap:4px;">${moveButtonsHtml('experience', idx, list.length)}</div>
            <div class="list-row-main">
              <div class="list-row-title">${escapeHtml(exp.role)}</div>
              <div class="list-row-sub">${escapeHtml(exp.company)} · ${escapeHtml(exp.period)}</div>
            </div>
            <div class="list-row-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-edit-exp="${escapeHtml(exp.id)}">Düzenle</button>
              <button type="button" class="icon-btn danger" data-del-exp="${escapeHtml(exp.id)}" title="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    bindMoveButtons(body);
    bindDragReorder(document.getElementById('experience-drag-list'), 'experience');
    document.getElementById('new-exp-btn').addEventListener('click', () => openExperienceFormModal(null));
    body.querySelectorAll('[data-edit-exp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exp = state.data.experience.find((x) => x.id === btn.dataset.editExp);
        if (exp) openExperienceFormModal(exp);
      });
    });
    body.querySelectorAll('[data-del-exp]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const exp = state.data.experience.find((x) => x.id === btn.dataset.delExp);
        if (!exp) return;
        const ok = await askConfirm('Deneyimi Sil', `“${exp.role}” kaydını silmek istiyor musunuz?`, 'Sil');
        if (!ok) return;
        try {
          await api(`/api/admin/experience/${encodeURIComponent(exp.id)}`, { method: 'DELETE' });
          state.data.experience = state.data.experience.filter((x) => x.id !== exp.id);
          toast('Deneyim silindi.');
          renderSkillsExperienceAdmin(el);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }
}

function openSkillFormModal(skill) {
  const sk = skill || { name: '', category: 'Geliştirme', level: 85 };
  openEditorModal(
    skill ? 'Yeteneği Düzenle' : 'Yeni Yetenek Ekle',
    `
      <div class="field">
        <label for="m-sk-name">Yetenek Adı *</label>
        <input id="m-sk-name" required value="${escapeHtml(sk.name)}">
      </div>
      <div class="form-row">
        <div class="field">
          <label for="m-sk-cat">Kategori</label>
          <input id="m-sk-cat" list="sk-cats" value="${escapeHtml(sk.category)}">
          <datalist id="sk-cats">
            <option value="Tasarım">
            <option value="Geliştirme">
            <option value="Strateji">
          </datalist>
        </div>
        <div class="field">
          <label for="m-sk-level">Seviye (<span id="m-sk-level-val">${Number(sk.level) || 80}</span>%)</label>
          <input type="range" id="m-sk-level" min="10" max="100" value="${Number(sk.level) || 80}" style="padding:6px 0;">
        </div>
      </div>
    `,
    async () => {
      const payload = {
        name: document.getElementById('m-sk-name').value.trim(),
        category: document.getElementById('m-sk-cat').value.trim(),
        level: Number(document.getElementById('m-sk-level').value)
      };
      if (skill) {
        const updated = await api(`/api/admin/skills/${encodeURIComponent(skill.id)}`, { method: 'PUT', body: payload });
        const idx = state.data.skills.findIndex((x) => x.id === skill.id);
        if (idx !== -1) state.data.skills[idx] = updated;
        toast('Yetenek güncellendi.');
      } else {
        const created = await api('/api/admin/skills', { method: 'POST', body: payload });
        state.data.skills.push(created);
        toast('Yetenek eklendi.');
      }
      closeEditorModal();
      renderSection();
    }
  );
  document.getElementById('m-sk-level').addEventListener('input', (e) => {
    document.getElementById('m-sk-level-val').textContent = e.target.value;
  });
}

function openExperienceFormModal(exp) {
  const item = exp || { period: '', role: '', company: '', description: '' };
  openEditorModal(
    exp ? 'Deneyimi Düzenle' : 'Yeni Deneyim Ekle',
    `
      <div class="form-row">
        <div class="field">
          <label for="m-exp-period">Dönem</label>
          <input id="m-exp-period" value="${escapeHtml(item.period)}" placeholder="2023 — Günümüz">
        </div>
        <div class="field">
          <label for="m-exp-company">Şirket / Kurum</label>
          <input id="m-exp-company" value="${escapeHtml(item.company)}">
        </div>
      </div>
      <div class="field">
        <label for="m-exp-role">Pozisyon / Unvan *</label>
        <input id="m-exp-role" required value="${escapeHtml(item.role)}">
      </div>
      <div class="field">
        <label for="m-exp-desc">Açıklama</label>
        <textarea id="m-exp-desc" style="min-height:90px;">${escapeHtml(item.description)}</textarea>
      </div>
    `,
    async () => {
      const payload = {
        period: document.getElementById('m-exp-period').value.trim(),
        company: document.getElementById('m-exp-company').value.trim(),
        role: document.getElementById('m-exp-role').value.trim(),
        description: document.getElementById('m-exp-desc').value.trim()
      };
      if (exp) {
        const updated = await api(`/api/admin/experience/${encodeURIComponent(exp.id)}`, { method: 'PUT', body: payload });
        const idx = state.data.experience.findIndex((x) => x.id === exp.id);
        if (idx !== -1) state.data.experience[idx] = updated;
        toast('Deneyim güncellendi.');
      } else {
        const created = await api('/api/admin/experience', { method: 'POST', body: payload });
        state.data.experience.unshift(created);
        toast('Deneyim eklendi.');
      }
      closeEditorModal();
      renderSection();
    }
  );
}

/* ==================== TESTIMONIALS ==================== */
function renderTestimonialsAdmin(el) {
  const list = state.data.testimonials;
  el.innerHTML = `
    <div class="section-toolbar">
      <div style="color:var(--text-secondary);font-size:0.9rem;">Müşteri ve iş ortağı yorumlarını yönetin ve sıralayın.</div>
      <button type="button" class="btn btn-primary" id="new-tst-btn">+ Yeni Referans</button>
    </div>
    <div class="item-list" id="testimonials-drag-list">
      ${list.length ? list.map((t, idx) => `
        <div class="list-row draggable-row" draggable="true" data-drag-id="${escapeHtml(t.id)}">
          <span class="drag-handle" title="Sürükleyip sırala">⋮⋮</span>
          <div style="display:flex;gap:4px;">${moveButtonsHtml('testimonials', idx, list.length)}</div>
          <div class="list-row-main">
            <div class="list-row-title">${escapeHtml(t.author)} <span style="color:#fbbf24;margin-left:8px;">${'★'.repeat(Math.max(1, Math.min(5, Number(t.rating) || 5)))}</span></div>
            <div class="list-row-sub">${escapeHtml(t.role)} — “${escapeHtml(t.quote.slice(0, 110))}${t.quote.length > 110 ? '…' : ''}”</div>
          </div>
          <div class="list-row-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-edit-tst="${escapeHtml(t.id)}">Düzenle</button>
            <button type="button" class="icon-btn danger" data-del-tst="${escapeHtml(t.id)}" title="Sil">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
            </button>
          </div>
        </div>
      `).join('') : '<div class="panel-card" style="text-align:center;color:var(--text-muted);">Henüz referans eklenmedi.</div>'}
    </div>
  `;

  bindMoveButtons(el);
  bindDragReorder(document.getElementById('testimonials-drag-list'), 'testimonials');
  document.getElementById('new-tst-btn').addEventListener('click', () => openTestimonialFormModal(null));
  el.querySelectorAll('[data-edit-tst]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = state.data.testimonials.find((x) => x.id === btn.dataset.editTst);
      if (t) openTestimonialFormModal(t);
    });
  });
  el.querySelectorAll('[data-del-tst]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const t = state.data.testimonials.find((x) => x.id === btn.dataset.delTst);
      if (!t) return;
      const ok = await askConfirm('Referansı Sil', `${t.author} yorumunu silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/testimonials/${encodeURIComponent(t.id)}`, { method: 'DELETE' });
        state.data.testimonials = state.data.testimonials.filter((x) => x.id !== t.id);
        toast('Referans silindi.');
        renderTestimonialsAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

function openTestimonialFormModal(tst) {
  const item = tst || { author: '', role: '', quote: '', rating: 5 };
  openEditorModal(
    tst ? 'Referansı Düzenle' : 'Yeni Referans Ekle',
    `
      <div class="form-row">
        <div class="field">
          <label for="m-tst-author">Kişi Adı *</label>
          <input id="m-tst-author" required value="${escapeHtml(item.author)}">
        </div>
        <div class="field">
          <label for="m-tst-rating">Puan</label>
          <select id="m-tst-rating">
            ${[5, 4, 3, 2, 1].map((r) => `<option value="${r}" ${Number(item.rating) === r ? 'selected' : ''}>${r} Yıldız</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field">
        <label for="m-tst-role">Unvan / Şirket</label>
        <input id="m-tst-role" value="${escapeHtml(item.role)}">
      </div>
      <div class="field">
        <label for="m-tst-quote">Yorum Metni *</label>
        <textarea id="m-tst-quote" required style="min-height:110px;">${escapeHtml(item.quote)}</textarea>
      </div>
    `,
    async () => {
      const payload = {
        author: document.getElementById('m-tst-author').value.trim(),
        role: document.getElementById('m-tst-role').value.trim(),
        rating: Number(document.getElementById('m-tst-rating').value),
        quote: document.getElementById('m-tst-quote').value.trim()
      };
      if (tst) {
        const updated = await api(`/api/admin/testimonials/${encodeURIComponent(tst.id)}`, { method: 'PUT', body: payload });
        const idx = state.data.testimonials.findIndex((x) => x.id === tst.id);
        if (idx !== -1) state.data.testimonials[idx] = updated;
        toast('Referans güncellendi.');
      } else {
        const created = await api('/api/admin/testimonials', { method: 'POST', body: payload });
        state.data.testimonials.push(created);
        toast('Referans eklendi.');
      }
      closeEditorModal();
      renderSection();
    }
  );
}

/* ==================== MEDIA LIBRARY ==================== */
async function renderMediaAdmin(el) {
  let items = state.data.media || [];
  try {
    const res = await api('/api/admin/media');
    items = res.items || [];
    state.data.media = items;
  } catch {
    // keep cached media
  }

  el.innerHTML = `
    <div class="section-toolbar">
      <div style="color:var(--text-secondary);font-size:0.9rem;">Yüklenen görselleri yönetin, bağlantılarını kopyalayın veya gereksiz dosyaları silin.</div>
      <label class="btn btn-primary" style="cursor:pointer;">
        + Görsel Yükle
        <input type="file" id="media-upload-input" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
      </label>
    </div>

    <div class="media-grid">
      ${items.length ? items.map((item) => `
        <div class="media-card">
          <div class="media-thumb">
            <img src="${escapeHtml(safeUrl(item.url))}" alt="${escapeHtml(item.name)}" loading="lazy">
          </div>
          <div class="media-meta">
            <div class="media-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.76rem;color:var(--text-muted);">
              <span>${formatBytes(item.size)}</span>
              <span class="status-badge ${item.builtin ? 'draft' : 'active'}">${item.builtin ? 'Hazır' : 'Yüklendi'}</span>
            </div>
            <div class="media-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-copy-url="${escapeHtml(item.url)}" style="flex:1;">URL Kopyala</button>
              ${item.builtin ? '' : `
                <button type="button" class="icon-btn danger" data-del-media="${escapeHtml(item.name)}" title="Sil">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                </button>
              `}
            </div>
          </div>
        </div>
      `).join('') : '<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">Henüz görsel yok.</div>'}
    </div>
  `;

  document.getElementById('media-upload-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadImageFile(file);
      toast('Görsel medya kütüphanesine eklendi.');
      renderMediaAdmin(el);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });

  el.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.dataset.copyUrl;
      try {
        await navigator.clipboard.writeText(url);
        toast('Bağlantı panoya kopyalandı.');
      } catch {
        toast(`URL: ${url}`);
      }
    });
  });

  el.querySelectorAll('[data-del-media]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.delMedia;
      const ok = await askConfirm('Dosyayı Sil', `“${name}” görselini diskten silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/media/${encodeURIComponent(name)}`, { method: 'DELETE' });
        state.data.media = state.data.media.filter((x) => x.name !== name);
        toast('Görsel silindi.');
        renderMediaAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}

/* ==================== MESSAGES ==================== */
function renderMessagesAdmin(el) {
  const list = state.data.messages.filter(
    (m) => state.messageStatusFilter === 'all' || m.status === state.messageStatusFilter
  );
  if (list.length && !list.some((m) => m.id === state.selectedMessageId)) {
    state.selectedMessageId = list[0].id;
  }
  const selected = list.find((m) => m.id === state.selectedMessageId) || null;

  el.innerHTML = `
    <div class="section-toolbar">
      <div class="toolbar-filters">
        ${['all', 'new', 'read', 'replied', 'archived'].map((st) => `
          <button type="button" class="btn btn-sm ${state.messageStatusFilter === st ? 'btn-primary' : 'btn-secondary'}" data-msg-filter="${st}">
            ${st === 'all' ? 'Tümü' : MSG_STATUS_LABELS[st]}
          </button>
        `).join('')}
      </div>
      <span style="color:var(--text-muted);font-size:0.85rem;">${list.length} mesaj gösteriliyor</span>
    </div>

    <div class="inbox-layout">
      <div class="inbox-list">
        ${list.length ? list.map((m) => `
          <button type="button" class="inbox-item ${selected?.id === m.id ? 'active' : ''}" data-select-msg="${escapeHtml(m.id)}">
            <div class="inbox-item-top">
              <span class="inbox-item-name">${escapeHtml(m.name)}</span>
              <span class="status-badge ${escapeHtml(m.status)}">${escapeHtml(MSG_STATUS_LABELS[m.status] || m.status)}</span>
            </div>
            <div class="inbox-item-snippet">${escapeHtml(m.message)}</div>
            <div class="inbox-item-date">${escapeHtml(m.projectType || 'Genel')} · ${escapeHtml(formatDate(m.createdAt))}</div>
          </button>
        `).join('') : '<div class="panel-card" style="color:var(--text-muted);font-size:0.9rem;">Bu filtrede mesaj bulunmuyor.</div>'}
      </div>

      <div class="inbox-detail">
        ${selected ? `
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <h3 style="margin-bottom:4px;">${escapeHtml(selected.name)}</h3>
              <div style="color:var(--text-secondary);font-size:0.88rem;">
                <a href="mailto:${escapeHtml(selected.email)}" style="color:var(--accent);">${escapeHtml(selected.email)}</a>
                · ${escapeHtml(formatDate(selected.createdAt))}
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <a class="btn btn-primary btn-sm" href="mailto:${escapeHtml(selected.email)}?subject=${encodeURIComponent('Re: ' + (selected.projectType || 'İletişim Talebiniz'))}">E-posta ile Yanıtla</a>
              <button type="button" class="btn btn-danger btn-sm" id="del-msg-btn">Sil</button>
            </div>
          </div>

          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:0.84rem;color:var(--text-secondary);">
            <span class="status-badge draft">Tür: ${escapeHtml(selected.projectType || 'Genel')}</span>
            <span class="status-badge draft">Bütçe: ${escapeHtml(selected.budget || 'Belirtilmedi')}</span>
          </div>

          <div class="inbox-message-box">${escapeHtml(selected.message)}</div>

          <div class="form-row">
            <div class="field" style="margin-bottom:0;">
              <label for="msg-status-sel">Durum</label>
              <select id="msg-status-sel">
                ${['new', 'read', 'replied', 'archived'].map((st) => `
                  <option value="${st}" ${selected.status === st ? 'selected' : ''}>${MSG_STATUS_LABELS[st]}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <div class="field" style="margin-bottom:0;">
            <label for="msg-note-input">İç Not (Yalnızca siz görürsünüz)</label>
            <textarea id="msg-note-input" placeholder="Görüşme tarihi, teklif tutarı veya hatırlatma…">${escapeHtml(selected.note || '')}</textarea>
          </div>

          <div>
            <button type="button" class="btn btn-secondary" id="save-msg-btn">Durum ve Notu Kaydet</button>
          </div>
        ` : '<div style="color:var(--text-muted);margin:auto;">Görüntülemek için soldan bir mesaj seçin.</div>'}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-msg-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.messageStatusFilter = btn.dataset.msgFilter;
      renderMessagesAdmin(el);
    });
  });

  el.querySelectorAll('[data-select-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedMessageId = btn.dataset.selectMsg;
      renderMessagesAdmin(el);
    });
  });

  if (selected) {
    document.getElementById('save-msg-btn').addEventListener('click', async () => {
      try {
        const updated = await api(`/api/admin/messages/${encodeURIComponent(selected.id)}`, {
          method: 'PUT',
          body: {
            status: document.getElementById('msg-status-sel').value,
            note: document.getElementById('msg-note-input').value
          }
        });
        Object.assign(selected, updated);
        updateUnreadBadge();
        toast('Mesaj güncellendi.');
        renderMessagesAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('del-msg-btn').addEventListener('click', async () => {
      const ok = await askConfirm('Mesajı Sil', `${selected.name} tarafından gönderilen mesajı silmek istiyor musunuz?`, 'Sil');
      if (!ok) return;
      try {
        await api(`/api/admin/messages/${encodeURIComponent(selected.id)}`, { method: 'DELETE' });
        state.data.messages = state.data.messages.filter((m) => m.id !== selected.id);
        state.selectedMessageId = null;
        updateUnreadBadge();
        toast('Mesaj silindi.');
        renderMessagesAdmin(el);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
}

/* ==================== BACKUP & SECURITY ==================== */
function renderBackupAdmin(el) {
  const user = state.data.user;
  const isCloud = state.data.storage === 'upstash';
  el.innerHTML = `
    <div class="settings-grid">
      <div class="panel-card settings-span-2">
        <div class="panel-card-header">
          <h3>Bulut Veritabanı &amp; Kalıcılık</h3>
          <span class="status-badge ${isCloud ? 'active' : 'read'}">${isCloud ? 'Bulut Veritabanı Aktif — Upstash Redis' : 'Yerel Disk Modu'}</span>
        </div>
        ${isCloud
          ? '<p style="color:var(--text-secondary);font-size:0.9rem;">Tüm içerikleriniz, gerçek ziyaretçi istatistikleriniz, gelen mesajlar, randevular, yüklenen görseller ve PDF CV dosyalarınız <strong>Upstash Redis</strong> bulut veritabanında kalıcı olarak saklanıyor. Sunucu uyuyup yeniden başlasa bile hiçbir veri kaybolmaz.</p>'
          : '<p style="color:var(--text-secondary);font-size:0.9rem;">Şu an yerel dosya (<code>data/db.json</code>) kullanılıyor. Render ücretsiz planda verilerin %100 kalıcı olması için Render Environment ayarlarına ücretsiz <strong>Upstash Redis</strong> bilgilerinizi ekleyin: <code>UPSTASH_REDIS_REST_URL</code> ve <code>UPSTASH_REDIS_REST_TOKEN</code>.</p>'}
      </div>

      <div class="panel-card">
        <div class="panel-card-header"><h3>Portal Giriş Bilgileri</h3></div>
        ${user?.isDefault ? '<div style="margin-bottom:14px;padding:10px 12px;border-radius:10px;background:var(--warning-soft);color:var(--warning);font-size:0.84rem;">Şu an varsayılan şifre (<code>admin123</code>) kullanılıyor. Güvenliğiniz için güncellemenizi öneririz.</div>' : ''}
        <form id="credentials-form">
          <div class="field">
            <label for="cred-current">Mevcut Şifre *</label>
            <input type="password" id="cred-current" required autocomplete="current-password">
          </div>
          <div class="field">
            <label for="cred-username">Yeni Kullanıcı Adı</label>
            <input type="text" id="cred-username" required minlength="3" value="${escapeHtml(user?.username || 'admin')}">
          </div>
          <div class="field">
            <label for="cred-newpass">Yeni Şifre (isteğe bağlı, en az 6 karakter)</label>
            <input type="password" id="cred-newpass" minlength="6" autocomplete="new-password" placeholder="Değiştirmek istemiyorsanız boş bırakın">
          </div>
          <button type="submit" class="btn btn-primary">Bilgileri Güncelle</button>
        </form>
      </div>

      <div class="panel-card">
        <div class="panel-card-header"><h3>Yedekleme ve Sıfırlama</h3></div>
        <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:18px;">
          Sitenizin tüm içeriklerini (ayarlar, bölümler, menü, sosyal bağlantılar, projeler, hizmetler, yetenekler, referanslar ve mesajlar) JSON dosyası olarak yedekleyebilir veya geri yükleyebilirsiniz.
        </p>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <button type="button" class="btn btn-primary" id="export-btn">JSON Yedeği İndir</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            JSON Yedeği İçe Aktar
            <input type="file" id="import-file" accept="application/json,.json" hidden>
          </label>
          <hr style="border:none;border-top:1px solid var(--border);margin:6px 0;">
          <button type="button" class="btn btn-danger" id="reset-btn">Emre Aras Varsayılanlarına Sıfırla</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('credentials-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/auth/credentials', {
        method: 'PUT',
        body: {
          currentPassword: document.getElementById('cred-current').value,
          newUsername: document.getElementById('cred-username').value.trim(),
          newPassword: document.getElementById('cred-newpass').value
        }
      });
      state.data.user = res.user;
      toast('Giriş bilgileri güncellendi.');
      renderBackupAdmin(el);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('export-btn').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/admin/export', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('Yedek alınamadı.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `emre-aras-yedek-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('Yedek dosyası indirildi.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  document.getElementById('import-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = await askConfirm(
        'Yedeği İçe Aktar',
        'Mevcut içerikler seçtiğiniz yedek dosyasıyla değiştirilecektir (giriş bilgileriniz korunur). Devam etmek istiyor musunuz?',
        'İçe Aktar'
      );
      if (!ok) { e.target.value = ''; return; }
      const next = await api('/api/admin/import', { method: 'POST', body: parsed });
      state.data = next;
      applyPortalTheme();
      updateUnreadBadge();
      toast('Yedek başarıyla geri yüklendi.');
      renderBackupAdmin(el);
    } catch (err) {
      toast(err.message || 'Geçersiz JSON dosyası.', 'error');
    } finally {
      e.target.value = '';
    }
  });

  document.getElementById('reset-btn').addEventListener('click', async () => {
    const ok = await askConfirm(
      'Varsayılanlara Sıfırla',
      'Tüm bölümler, menüler, projeler, hizmetler ve ayarlar Emre Aras başlangıç verilerine döndürülecek (giriş şifreniz korunur). Emin misiniz?',
      'Sıfırla'
    );
    if (!ok) return;
    try {
      const next = await api('/api/admin/reset', { method: 'POST' });
      state.data = next;
      applyPortalTheme();
      updateUnreadBadge();
      toast('İçerikler Emre Aras varsayılanlarına sıfırlandı.');
      renderBackupAdmin(el);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ==================== LIVE PREVIEW ==================== */
function openPreviewModal() {
  const iframe = document.getElementById('preview-iframe');
  iframe.src = `/?preview=1&t=${Date.now()}`;
  document.getElementById('preview-modal').classList.add('open');
}

function closePreviewModal() {
  document.getElementById('preview-modal').classList.remove('open');
}

/* ==================== BOOTSTRAP ==================== */
async function loadBootstrap() {
  state.data = await api('/api/admin/bootstrap');
  showPortalApp();
}

function bindGlobalEvents() {
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.hidden = true;
    try {
      await api('/api/auth/login', {
        method: 'POST',
        body: {
          username: document.getElementById('login-username').value.trim(),
          password: document.getElementById('login-password').value
        }
      });
      await loadBootstrap();
      toast('Portala hoş geldiniz.');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    state.data = null;
    showLoginScreen(false);
  });

  document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.section));
  });

  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.getElementById('open-preview-btn').addEventListener('click', openPreviewModal);
  document.getElementById('preview-close').addEventListener('click', closePreviewModal);
  document.getElementById('preview-reload').addEventListener('click', () => {
    document.getElementById('preview-iframe').src = `/?preview=1&t=${Date.now()}`;
  });
  document.querySelectorAll('#preview-sizes .theme-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#preview-sizes .theme-option').forEach((b) => b.classList.toggle('active', b === btn));
      const iframe = document.getElementById('preview-iframe');
      iframe.classList.remove('tablet', 'mobile');
      if (btn.dataset.size === 'tablet') iframe.classList.add('tablet');
      if (btn.dataset.size === 'mobile') iframe.classList.add('mobile');
    });
  });

  document.getElementById('editor-modal-close').addEventListener('click', closeEditorModal);
  document.getElementById('editor-modal-cancel').addEventListener('click', closeEditorModal);
  document.getElementById('editor-modal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!modalSubmitHandler) return;
    const btn = document.getElementById('editor-modal-save');
    btn.disabled = true;
    try {
      await modalSubmitHandler();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('confirm-cancel').addEventListener('click', () => closeConfirm(false));
  document.getElementById('confirm-ok').addEventListener('click', () => closeConfirm(true));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeEditorModal();
      closePreviewModal();
      closeConfirm(false);
    }
  });
}

async function init() {
  bindGlobalEvents();
  try {
    const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => r.json());
    if (me.authenticated) {
      await loadBootstrap();
    } else {
      showLoginScreen(Boolean(me.isDefaultCredentials));
    }
  } catch {
    showLoginScreen(true);
  }
}

init();
