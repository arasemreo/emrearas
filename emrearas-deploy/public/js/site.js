import { initCodeBackdrop, initInteractiveCards, initHeroStudio } from './fx.js';
import {
  runIntroCurtain,
  buildNowSection,
  buildBeforeAfterSection,
  bindBeforeAfterSlider,
  buildMilestonesSection,
  bindMilestonesTrack,
  buildGuestbookSection,
  bindGuestbookForm,
  initAssistantWidget
} from './studio-widgets.js';

const params = new URLSearchParams(window.location.search);
const isPreview = params.get('preview') === '1';

let siteData = null;
let currentLang = 'tr';
let activeCategory = 'Tümü';
let activeBlogCategory = 'Tümü';
let selectedBookingDate = '';
let selectedBookingSlot = '';
let currentOpenPost = null;
let currentGallery = [];
let currentGalleryIdx = 0;

const STAGE_LABELS = {
  tr: { live: 'Yayında', in_progress: 'Geliştiriliyor', planned: 'Planlanıyor' },
  en: { live: 'Live', in_progress: 'In Progress', planned: 'Planned' }
};

const SCOPE_OPTIONS = [
  { id: 'web', tr: 'Web Sitesi / Vitrin', en: 'Website / Showcase', minW: 1, maxW: 2, type: 'Web Geliştirme' },
  { id: 'portal', tr: 'Yönetim Portalı (CMS)', en: 'Admin CMS Portal', minW: 1, maxW: 2, type: 'Web Geliştirme' },
  { id: 'automation', tr: 'Otomasyon / Planlama Sistemi', en: 'Automation / Scheduling', minW: 2, maxW: 3, type: 'Web Geliştirme' },
  { id: 'i18n', tr: 'Çift Dil (TR / EN)', en: 'Bilingual (TR / EN)', minW: 0.5, maxW: 1, type: 'Web Geliştirme' },
  { id: 'notify', tr: 'Telegram / WhatsApp Bildirim', en: 'Telegram / WhatsApp Alerts', minW: 0.5, maxW: 1, type: 'Teknik Danışmanlık' },
  { id: 'mobile', tr: 'iPhone Mobil Yönetim (/app)', en: 'iPhone Companion App (/app)', minW: 1, maxW: 1.5, type: 'Web Geliştirme' }
];

const UI_STRINGS = {
  tr: {
    all: 'Tümü',
    featured: '★ Öne Çıkan',
    client: 'Müşteri',
    year: 'Yıl',
    category: 'Kategori',
    liveBtn: 'Canlı İncele',
    repoBtn: 'Kaynak Kod',
    noProjects: 'Bu kategoride henüz yayınlanmış proje bulunmuyor.',
    noServices: 'Şu an aktif hizmet listelenmiyor.',
    noPosts: 'Bu kategoride henüz yazı bulunmuyor.',
    minRead: 'dk okuma',
    views: 'okuma',
    copyLink: 'Bağlantıyı Kopyala',
    copied: 'Bağlantı kopyalandı!',
    email: 'E-posta',
    phone: 'Telefon',
    location: 'Konum',
    nameLabel: 'Ad Soyad *',
    namePh: 'Adınız Soyadınız',
    emailLabel: 'E-posta *',
    emailPh: 'ornek@alanadi.com',
    typeLabel: 'Proje Türü',
    budgetLabel: 'Tahmini Bütçe',
    msgLabel: 'Proje Detayları *',
    msgPh: 'Hedefinizden, zaman planınızdan veya aklınızdaki örneklerden kısaca bahsedin…',
    sending: 'Gönderiliyor…',
    portalLink: 'Yönetim Portalı',
    editPill: 'Portalda Düzenle',
    pickDate: '1. Gün Seçin',
    pickSlot: '2. Saat Seçin',
    meetingType: 'Görüşme Türü',
    notesLabel: 'Kısa Not (isteğe bağlı)',
    notesPh: 'Görüşmede ele almak istediğiniz konular…',
    bookBtn: 'Randevu Talep Et',
    bookingLoading: 'Müsaitlik yükleniyor…',
    noSlots: 'Seçilen gün için uygun saat yok.',
    bookingOk: 'Randevu talebiniz alındı! Onay sonrası e-posta ile bilgilendirileceksiniz.',
    pickDateAndSlot: 'Lütfen bir gün ve saat dilimi seçin.',
    challenge: 'Sorun / İhtiyaç',
    solution: 'Çözüm Yaklaşımı',
    outcome: 'Sonuç / Kazanım',
    calcTitle: 'Hızlı Proje Kapsam Hesaplayıcı',
    calcSub: 'İhtiyacınız olan modülleri işaretleyin; tahmini süreyi görüp formu tek tıkla doldurun.',
    calcEst: 'Tahmini süre:',
    calcWeeks: 'hafta',
    calcApply: 'Bu Kapsamla Formu Doldur',
    calcPickOne: 'En az bir modül seçerek tahmini süre görebilirsiniz.'
  },
  en: {
    all: 'All',
    featured: '★ Featured',
    client: 'Client',
    year: 'Year',
    category: 'Category',
    liveBtn: 'Live Demo',
    repoBtn: 'Source Code',
    noProjects: 'No published projects in this category yet.',
    noServices: 'No active services listed right now.',
    noPosts: 'No articles in this category yet.',
    minRead: 'min read',
    views: 'reads',
    copyLink: 'Copy Link',
    copied: 'Link copied!',
    email: 'Email',
    phone: 'Phone',
    location: 'Location',
    nameLabel: 'Full Name *',
    namePh: 'Your Name',
    emailLabel: 'Email *',
    emailPh: 'you@domain.com',
    typeLabel: 'Project Type',
    budgetLabel: 'Estimated Budget',
    msgLabel: 'Project Details *',
    msgPh: 'Tell me briefly about your goals, timeline, or examples…',
    sending: 'Sending…',
    portalLink: 'Admin Portal',
    editPill: 'Edit in Portal',
    pickDate: '1. Choose a Day',
    pickSlot: '2. Choose a Time',
    meetingType: 'Meeting Type',
    notesLabel: 'Short Note (optional)',
    notesPh: 'Topics you would like to cover…',
    bookBtn: 'Request Booking',
    bookingLoading: 'Checking availability…',
    noSlots: 'No available time slots for this day.',
    bookingOk: 'Booking request received! You will be contacted once confirmed.',
    pickDateAndSlot: 'Please select both a date and a time slot.',
    challenge: 'Challenge',
    solution: 'Solution',
    outcome: 'Outcome',
    calcTitle: 'Quick Project Scope Calculator',
    calcSub: 'Select the modules you need to estimate duration and prefill the contact form.',
    calcEst: 'Estimated timeline:',
    calcWeeks: 'weeks',
    calcApply: 'Prefill Form with Scope',
    calcPickOne: 'Select at least one module to see an estimate.'
  }
};

const SERVICE_ICONS = {
  code: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  palette: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
  compass: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  layers: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  rocket: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/></svg>',
  smartphone: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
  sparkles: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/></svg>',
  shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
};

const SOCIAL_ICONS = {
  github: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.16c-3.22.7-3.9-1.38-3.9-1.38-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.57-.29-5.27-1.28-5.27-5.7 0-1.26.45-2.3 1.19-3.11-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.17 1.19a11 11 0 0 1 5.77 0c2.2-1.5 3.16-1.19 3.16-1.19.63 1.59.23 2.77.11 3.06.74.81 1.19 1.85 1.19 3.11 0 4.43-2.71 5.4-5.29 5.69.41.36.78 1.06.78 2.14v3.17c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .5Z"/></svg>',
  linkedin: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75ZM9.5 9.75h3.8v1.54h.05c.53-.96 1.82-1.97 3.75-1.97 4.01 0 4.75 2.52 4.75 5.8V21h-4v-5.2c0-1.24-.02-2.83-1.8-2.83-1.8 0-2.08 1.35-2.08 2.74V21h-4V9.75Z"/></svg>',
  instagram: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  x: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.26l-4.9-6.41L6.42 22H3.3l7.24-8.28L2.8 2h6.42l4.43 5.86L18.9 2Zm-1.1 18h1.73L8.27 3.88H6.42L17.8 20Z"/></svg>',
  behance: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M7.5 9h3a1.5 1.5 0 0 1 0 3h-3V9Zm0 3h3.3a1.65 1.65 0 0 1 0 3.3H7.5V12ZM14 10h3.5M14 13.5h4"/></svg>',
  youtube: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none"/></svg>',
  dribbble: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/></svg>',
  globe: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  mail: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/></svg>'
};

function t(key) {
  return UI_STRINGS[currentLang]?.[key] || UI_STRINGS.tr[key] || key;
}

function pick(trVal, enVal) {
  if (currentLang === 'en' && enVal && String(enVal).trim()) return enVal;
  return trVal ?? '';
}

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

function hexToRgb(hex) {
  const m = String(hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  return { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) };
}

function darkenHex(hex, amount = 0.16) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const f = 1 - amount;
  const toH = (v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
  return `#${toH(rgb.r)}${toH(rgb.g)}${toH(rgb.b)}`;
}

function renderSafeMarkdown(md) {
  const escaped = escapeHtml(md || '');
  const lines = escaped.split(/\r?\n/);
  let html = '';
  let inList = false;

  const formatInline = (txt) => txt
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) { html += '</ul>'; inList = false; }
      continue;
    }
    if (line.startsWith('### ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h3>${formatInline(line.slice(4))}</h3>`;
    } else if (line.startsWith('## ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h2>${formatInline(line.slice(3))}</h2>`;
    } else if (line.startsWith('# ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<h2>${formatInline(line.slice(2))}</h2>`;
    } else if (line.startsWith('&gt; ')) {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<blockquote>${formatInline(line.slice(5))}</blockquote>`;
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${formatInline(line.slice(2))}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p>${formatInline(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html;
}

function sendTrack(type, id = '', label = '') {
  if (isPreview) return;
  try {
    fetch('/api/public/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, label })
    }).catch(() => {});
  } catch {
    // ignore
  }
}

function slugifyProject(project) {
  return String(project?.title || project?.id || 'proje')
    .toLowerCase()
    .trim()
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g')
    .replaceAll('ı', 'i')
    .replaceAll('İ', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ş', 's')
    .replaceAll('ü', 'u')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || String(project?.id || 'proje');
}

function applyThemeAndSeo(settings) {
  const html = document.documentElement;
  const th = settings.theme || {};
  let savedTheme = null;
  try { savedTheme = localStorage.getItem('site_theme'); } catch { /* ignore */ }
  const mode = (savedTheme === 'light' || savedTheme === 'dark')
    ? savedTheme
    : (th.mode === 'light' ? 'light' : 'dark');
  html.lang = currentLang;
  html.dataset.theme = mode;
  html.dataset.accent = th.accent || 'indigo';
  html.dataset.font = th.fontPair || 'modern';
  html.dataset.radius = th.radius || 'rounded';
  html.dataset.cardStyle = th.cardStyle || 'solid';
  html.dataset.bgPattern = th.bgPattern || 'glow';

  const iconEl = document.getElementById('visitor-theme-icon');
  if (iconEl) {
    iconEl.innerHTML = mode === 'dark'
      ? '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
  }

  if (th.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(th.customColor || '')) {
    const rgb = hexToRgb(th.customColor);
    html.style.setProperty('--accent', th.customColor);
    html.style.setProperty('--accent-strong', darkenHex(th.customColor, 0.16));
    if (rgb) {
      html.style.setProperty('--accent-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`);
      html.style.setProperty('--accent-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.28)`);
    }
  } else {
    html.style.removeProperty('--accent');
    html.style.removeProperty('--accent-strong');
    html.style.removeProperty('--accent-soft');
    html.style.removeProperty('--accent-glow');
  }

  document.title = pick(settings.seo?.title, settings.en?.seo?.title) || `${settings.ownerName} — Portföy`;
  const metaDesc = document.querySelector('meta[name="description"]');
  const descVal = pick(settings.seo?.description, settings.en?.seo?.description);
  if (metaDesc && descVal) metaDesc.setAttribute('content', descVal);
  const metaKw = document.querySelector('meta[name="keywords"]');
  if (metaKw && settings.seo?.keywords) metaKw.setAttribute('content', settings.seo.keywords);
}

function renderHeader(settings) {
  const monoEl = document.getElementById('brand-monogram');
  const mono = String(settings.monogram || 'EA').trim().toUpperCase();
  if (!mono || mono === 'EA') {
    monoEl.innerHTML = '<img src="/assets/logo-ea.png?v=3" alt="EA" class="brand-logo-img">';
  } else {
    monoEl.textContent = mono;
  }
  const brandNameEl = document.getElementById('brand-name');
  if (brandNameEl) {
    const fullName = String(settings.ownerName || 'Emre Aras').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const first = parts[0] || 'Emre';
    const rest = parts.slice(1).join(' ');
    brandNameEl.innerHTML = `<span class="brand-code-tag">&lt;</span><span class="brand-first">${escapeHtml(first)}</span>${rest ? `<span class="brand-last">${escapeHtml(rest)}</span>` : ''}<span class="brand-code-tag">/&gt;</span>`;
  }

  const navLinks = settings.navLinks || [];
  const linkHtml = navLinks
    .map((l) => {
      const url = safeUrl(l.url, true) || '#';
      const target = l.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(url)}"${target}>${escapeHtml(pick(l.label, l.labelEn))}</a>`;
    })
    .join('');

  document.getElementById('nav-links').innerHTML = linkHtml;

  const drawer = document.getElementById('mobile-drawer');
  drawer.innerHTML = `${linkHtml}${settings.footer?.showPortalLink !== false ? `<a href="/portal">${escapeHtml(t('portalLink'))}</a>` : ''}`;
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      drawer.classList.remove('open');
      document.getElementById('mobile-toggle').setAttribute('aria-expanded', 'false');
    });
  });

  const switcher = document.getElementById('lang-switcher');
  if (settings.i18n?.enabled === false) {
    switcher.hidden = true;
  } else {
    switcher.hidden = false;
    switcher.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });
  }

  const cta = document.getElementById('header-cta');
  if (settings.header?.showCta === false) {
    cta.style.display = 'none';
  } else {
    cta.style.display = '';
    cta.textContent = pick(settings.header?.ctaLabel, settings.en?.headerCtaLabel) || 'Teklif Al';
    cta.href = safeUrl(settings.header?.ctaUrl, true) || '#iletisim';
  }

  document.getElementById('floating-pill-label').textContent = t('editPill');
}

function renderFooter(settings) {
  document.getElementById('footer-text').textContent =
    pick(settings.footer?.text, settings.en?.footerText) || `© 2026 ${settings.ownerName || ''}`;

  const footerLinks = settings.footer?.links || [];
  document.getElementById('footer-links').innerHTML = footerLinks
    .map((l) => {
      const url = safeUrl(l.url, true) || '#';
      const target = l.newTab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(url)}"${target}>${escapeHtml(pick(l.label, l.labelEn))}</a>`;
    })
    .join('');

  const portalLink = document.getElementById('footer-portal-link');
  portalLink.style.display = settings.footer?.showPortalLink === false ? 'none' : 'inline-flex';
  document.getElementById('footer-portal-label').textContent = t('portalLink');
}

function sectionHeaderHtml(sec, extraRight = '') {
  const eyebrowTxt = pick(sec.eyebrow, sec.eyebrowEn);
  const titleTxt = pick(sec.title, sec.titleEn);
  const descTxt = pick(sec.description, sec.descriptionEn);
  const eyebrow = eyebrowTxt ? `<span class="eyebrow">${escapeHtml(eyebrowTxt)}</span>` : '';
  const title = titleTxt ? `<h2 class="section-title">${escapeHtml(titleTxt)}</h2>` : '';
  const desc = descTxt ? `<p class="section-desc">${escapeHtml(descTxt)}</p>` : '';
  if (!eyebrow && !title && !desc && !extraRight) return '';
  return `
    <div class="section-header">
      <div>${eyebrow}${title}${desc}</div>
      ${extraRight}
    </div>
  `;
}

function buildHeroSection(sec, settings) {
  const isAvailable = settings.availability?.available !== false;
  const availLabel = pick(settings.availability?.label, settings.en?.availabilityLabel) ||
    (isAvailable ? 'Yeni projelere açığım' : 'Şu an yoğunum');
  const badgeText = pick(settings.hero?.badge, settings.en?.hero?.badge);
  const badgeHtml = badgeText ? `<span class="pill-badge">${escapeHtml(badgeText)}</span>` : '';
  const primaryLabel = pick(settings.hero?.primaryCta, settings.en?.hero?.primaryCta);
  const secondaryLabel = pick(settings.hero?.secondaryCta, settings.en?.hero?.secondaryCta);
  const primaryUrl = safeUrl(settings.hero?.primaryCtaUrl, true) || '#projeler';
  const secondaryUrl = safeUrl(settings.hero?.secondaryCtaUrl, true) || '#iletisim';
  const avatar = safeUrl(settings.avatar) || '/assets/avatar-default.svg';

  const cv = settings.cv || {};
  const cvEnabled = cv.enabled !== false;
  const cvUrl = cv.mode === 'upload' && safeUrl(cv.uploadedUrl) ? safeUrl(cv.uploadedUrl) : '/cv';
  const cvLabel = pick(cv.buttonLabel || 'CV İndir', cv.buttonLabelEn || 'Download CV');
  const cvTarget = cv.mode === 'upload' ? ' target="_blank" rel="noopener"' : '';

  const socialsHtml = (settings.socialLinks || [])
    .map((s) => {
      const url = safeUrl(s.url, true);
      if (!url) return '';
      const icon = SOCIAL_ICONS[s.platform] || SOCIAL_ICONS.globe;
      const target = url.startsWith('mailto:') || url.startsWith('#') ? '' : ' target="_blank" rel="noopener noreferrer"';
      return `<a class="social-link" href="${escapeHtml(url)}"${target} aria-label="${escapeHtml(s.label || s.platform)}" title="${escapeHtml(s.label || s.platform)}">${icon}</a>`;
    })
    .filter(Boolean)
    .join('');

  return `
    <section class="hero" id="${escapeHtml(sec.anchor || 'ust')}">
      <div class="container hero-grid">
        <div>
          <div class="hero-badges">
            <span class="pill-badge ${isAvailable ? 'available' : 'busy'}">
              <span class="status-dot"></span>
              <span>${escapeHtml(availLabel)}</span>
            </span>
            ${badgeHtml}
          </div>
          <div class="hero-role-line">
            <span class="hero-prompt">&gt;_</span>
            <span id="hero-role-typer">${escapeHtml(pick(settings.role, settings.en?.role))}</span>
            <span class="cursor-blink" aria-hidden="true"></span>
          </div>
          <h1>${escapeHtml(pick(settings.hero?.headline, settings.en?.hero?.headline))}</h1>
          <p class="hero-subtitle">${escapeHtml(pick(settings.hero?.subtitle, settings.en?.hero?.subtitle))}</p>
          <div class="hero-cta">
            ${primaryLabel ? `<a href="${escapeHtml(primaryUrl)}" class="btn btn-primary">${escapeHtml(primaryLabel)}</a>` : ''}
            ${secondaryLabel ? `<a href="${escapeHtml(secondaryUrl)}" class="btn btn-ghost">${escapeHtml(secondaryLabel)}</a>` : ''}
            ${cvEnabled ? `<a href="${escapeHtml(cvUrl)}"${cvTarget} class="btn btn-ghost" id="hero-cv-btn"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>${escapeHtml(cvLabel)}</a>` : ''}
          </div>
          <div class="social-row">${socialsHtml}</div>
        </div>

        <aside class="hero-studio-card spotlight-card" id="hero-studio-card" aria-label="Canlı kod stüdyosu">
          <div class="studio-topbar">
            <div class="studio-dots" aria-hidden="true"><span></span><span></span><span></span></div>
            <div class="studio-tabs" role="tablist">
              <button type="button" class="studio-tab active" data-studio-tab="config">emre.config.js</button>
              <button type="button" class="studio-tab" data-studio-tab="nos">nos.engine.js</button>
              <button type="button" class="studio-tab" data-studio-tab="term">terminal.sh</button>
            </div>
            <button type="button" class="studio-run-btn" id="studio-run-btn">
              <span>▶</span> ${currentLang === 'en' ? 'Run' : 'Çalıştır'}
            </button>
          </div>
          <div class="studio-code" id="studio-code" role="tabpanel"></div>
          <div class="studio-term" id="studio-term" hidden></div>
          <div class="studio-footer">
            <div class="studio-identity">
              <img src="${escapeHtml(avatar === '/assets/avatar-default.svg' ? '/assets/logo-ea.png?v=3' : avatar)}" alt="${escapeHtml(settings.ownerName || 'EA')}" class="studio-avatar">
              <div style="min-width:0;">
                <div class="studio-name">${escapeHtml(settings.ownerName || 'Emre Aras')}</div>
                <div class="studio-meta">${escapeHtml(settings.contact?.location || pick(settings.role, settings.en?.role))}</div>
              </div>
            </div>
            <span class="studio-status-pill">${currentLang === 'en' ? 'ONLINE' : 'CANLI'}</span>
          </div>
        </aside>
      </div>
    </section>
    <div class="tech-strip" aria-label="Teknoloji ve yetkinlikler">
      <div class="tech-marquee-track">
        ${['Node.js', 'JavaScript (ES2024)', 'React 19', 'Express', 'SQLite', 'Upstash Redis', 'HTML5 & CSS3', 'REST API', 'Nöbet Otomasyonu', 'UI/UX Tasarım', 'PWA / iOS', 'Render & GitHub']
          .concat(['Node.js', 'JavaScript (ES2024)', 'React 19', 'Express', 'SQLite', 'Upstash Redis', 'HTML5 & CSS3', 'REST API', 'Nöbet Otomasyonu', 'UI/UX Tasarım', 'PWA / iOS', 'Render & GitHub'])
          .map((item) => `<span class="tech-pill">${escapeHtml(item)}</span>`)
          .join('')}
      </div>
    </div>
  `;
}

function buildProjectsSection(sec) {
  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'projeler')}">
      <div class="container">
        ${sectionHeaderHtml(sec, '<div class="filter-pills" id="project-filters" role="tablist"></div>')}
        <div class="projects-grid" id="projects-grid"></div>
      </div>
    </section>
  `;
}

function buildBlogSection(sec) {
  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'blog')}">
      <div class="container">
        ${sectionHeaderHtml(sec, '<div class="filter-pills" id="blog-filters" role="tablist"></div>')}
        <div class="blog-grid" id="blog-grid"></div>
      </div>
    </section>
  `;
}

function buildServicesSection(sec, services) {
  const body = services.length
    ? services.map((s) => {
        const icon = SERVICE_ICONS[s.icon] || SERVICE_ICONS.code;
        const features = (s.features || [])
          .map((f) => `<li><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg><span>${escapeHtml(f)}</span></li>`)
          .join('');
        return `
          <article class="service-card">
            <div class="service-icon">${icon}</div>
            <h3 class="service-title">${escapeHtml(pick(s.title, s.titleEn))}</h3>
            <p class="service-desc">${escapeHtml(pick(s.description, s.descriptionEn))}</p>
            ${s.price || s.duration ? `
              <div class="service-pricing">
                <span class="service-price">${escapeHtml(s.price || '')}</span>
                <span class="service-duration">${escapeHtml(s.duration || '')}</span>
              </div>
            ` : ''}
            <ul class="service-features">${features}</ul>
          </article>
        `;
      }).join('')
    : `<div class="empty-state">${escapeHtml(t('noServices'))}</div>`;

  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'hizmetler')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="services-grid">${body}</div>
      </div>
    </section>
  `;
}

function buildAboutSection(sec, settings, skills, experience) {
  const stats = settings.about?.stats || [];
  const statsHtml = stats.length
    ? `<div class="stats-row">${stats.map((st) => `
        <div class="stat-box">
          <div class="stat-value">${escapeHtml(st.value)}</div>
          <div class="stat-label">${escapeHtml(st.label)}</div>
        </div>
      `).join('')}</div>`
    : '';

  const grouped = new Map();
  for (const sk of skills) {
    const cat = sk.category || 'Genel';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat).push(sk);
  }
  let skillsHtml = '';
  for (const [cat, list] of grouped.entries()) {
    skillsHtml += `<div class="skills-group-title">${escapeHtml(cat)}</div>`;
    skillsHtml += list.map((item) => `
      <div class="skill-row">
        <div class="skill-top">
          <span>${escapeHtml(item.name)}</span>
          <span style="color: var(--text-muted);">${Number(item.level) || 0}%</span>
        </div>
        <div class="skill-bar">
          <div class="skill-fill" style="width: ${Math.max(5, Math.min(100, Number(item.level) || 0))}%;"></div>
        </div>
      </div>
    `).join('');
  }

  const timelineHtml = experience.length
    ? experience.map((exp) => `
        <div class="timeline-item">
          <div class="timeline-period">${escapeHtml(exp.period)}</div>
          <div class="timeline-role">${escapeHtml(exp.role)}</div>
          <div class="timeline-company">${escapeHtml(exp.company)}</div>
          <div class="timeline-desc">${escapeHtml(exp.description)}</div>
        </div>
      `).join('')
    : '';

  const headingSec = {
    ...sec,
    title: pick(sec.title || settings.about?.heading, sec.titleEn || settings.en?.about?.heading)
  };

  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'hakkimda')}">
      <div class="container">
        ${sectionHeaderHtml(headingSec)}
        <div class="about-layout">
          <div class="about-panel">
            <h3>${escapeHtml(pick(settings.about?.bioTitle, settings.en?.about?.bioTitle) || 'Kısaca Ben')}</h3>
            <p class="about-bio">${escapeHtml(pick(settings.about?.bio, settings.en?.about?.bio))}</p>
            ${statsHtml}
            <div>${skillsHtml}</div>
          </div>

          <div class="about-panel">
            <h3 style="margin-bottom: 22px;">${escapeHtml(pick(settings.about?.experienceTitle, settings.en?.about?.experienceTitle) || 'Deneyim')}</h3>
            <div class="timeline">${timelineHtml}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function buildTestimonialsSection(sec, testimonials) {
  if (!testimonials.length) return '';
  const cards = testimonials.map((tItem) => {
    const rating = Math.max(1, Math.min(5, Number(tItem.rating) || 5));
    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
    return `
      <article class="testimonial-card">
        <div class="stars" aria-label="${rating} yıldız">${stars}</div>
        <p class="testimonial-quote">“${escapeHtml(tItem.quote)}”</p>
        <div>
          <div class="testimonial-author">${escapeHtml(tItem.author)}</div>
          <div class="testimonial-role">${escapeHtml(tItem.role || '')}</div>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'referanslar')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="testimonials-grid">${cards}</div>
      </div>
    </section>
  `;
}

function buildBookingSection(sec, settings) {
  const b = settings.booking || {};
  if (b.enabled === false) return '';
  const meetingTypes = (b.meetingTypes || ['Ön Görüşme (30 dk)'])
    .map((mt) => `<option value="${escapeHtml(mt)}">${escapeHtml(mt)}</option>`)
    .join('');

  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'randevu')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="booking-card">
          <div class="booking-grid">
            <div>
              <h4 style="margin-bottom:12px;">${escapeHtml(t('pickDate'))}</h4>
              <div class="date-strip" id="booking-date-strip"></div>
              <h4 style="margin-bottom:12px;">${escapeHtml(t('pickSlot'))}</h4>
              <div class="slot-grid" id="booking-slot-grid">
                <span style="color:var(--text-muted);font-size:0.9rem;">${escapeHtml(t('bookingLoading'))}</span>
              </div>
              ${b.note ? `<p style="color:var(--text-muted);font-size:0.86rem;">${escapeHtml(b.note)} (${escapeHtml(b.timezone || 'Europe/Istanbul')})</p>` : ''}
            </div>

            <div>
              <div id="booking-feedback" hidden></div>
              <form id="booking-form" novalidate>
                <div class="field">
                  <label for="b-type">${escapeHtml(t('meetingType'))}</label>
                  <select id="b-type" name="meetingType">${meetingTypes}</select>
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label for="b-name">${escapeHtml(t('nameLabel'))}</label>
                    <input type="text" id="b-name" name="name" required placeholder="${escapeHtml(t('namePh'))}">
                  </div>
                  <div class="field">
                    <label for="b-email">${escapeHtml(t('emailLabel'))}</label>
                    <input type="email" id="b-email" name="email" required placeholder="${escapeHtml(t('emailPh'))}">
                  </div>
                </div>
                <div class="field">
                  <label for="b-notes">${escapeHtml(t('notesLabel'))}</label>
                  <textarea id="b-notes" name="notes" style="min-height:84px;" placeholder="${escapeHtml(t('notesPh'))}"></textarea>
                </div>
                <button type="submit" class="btn btn-primary" id="booking-submit" style="width:100%;">
                  ${escapeHtml(t('bookBtn'))}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function buildContactSection(sec, settings) {
  const c = settings.contact || {};
  const infoItems = [];
  if (c.email) {
    infoItems.push(`
      <a class="contact-info-item" href="mailto:${escapeHtml(c.email)}">
        <span class="contact-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/></svg></span>
        <span>
          <div class="contact-label">${escapeHtml(t('email'))}</div>
          <div class="contact-value">${escapeHtml(c.email)}</div>
        </span>
      </a>
    `);
  }
  if (c.phone) {
    infoItems.push(`
      <div class="contact-info-item">
        <span class="contact-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 3.09 5.18 2 2 0 0 1 5.08 3h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L9.09 10.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg></span>
        <span>
          <div class="contact-label">${escapeHtml(t('phone'))}</div>
          <div class="contact-value">${escapeHtml(c.phone)}</div>
        </span>
      </div>
    `);
  }
  if (c.location) {
    infoItems.push(`
      <div class="contact-info-item">
        <span class="contact-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span>
        <span>
          <div class="contact-label">${escapeHtml(t('location'))}</div>
          <div class="contact-value">${escapeHtml(c.location)}</div>
        </span>
      </div>
    `);
  }

  const projectTypes = (c.projectTypes || ['Web Geliştirme', 'Diğer'])
    .map((pt) => `<option value="${escapeHtml(pt)}">${escapeHtml(pt)}</option>`)
    .join('');
  const budgetOptions = (c.budgetOptions || ['Belirtilmedi'])
    .map((bo) => `<option value="${escapeHtml(bo)}">${escapeHtml(bo)}</option>`)
    .join('');

  const calcHtml = settings.calculator?.enabled !== false ? `
    <div class="scope-calculator" id="scope-calculator">
      <div class="scope-calc-head">
        <div>
          <h3 style="margin-bottom:4px;">${escapeHtml(t('calcTitle'))}</h3>
          <p style="color:var(--text-secondary);font-size:0.9rem;">${escapeHtml(t('calcSub'))}</p>
        </div>
      </div>
      <div class="scope-calc-chips" id="scope-calc-chips">
        ${SCOPE_OPTIONS.map((opt) => `
          <label class="scope-chip">
            <input type="checkbox" value="${escapeHtml(opt.id)}">
            <span>${escapeHtml(currentLang === 'en' ? opt.en : opt.tr)}</span>
          </label>
        `).join('')}
      </div>
      <div class="scope-calc-footer">
        <div class="scope-estimate" id="scope-estimate">${escapeHtml(t('calcPickOne'))}</div>
        <button type="button" class="btn btn-primary btn-sm" id="scope-apply-btn" disabled>${escapeHtml(t('calcApply'))}</button>
      </div>
    </div>
  ` : '';

  return `
    <section class="section" id="${escapeHtml(sec.anchor || 'iletisim')}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        ${calcHtml}
        <div class="contact-layout">
          <div class="contact-card">
            <h3>${escapeHtml(pick(c.cardTitle, settings.en?.contact?.cardTitle) || 'Doğrudan İletişim')}</h3>
            <p style="color: var(--text-secondary); margin-top: 8px; font-size: 0.94rem;">
              ${escapeHtml(pick(c.cardSubtitle, settings.en?.contact?.cardSubtitle))}
            </p>
            <div class="contact-info-list">${infoItems.join('')}</div>
          </div>

          <div class="contact-form-card">
            <div id="contact-feedback" hidden></div>
            <form id="contact-form" novalidate>
              <div class="form-grid">
                <div class="field">
                  <label for="c-name">${escapeHtml(t('nameLabel'))}</label>
                  <input type="text" id="c-name" name="name" required placeholder="${escapeHtml(t('namePh'))}">
                </div>
                <div class="field">
                  <label for="c-email">${escapeHtml(t('emailLabel'))}</label>
                  <input type="email" id="c-email" name="email" required placeholder="${escapeHtml(t('emailPh'))}">
                </div>
              </div>
              <div class="form-grid">
                <div class="field">
                  <label for="c-type">${escapeHtml(t('typeLabel'))}</label>
                  <select id="c-type" name="projectType">${projectTypes}</select>
                </div>
                <div class="field">
                  <label for="c-budget">${escapeHtml(t('budgetLabel'))}</label>
                  <select id="c-budget" name="budget">${budgetOptions}</select>
                </div>
              </div>
              <div class="field">
                <label for="c-message">${escapeHtml(t('msgLabel'))}</label>
                <textarea id="c-message" name="message" required placeholder="${escapeHtml(t('msgPh'))}"></textarea>
              </div>
              <button type="submit" class="btn btn-primary" id="contact-submit" style="width: 100%;">
                ${escapeHtml(pick(c.submitLabel, settings.en?.contact?.submitLabel) || 'Mesaj Gönder')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  `;
}

function buildCustomTextSection(sec) {
  const img = safeUrl(sec.image);
  const btnUrl = safeUrl(sec.buttonUrl, true);
  return `
    <section class="section" id="${escapeHtml(sec.anchor)}">
      <div class="container">
        ${sectionHeaderHtml(sec)}
        <div class="custom-text-grid ${img ? '' : 'no-image'}">
          <div>
            ${sec.body ? `<div class="custom-text-body">${escapeHtml(sec.body)}</div>` : ''}
            ${sec.buttonLabel && btnUrl ? `<a href="${escapeHtml(btnUrl)}" class="btn btn-primary">${escapeHtml(sec.buttonLabel)}</a>` : ''}
          </div>
          ${img ? `<div class="custom-text-media"><img src="${escapeHtml(img)}" alt="${escapeHtml(sec.title)}" loading="lazy"></div>` : ''}
        </div>
      </div>
    </section>
  `;
}

function buildCustomCardsSection(sec) {
  const items = sec.items || [];
  const cards = items.length
    ? items.map((item) => {
        const img = safeUrl(item.image);
        const url = safeUrl(item.url, true);
        const target = url && !url.startsWith('#') && !url.startsWith('mailto:') ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `
          <article class="custom-card">
            ${img ? `<div class="custom-card-cover"><img src="${escapeHtml(img)}" alt="${escapeHtml(item.title)}" loading="lazy"></div>` : ''}
            <div class="custom-card-body">
              ${item.subtitle ? `<span class="custom-card-sub">${escapeHtml(item.subtitle)}</span>` : ''}
              <h3 class="custom-card-title">${escapeHtml(item.title)}</h3>
              ${item.text ? `<p class="custom-card-text">${escapeHtml(item.text)}</p>` : ''}
              ${url ? `<a class="custom-card-link" href="${escapeHtml(url)}"${target}>${escapeHtml(item.urlLabel || '→')} →</a>` : ''}
            </div>
          </article>
        `;
      }).join('')
    : '';
  return `<section class="section" id="${escapeHtml(sec.anchor)}"><div class="container">${sectionHeaderHtml(sec)}<div class="custom-cards-grid">${cards}</div></div></section>`;
}

function buildCustomFaqSection(sec) {
  const items = sec.items || [];
  const list = items.map((item) => `
    <details class="faq-item">
      <summary class="faq-question">${escapeHtml(item.question)}</summary>
      <div class="faq-answer">${escapeHtml(item.answer)}</div>
    </details>
  `).join('');
  return `<section class="section" id="${escapeHtml(sec.anchor)}"><div class="container">${sectionHeaderHtml(sec)}<div class="faq-list">${list}</div></div></section>`;
}

function buildCustomCtaSection(sec) {
  const primaryUrl = safeUrl(sec.buttonUrl, true);
  const secondaryUrl = safeUrl(sec.secondaryUrl, true);
  return `
    <section class="section" id="${escapeHtml(sec.anchor)}">
      <div class="container">
        <div class="custom-cta-banner">
          ${sec.eyebrow ? `<span class="eyebrow" style="margin-bottom:0;">${escapeHtml(pick(sec.eyebrow, sec.eyebrowEn))}</span>` : ''}
          <h2>${escapeHtml(pick(sec.title, sec.titleEn))}</h2>
          ${sec.description ? `<p>${escapeHtml(pick(sec.description, sec.descriptionEn))}</p>` : ''}
          <div class="custom-cta-actions">
            ${sec.buttonLabel && primaryUrl ? `<a href="${escapeHtml(primaryUrl)}" class="btn btn-primary">${escapeHtml(sec.buttonLabel)}</a>` : ''}
            ${sec.secondaryLabel && secondaryUrl ? `<a href="${escapeHtml(secondaryUrl)}" class="btn btn-ghost">${escapeHtml(sec.secondaryLabel)}</a>` : ''}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderProjectsContent(projects) {
  const filterEl = document.getElementById('project-filters');
  const grid = document.getElementById('projects-grid');
  if (!filterEl || !grid) return;

  const catOf = (p) => pick(p.category, p.categoryEn);
  const allLbl = t('all');
  const categories = [allLbl, ...new Set(projects.map(catOf).filter(Boolean))];
  if (!categories.includes(activeCategory)) activeCategory = allLbl;

  filterEl.innerHTML = categories
    .map((cat) => `<button type="button" class="filter-pill ${cat === activeCategory ? 'active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
    .join('');

  filterEl.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category || allLbl;
      renderProjectsContent(projects);
    });
  });

  const filtered = activeCategory === allLbl ? projects : projects.filter((p) => catOf(p) === activeCategory);
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(t('noProjects'))}</div>`;
    return;
  }

  grid.innerHTML = filtered.map((p) => {
    const img = safeUrl(p.coverImage) || '/assets/project-1.svg';
    const tags = (p.tags || []).slice(0, 4).map((tg) => `<span class="tag">${escapeHtml(tg)}</span>`).join('');
    const stageKey = p.stage === 'in_progress' || p.stage === 'planned' ? p.stage : 'live';
    const stageLbl = STAGE_LABELS[currentLang]?.[stageKey] || STAGE_LABELS.tr[stageKey];
    return `
      <article class="project-card" data-project-id="${escapeHtml(p.id)}" tabindex="0" role="button">
        <div class="project-cover">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(pick(p.title, p.titleEn))}" loading="lazy">
          ${p.featured ? `<span class="project-featured-tag">${escapeHtml(t('featured'))}</span>` : ''}
          <span class="project-stage-badge ${stageKey}">${escapeHtml(stageLbl)}</span>
        </div>
        <div class="project-body">
          <div class="project-meta">
            <span class="project-category">${escapeHtml(catOf(p))}</span>
            <span>${escapeHtml(p.year || '')}</span>
          </div>
          <h3 class="project-title"><a href="/proje/${encodeURIComponent(slugifyProject(p))}" class="card-title-link">${escapeHtml(pick(p.title, p.titleEn))}</a></h3>
          <p class="project-summary">${escapeHtml(pick(p.summary, p.summaryEn))}</p>
          <div class="tag-list">${tags}</div>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.project-card').forEach((card) => {
    const open = () => {
      const project = projects.find((item) => item.id === card.dataset.projectId);
      if (project) {
        sendTrack('project_click', project.id, project.title);
        openProjectModal(project);
      }
    };
    card.addEventListener('click', (e) => {
      const link = e.target.closest('a.card-title-link');
      if (link && (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) return;
      if (link) e.preventDefault();
      open();
    });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

function renderBlogContent(posts) {
  const filterEl = document.getElementById('blog-filters');
  const grid = document.getElementById('blog-grid');
  if (!filterEl || !grid) return;

  const allLbl = t('all');
  const categories = [allLbl, ...new Set(posts.map((p) => p.category).filter(Boolean))];
  if (!categories.includes(activeBlogCategory)) activeBlogCategory = allLbl;

  filterEl.innerHTML = categories
    .map((cat) => `<button type="button" class="filter-pill ${cat === activeBlogCategory ? 'active' : ''}" data-blog-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
    .join('');

  filterEl.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBlogCategory = btn.dataset.blogCat || allLbl;
      renderBlogContent(posts);
    });
  });

  const filtered = activeBlogCategory === allLbl ? posts : posts.filter((p) => p.category === activeBlogCategory);
  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(t('noPosts'))}</div>`;
    return;
  }

  grid.innerHTML = filtered.map((p) => {
    const img = safeUrl(p.coverImage) || '/assets/project-1.svg';
    return `
      <article class="blog-card" data-post-slug="${escapeHtml(p.slug)}" tabindex="0" role="button">
        <div class="blog-cover">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(pick(p.title, p.titleEn))}" loading="lazy">
        </div>
        <div class="blog-body">
          <div class="blog-meta">
            <span class="project-category">${escapeHtml(p.category || 'Blog')}</span>
            <span>${Number(p.readingTime) || 2} ${escapeHtml(t('minRead'))}</span>
          </div>
          <h3 class="blog-title"><a href="/yazi/${encodeURIComponent(p.slug)}" class="card-title-link">${escapeHtml(pick(p.title, p.titleEn))}</a></h3>
          <p class="blog-excerpt">${escapeHtml(pick(p.excerpt, p.excerptEn))}</p>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('.blog-card').forEach((card) => {
    const open = () => openPostModal(card.dataset.postSlug);
    card.addEventListener('click', (e) => {
      const link = e.target.closest('a.card-title-link');
      if (link && (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) return;
      if (link) e.preventDefault();
      open();
    });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

function showGallerySlide(idx) {
  if (!currentGallery.length) return;
  currentGalleryIdx = (idx + currentGallery.length) % currentGallery.length;
  document.getElementById('modal-project-img').src = currentGallery[currentGalleryIdx];
  document.querySelectorAll('#modal-project-gallery .modal-thumb').forEach((btn, i) => {
    btn.classList.toggle('active', i === currentGalleryIdx);
  });
}

function openProjectModal(project) {
  document.getElementById('lbl-modal-client').textContent = t('client');
  document.getElementById('lbl-modal-year').textContent = t('year');
  document.getElementById('lbl-modal-cat').textContent = t('category');

  const rawList = Array.isArray(project.gallery) && project.gallery.length
    ? project.gallery
    : [project.coverImage];
  currentGallery = [...new Set(rawList.map((u) => safeUrl(u)).filter(Boolean))];
  if (!currentGallery.length) currentGallery = ['/assets/project-1.svg'];
  currentGalleryIdx = 0;

  const hasMulti = currentGallery.length > 1;
  document.getElementById('modal-gallery-prev').hidden = !hasMulti;
  document.getElementById('modal-gallery-next').hidden = !hasMulti;
  const thumbsEl = document.getElementById('modal-project-gallery');
  thumbsEl.hidden = !hasMulti;
  thumbsEl.innerHTML = hasMulti
    ? currentGallery.map((url, i) => `
        <button type="button" class="modal-thumb ${i === 0 ? 'active' : ''}" data-thumb-idx="${i}">
          <img src="${escapeHtml(url)}" alt="Görsel ${i + 1}">
        </button>
      `).join('')
    : '';
  thumbsEl.querySelectorAll('[data-thumb-idx]').forEach((btn) => {
    btn.addEventListener('click', () => showGallerySlide(Number(btn.dataset.thumbIdx)));
  });

  document.getElementById('modal-project-img').src = currentGallery[0];
  document.getElementById('modal-project-category').textContent = pick(project.category, project.categoryEn);

  const stageKey = project.stage === 'in_progress' || project.stage === 'planned' ? project.stage : 'live';
  const stageEl = document.getElementById('modal-project-stage');
  stageEl.className = `project-stage-badge inline ${stageKey}`;
  stageEl.textContent = STAGE_LABELS[currentLang]?.[stageKey] || STAGE_LABELS.tr[stageKey];
  stageEl.hidden = false;

  document.getElementById('modal-project-title').textContent = pick(project.title, project.titleEn);
  document.getElementById('modal-project-client').textContent = project.client || '—';
  document.getElementById('modal-project-year').textContent = project.year || '—';
  document.getElementById('modal-project-cat-val').textContent = pick(project.category, project.categoryEn);
  document.getElementById('modal-project-desc').textContent = pick(project.description || project.summary, project.descriptionEn || project.summaryEn);

  const challenge = pick(project.challenge, project.challengeEn);
  const solution = pick(project.solution, project.solutionEn);
  const outcome = pick(project.outcome, project.outcomeEn);
  const csEl = document.getElementById('modal-project-casestudy');
  const csBlocks = [
    challenge ? { label: t('challenge'), text: challenge } : null,
    solution ? { label: t('solution'), text: solution } : null,
    outcome ? { label: t('outcome'), text: outcome } : null
  ].filter(Boolean);
  if (csBlocks.length) {
    csEl.hidden = false;
    csEl.innerHTML = csBlocks.map((b) => `
      <div class="case-study-box">
        <div class="case-study-label">${escapeHtml(b.label)}</div>
        <div class="case-study-text">${escapeHtml(b.text)}</div>
      </div>
    `).join('');
  } else {
    csEl.hidden = true;
    csEl.innerHTML = '';
  }

  document.getElementById('modal-project-tags').innerHTML = (project.tags || []).map((tg) => `<span class="tag">${escapeHtml(tg)}</span>`).join('');

  const links = [];
  const liveUrl = safeUrl(project.liveUrl);
  const repoUrl = safeUrl(project.repoUrl);
  if (liveUrl) links.push(`<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${escapeHtml(t('liveBtn'))}</a>`);
  if (repoUrl) links.push(`<a href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">${escapeHtml(t('repoBtn'))}</a>`);
  document.getElementById('modal-project-links').innerHTML = links.join('');

  document.getElementById('project-modal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

async function openPostModal(slug) {
  try {
    const res = await fetch(`/api/public/posts/${encodeURIComponent(slug)}${isPreview ? '?preview=1' : ''}`);
    if (!res.ok) return;
    const post = await res.json();
    currentOpenPost = post;
    document.getElementById('modal-post-img').src = safeUrl(post.coverImage) || '/assets/project-1.svg';
    document.getElementById('modal-post-category').textContent = post.category || 'Blog';
    document.getElementById('modal-post-meta').textContent = `${Number(post.readingTime) || 2} ${t('minRead')} · ${Number(post.views) || 0} ${t('views')}`;
    document.getElementById('modal-post-title').textContent = pick(post.title, post.titleEn);
    document.getElementById('modal-post-body').innerHTML = renderSafeMarkdown(pick(post.content, post.contentEn));
    document.getElementById('modal-post-tags').innerHTML = (post.tags || []).map((tg) => `<span class="tag">${escapeHtml(tg)}</span>`).join('');
    document.getElementById('copy-post-link-btn').textContent = t('copyLink');
    document.getElementById('post-modal').classList.add('open');
    document.body.style.overflow = 'hidden';
  } catch {
    // ignore
  }
}

function closeModals() {
  document.getElementById('project-modal').classList.remove('open');
  document.getElementById('post-modal').classList.remove('open');
  document.body.style.overflow = '';
}

function bindBookingWidget(settings) {
  const strip = document.getElementById('booking-date-strip');
  const slotGrid = document.getElementById('booking-slot-grid');
  const form = document.getElementById('booking-form');
  const feedback = document.getElementById('booking-feedback');
  if (!strip || !slotGrid || !form) return;

  const workingDays = settings.booking?.workingDays || [1, 2, 3, 4, 5];
  const locale = currentLang === 'en' ? 'en-US' : 'tr-TR';
  const days = [];
  const today = new Date();
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today.getTime() + i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const wd = d.getDay();
    days.push({
      key,
      label: d.toLocaleDateString(locale, { weekday: 'short' }),
      dayNum: d.getDate(),
      month: d.toLocaleDateString(locale, { month: 'short' }),
      enabled: workingDays.includes(wd)
    });
  }

  if (!selectedBookingDate || !days.some((d) => d.key === selectedBookingDate && d.enabled)) {
    selectedBookingDate = days.find((d) => d.enabled)?.key || '';
  }

  async function loadSlots(dateKey) {
    selectedBookingSlot = '';
    slotGrid.innerHTML = `<span style="color:var(--text-muted);font-size:0.9rem;">${escapeHtml(t('bookingLoading'))}</span>`;
    try {
      const res = await fetch(`/api/public/bookings/availability?date=${encodeURIComponent(dateKey)}`);
      const data = await res.json();
      const slots = data.slots || [];
      if (!data.isWorkingDay || !slots.length) {
        slotGrid.innerHTML = `<span style="color:var(--text-muted);font-size:0.9rem;">${escapeHtml(t('noSlots'))}</span>`;
        return;
      }
      slotGrid.innerHTML = slots
        .map((s) => `<button type="button" class="slot-chip" data-slot="${escapeHtml(s.time)}" ${s.available ? '' : 'disabled'}>${escapeHtml(s.time)}</button>`)
        .join('');
      slotGrid.querySelectorAll('.slot-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedBookingSlot = btn.dataset.slot;
          slotGrid.querySelectorAll('.slot-chip').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });
    } catch {
      slotGrid.innerHTML = `<span style="color:var(--text-muted);font-size:0.9rem;">${escapeHtml(t('noSlots'))}</span>`;
    }
  }

  strip.innerHTML = days.map((d) => `
    <button type="button" class="date-chip ${d.key === selectedBookingDate ? 'active' : ''}" data-date="${d.key}" ${d.enabled ? '' : 'disabled'}>
      <small>${escapeHtml(d.label)}</small>
      <strong>${d.dayNum}</strong>
      <small>${escapeHtml(d.month)}</small>
    </button>
  `).join('');

  strip.querySelectorAll('.date-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedBookingDate = btn.dataset.date;
      strip.querySelectorAll('.date-chip').forEach((b) => b.classList.toggle('active', b === btn));
      loadSlots(selectedBookingDate);
    });
  });

  if (selectedBookingDate) loadSlots(selectedBookingDate);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.hidden = true;
    if (!selectedBookingDate || !selectedBookingSlot) {
      feedback.className = 'form-feedback error';
      feedback.textContent = t('pickDateAndSlot');
      feedback.hidden = false;
      return;
    }
    const btn = document.getElementById('booking-submit');
    btn.disabled = true;
    btn.textContent = t('sending');
    try {
      const res = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.value.trim(),
          email: form.email.value.trim(),
          meetingType: form.meetingType.value,
          date: selectedBookingDate,
          time: selectedBookingSlot,
          notes: form.notes.value.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        feedback.className = 'form-feedback error';
        feedback.textContent = data.error || 'Error';
        feedback.hidden = false;
      } else {
        feedback.className = 'form-feedback success';
        feedback.textContent = `${t('bookingOk')} (${data.date} · ${data.time})`;
        feedback.hidden = false;
        form.reset();
        loadSlots(selectedBookingDate);
      }
    } catch {
      feedback.className = 'form-feedback error';
      feedback.textContent = 'Connection error.';
      feedback.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = t('bookBtn');
    }
  });
}

function bindContactForm(settings) {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('contact-feedback');
  const submitBtn = document.getElementById('contact-submit');
  if (!form || !feedback || !submitBtn) return;

  const defaultLabel = pick(settings.contact?.submitLabel, settings.en?.contact?.submitLabel) || 'Mesaj Gönder';
  const successMsg = pick(settings.contact?.successMessage, settings.en?.contact?.successMessage) || 'Teşekkürler!';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    feedback.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = t('sending');
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.value.trim(),
          email: form.email.value.trim(),
          projectType: form.projectType.value,
          budget: form.budget.value,
          message: form.message.value.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        feedback.className = 'form-feedback error';
        feedback.textContent = data.error || 'Mesaj gönderilemedi.';
        feedback.hidden = false;
      } else {
        feedback.className = 'form-feedback success';
        feedback.textContent = successMsg;
        feedback.hidden = false;
        form.reset();
      }
    } catch {
      feedback.className = 'form-feedback error';
      feedback.textContent = 'Bağlantı hatası.';
      feedback.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = defaultLabel;
    }
  });
}

function bindScopeCalculator() {
  const wrap = document.getElementById('scope-calculator');
  if (!wrap) return;
  const estEl = document.getElementById('scope-estimate');
  const applyBtn = document.getElementById('scope-apply-btn');
  const boxes = [...wrap.querySelectorAll('input[type="checkbox"]')];

  const getSelected = () => SCOPE_OPTIONS.filter((opt) => boxes.some((b) => b.checked && b.value === opt.id));
  const update = () => {
    boxes.forEach((b) => b.closest('.scope-chip')?.classList.toggle('selected', b.checked));
    const sel = getSelected();
    if (!sel.length) {
      estEl.textContent = t('calcPickOne');
      applyBtn.disabled = true;
      return;
    }
    const minW = Math.max(1, Math.round(sel.reduce((s, x) => s + x.minW, 0)));
    const maxW = Math.max(minW + 1, Math.ceil(sel.reduce((s, x) => s + x.maxW, 0)));
    estEl.innerHTML = `${escapeHtml(t('calcEst'))} <strong>${minW}–${maxW} ${escapeHtml(t('calcWeeks'))}</strong> (${sel.length} modül)`;
    applyBtn.disabled = false;
  };
  boxes.forEach((b) => b.addEventListener('change', update));
  applyBtn.addEventListener('click', () => {
    const sel = getSelected();
    if (!sel.length) return;
    const minW = Math.max(1, Math.round(sel.reduce((s, x) => s + x.minW, 0)));
    const maxW = Math.max(minW + 1, Math.ceil(sel.reduce((s, x) => s + x.maxW, 0)));
    const form = document.getElementById('contact-form');
    if (!form) return;
    const labels = sel.map((x) => `- ${currentLang === 'en' ? x.en : x.tr}`).join('\n');
    form.message.value = currentLang === 'en'
      ? `Selected scope (${minW}–${maxW} weeks):\n${labels}\n\nProject details: `
      : `Seçtiğim proje kapsamı (${minW}–${maxW} hafta tahmini):\n${labels}\n\nKısa proje notum: `;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    form.name.focus();
  });
}

function renderChromeWidgets(settings) {
  // Announcement Bar
  const annBar = document.getElementById('announcement-bar');
  const annText = pick(settings.announcement?.text, settings.announcement?.textEn);
  if (settings.announcement?.enabled && annText) {
    document.getElementById('announcement-text').textContent = annText;
    const annLink = document.getElementById('announcement-link');
    const url = safeUrl(settings.announcement?.url, true);
    if (url) {
      annLink.href = url;
      annLink.hidden = false;
    } else {
      annLink.hidden = true;
    }
    annBar.hidden = false;
  } else {
    annBar.hidden = true;
  }

  // Maintenance screen
  const maint = document.getElementById('maintenance-overlay');
  if (settings.maintenance?.enabled && !isPreview) {
    document.getElementById('maintenance-title').textContent = settings.maintenance.title || 'Kısa Bakım Çalışması';
    document.getElementById('maintenance-message').textContent = settings.maintenance.message || '';
    maint.hidden = false;
  } else {
    maint.hidden = true;
  }

  // Floating WhatsApp quick contact button
  const waBtn = document.getElementById('floating-whatsapp');
  const digits = String(settings.whatsapp?.phone || '').replace(/\D/g, '');
  if (settings.whatsapp?.enabled && digits.length >= 10) {
    const msg = encodeURIComponent(settings.whatsapp.message || 'Merhaba Emre, bir proje hakkında görüşmek istiyorum.');
    waBtn.href = `https://wa.me/${digits}?text=${msg}`;
    document.getElementById('floating-whatsapp-label').textContent = settings.whatsapp.label || 'WhatsApp';
    waBtn.hidden = false;
  } else {
    waBtn.hidden = true;
  }
}

function renderNewsletterBand(settings) {
  const band = document.getElementById('newsletter-band');
  if (!band) return;
  const nl = settings.newsletter || {};
  if (nl.enabled === false) {
    band.hidden = true;
    return;
  }
  const eyebrow = pick(nl.eyebrow || 'Güncellemeler', nl.eyebrowEn || 'Newsletter');
  const title = pick(nl.title || 'Yeni Projelerden Haberdar Ol', nl.titleEn || 'Stay Updated on New Projects');
  const desc = pick(nl.description || '', nl.descriptionEn || '');
  const btnLbl = pick(nl.buttonLabel || 'Abone Ol', nl.buttonLabelEn || 'Subscribe');
  const emailPh = currentLang === 'en' ? 'Your email address' : 'E-posta adresiniz';
  const namePh = currentLang === 'en' ? 'Your name (optional)' : 'Adınız (isteğe bağlı)';

  band.hidden = false;
  band.innerHTML = `
    <div class="container">
      <div class="newsletter-card reveal">
        <div>
          <span class="eyebrow" style="margin-bottom:4px;">${escapeHtml(eyebrow)}</span>
          <h2>${escapeHtml(title)}</h2>
          ${desc ? `<p>${escapeHtml(desc)}</p>` : ''}
        </div>
        <form class="newsletter-form" id="newsletter-form" novalidate>
          <div class="newsletter-input-row">
            <input type="text" name="name" placeholder="${escapeHtml(namePh)}" autocomplete="name">
          </div>
          <div class="newsletter-input-row">
            <input type="email" name="email" required placeholder="${escapeHtml(emailPh)}" autocomplete="email">
            <button type="submit" class="btn btn-primary" id="newsletter-submit">${escapeHtml(btnLbl)}</button>
          </div>
          <div id="newsletter-feedback" class="form-feedback" hidden></div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById('newsletter-form');
  const fb = document.getElementById('newsletter-feedback');
  const subBtn = document.getElementById('newsletter-submit');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fb.hidden = true;
    subBtn.disabled = true;
    try {
      const res = await fetch('/api/public/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email.value.trim(),
          name: form.name.value.trim()
        })
      });
      const json = await res.json();
      if (!res.ok) {
        fb.className = 'form-feedback error';
        fb.textContent = json.error || 'Kayıt başarısız.';
      } else {
        fb.className = 'form-feedback success';
        fb.textContent = json.alreadySubscribed
          ? (currentLang === 'en' ? 'This email is already subscribed.' : (json.message || 'Zaten kayıtlısınız.'))
          : (currentLang === 'en' ? 'Thanks! You are subscribed.' : 'Teşekkürler! E-bülten listesine eklendiniz.');
        if (!json.alreadySubscribed) form.reset();
      }
      fb.hidden = false;
    } catch {
      fb.className = 'form-feedback error';
      fb.textContent = currentLang === 'en' ? 'Connection error.' : 'Bağlantı hatası.';
      fb.hidden = false;
    } finally {
      subBtn.disabled = false;
    }
  });
}

let scrollEffectsBound = false;
function setupScrollEffects() {
  const bar = document.getElementById('scroll-progress-bar');
  const topBtn = document.getElementById('back-to-top');

  if (!scrollEffectsBound) {
    scrollEffectsBound = true;
    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / max) * 100));
      if (bar) bar.style.width = `${pct.toFixed(1)}%`;
      if (topBtn) topBtn.hidden = window.scrollY < 420;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    topBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    onScroll();
  }

  const targets = document.querySelectorAll('main .section, .newsletter-card');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08 });
  targets.forEach((el) => {
    el.classList.add('reveal');
    io.observe(el);
  });
}

function renderSite() {
  if (!siteData) return;
  applyThemeAndSeo(siteData.settings);
  renderChromeWidgets(siteData.settings);
  renderHeader(siteData.settings);

  const container = document.getElementById('site-sections');
  const html = (siteData.sections || []).map((sec) => {
    switch (sec.type) {
      case 'hero': return buildHeroSection(sec, siteData.settings);
      case 'projects': return buildProjectsSection(sec);
      case 'now': return buildNowSection(sec, siteData.settings, currentLang, escapeHtml, pick, sectionHeaderHtml);
      case 'before_after': return buildBeforeAfterSection(sec, siteData.settings, currentLang, escapeHtml, pick, safeUrl, sectionHeaderHtml);
      case 'blog': return buildBlogSection(sec);
      case 'services': return buildServicesSection(sec, siteData.services || []);
      case 'milestones': return buildMilestonesSection(sec, siteData.milestones || [], currentLang, escapeHtml, sectionHeaderHtml);
      case 'about': return buildAboutSection(sec, siteData.settings, siteData.skills || [], siteData.experience || []);
      case 'testimonials': return buildTestimonialsSection(sec, siteData.testimonials || []);
      case 'guestbook': return buildGuestbookSection(sec, siteData.guestbook || [], currentLang, escapeHtml, sectionHeaderHtml);
      case 'booking': return buildBookingSection(sec, siteData.settings);
      case 'contact': return buildContactSection(sec, siteData.settings);
      case 'custom_text': return buildCustomTextSection(sec);
      case 'custom_cards': return buildCustomCardsSection(sec);
      case 'custom_faq': return buildCustomFaqSection(sec);
      case 'custom_cta': return buildCustomCtaSection(sec);
      default: return '';
    }
  }).join('');

  container.innerHTML = html || '<div class="container" style="padding:120px 0;text-align:center;color:var(--text-muted);">Tüm bölümler gizlendi.</div>';

  renderProjectsContent(siteData.projects || []);
  renderBlogContent(siteData.posts || []);
  bindBookingWidget(siteData.settings);
  bindBeforeAfterSlider();
  bindMilestonesTrack(siteData.milestones || []);
  bindGuestbookForm(currentLang);
  bindScopeCalculator();
  bindContactForm(siteData.settings);
  renderNewsletterBand(siteData.settings);
  renderFooter(siteData.settings);
  setupScrollEffects();
  initCodeBackdrop();
  initHeroStudio({ lang: currentLang, settings: siteData.settings });
  initInteractiveCards();
  initAssistantWidget(siteData, currentLang, escapeHtml, pick);
  runIntroCurtain(siteData.settings, isPreview);

  document.getElementById('hero-cv-btn')?.addEventListener('click', () => {
    sendTrack('cv_download', 'cv', 'CV görüntülendi / indirildi');
  });
}

function setupGlobalEvents() {
  document.getElementById('mobile-toggle').addEventListener('click', () => {
    const drawer = document.getElementById('mobile-drawer');
    const open = drawer.classList.toggle('open');
    document.getElementById('mobile-toggle').setAttribute('aria-expanded', String(open));
  });

  document.querySelectorAll('#lang-switcher .lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLang = btn.dataset.lang === 'en' ? 'en' : 'tr';
      try { localStorage.setItem('site_lang', currentLang); } catch { /* ignore */ }
      renderSite();
    });
  });

  document.getElementById('visitor-theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('site_theme', next); } catch { /* ignore */ }
    if (siteData?.settings) applyThemeAndSeo(siteData.settings);
  });

  document.getElementById('modal-gallery-prev')?.addEventListener('click', () => showGallerySlide(currentGalleryIdx - 1));
  document.getElementById('modal-gallery-next')?.addEventListener('click', () => showGallerySlide(currentGalleryIdx + 1));

  document.getElementById('modal-close').addEventListener('click', closeModals);
  document.getElementById('post-modal-close').addEventListener('click', closeModals);
  document.getElementById('project-modal').addEventListener('click', (e) => { if (e.target.id === 'project-modal') closeModals(); });
  document.getElementById('post-modal').addEventListener('click', (e) => { if (e.target.id === 'post-modal') closeModals(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModals(); });

  document.getElementById('copy-post-link-btn').addEventListener('click', async () => {
    if (!currentOpenPost) return;
    const shareUrl = `${window.location.origin}/yazi/${currentOpenPost.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      document.getElementById('copy-post-link-btn').textContent = t('copied');
    } catch {
      document.getElementById('copy-post-link-btn').textContent = shareUrl;
    }
  });
}

async function checkAdminPill() {
  if (isPreview) return;
  try {
    const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => r.json());
    if (me.authenticated) document.getElementById('floating-admin-pill').hidden = false;
  } catch {
    // ignore
  }
}

async function init() {
  setupGlobalEvents();
  const endpoint = isPreview ? '/api/public/site?preview=1' : '/api/public/site?track=1';
  try {
    const res = await fetch(endpoint, { cache: 'no-store' });
    if (!res.ok) throw new Error('API error');
    siteData = await res.json();

    let savedLang = null;
    try { savedLang = localStorage.getItem('site_lang'); } catch { /* ignore */ }
    if (siteData.settings.i18n?.enabled === false) {
      currentLang = siteData.settings.i18n?.defaultLang === 'en' ? 'en' : 'tr';
    } else if (savedLang === 'en' || savedLang === 'tr') {
      currentLang = savedLang;
    } else {
      currentLang = siteData.settings.i18n?.defaultLang === 'en' ? 'en' : 'tr';
    }

    renderSite();
    checkAdminPill();

    // Auto-open blog article or project detail if navigated directly via SEO permalink
    const postMatch = window.location.pathname.match(/^\/(?:yazi|blog)\/([^/]+)$/);
    if (postMatch) {
      openPostModal(decodeURIComponent(postMatch[1]));
    } else {
      const prjMatch = window.location.pathname.match(/^\/(?:proje|project)\/([^/]+)$/);
      if (prjMatch) {
        const key = decodeURIComponent(prjMatch[1]);
        const found = (siteData.projects || []).find((p) => p.id === key || slugifyProject(p) === key);
        if (found) openProjectModal(found);
      }
    }
  } catch {
    document.getElementById('site-sections').innerHTML =
      '<div class="container" style="padding:120px 0;text-align:center;"><h2>İçerik yüklenemedi.</h2></div>';
  }
}

init();
