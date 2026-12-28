import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isCloudEnabled, cloudGetDb, cloudSaveDb } from './cloud.js';
import { generateIndexNowKey, isValidIndexNowKey } from './indexnow.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
export const DB_PATH = path.join(DATA_DIR, 'db.json');
export const UPLOADS_DIR = path.resolve(
  process.env.UPLOADS_DIR || path.join(ROOT_DIR, 'public', 'uploads')
);

export const ALLOWED_THEMES = new Set(['dark', 'light']);
export const ALLOWED_ACCENTS = new Set(['indigo', 'emerald', 'amber', 'coral', 'sky', 'violet', 'custom']);
export const ALLOWED_FONT_PAIRS = new Set(['modern', 'editorial', 'tech', 'humanist']);
export const ALLOWED_RADII = new Set(['sharp', 'rounded', 'pill']);
export const ALLOWED_CARD_STYLES = new Set(['solid', 'glass', 'bordered']);
export const ALLOWED_BG_PATTERNS = new Set(['glow', 'grid', 'dots', 'minimal']);
export const ALLOWED_PROJECT_STATUS = new Set(['published', 'draft']);
export const ALLOWED_PROJECT_STAGES = new Set(['live', 'in_progress', 'planned']);
export const ALLOWED_POST_STATUS = new Set(['published', 'draft']);
export const ALLOWED_MESSAGE_STATUS = new Set(['new', 'read', 'replied', 'archived']);
export const ALLOWED_BOOKING_STATUS = new Set(['pending', 'confirmed', 'cancelled', 'completed']);
export const ALLOWED_GUESTBOOK_STATUS = new Set(['pending', 'approved', 'rejected']);
export const ALLOWED_ICONS = new Set([
  'code',
  'palette',
  'compass',
  'layers',
  'rocket',
  'smartphone',
  'sparkles',
  'shield'
]);
export const ALLOWED_SOCIAL_PLATFORMS = new Set([
  'github',
  'linkedin',
  'instagram',
  'x',
  'behance',
  'youtube',
  'dribbble',
  'globe',
  'mail'
]);
export const ALLOWED_BUILTIN_SECTION_TYPES = new Set([
  'hero',
  'projects',
  'now',
  'before_after',
  'services',
  'blog',
  'milestones',
  'about',
  'testimonials',
  'guestbook',
  'booking',
  'contact'
]);
export const ALLOWED_CUSTOM_SECTION_TYPES = new Set([
  'custom_text',
  'custom_cards',
  'custom_faq',
  'custom_cta'
]);

const PLATFORM_DEFAULT_LABELS = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  x: 'X',
  behance: 'Behance',
  youtube: 'YouTube',
  dribbble: 'Dribbble',
  globe: 'Web Sitesi',
  mail: 'E-posta'
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function generateId(prefix = 'item') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function sanitizeString(value, maxLen = 500, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

export function sanitizeHexColor(value, fallback = '#6366f1') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

export function sanitizeSlug(value, fallback = 'yazi') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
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
    .slice(0, 80);
  return cleaned || fallback;
}

export function sanitizeAnchor(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .toLowerCase()
    .trim()
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g')
    .replaceAll('ı', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ş', 's')
    .replaceAll('ü', 'u')
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return cleaned || fallback;
}

export function sanitizeUrl(value, allowMailto = false) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const allowed = allowMailto
      ? ['http:', 'https:', 'mailto:']
      : ['http:', 'https:'];
    if (allowed.includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeTags(value, maxItems = 12, maxLen = 40) {
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeString(String(item ?? ''), maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return value
      .split(/[\n,]/)
      .map((item) => sanitizeString(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

export function sanitizeLineList(value, maxItems = 20, maxLen = 100) {
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeString(String(item ?? ''), maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return value
      .split('\n')
      .map((item) => sanitizeString(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

export function calcReadingTime(text) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function createEmptyAnalytics() {
  return {
    daily: [],
    projectClicks: {},
    postViews: {},
    devices: { desktop: 0, mobile: 0, tablet: 0 },
    referrers: {},
    visitorHashes: {},
    knownVisitors: [],
    recentEvents: []
  };
}

export function createSeedAnalytics() {
  return createEmptyAnalytics();
}

export function recordAnalyticsEvent(db, {
  type,
  id = '',
  label = '',
  device = 'desktop',
  visitorHash = '',
  referrer = 'Doğrudan'
}) {
  if (!db.analytics || typeof db.analytics !== 'object') {
    db.analytics = createEmptyAnalytics();
  }
  if (!db.stats || typeof db.stats !== 'object') {
    db.stats = { views: 0, uniqueVisitors: 0 };
  }
  const key = todayKey();
  if (!Array.isArray(db.analytics.daily)) db.analytics.daily = [];
  let bucket = db.analytics.daily.find((d) => d.date === key);
  if (!bucket) {
    bucket = {
      date: key,
      views: 0,
      uniqueVisitors: 0,
      projectClicks: 0,
      postReads: 0,
      contacts: 0,
      bookings: 0,
      cvDownloads: 0
    };
    db.analytics.daily.push(bucket);
    db.analytics.daily.sort((a, b) => a.date.localeCompare(b.date));
    if (db.analytics.daily.length > 90) {
      db.analytics.daily = db.analytics.daily.slice(-90);
    }
  }

  if (!db.analytics.devices) db.analytics.devices = { desktop: 0, mobile: 0, tablet: 0 };
  if (!db.analytics.projectClicks) db.analytics.projectClicks = {};
  if (!db.analytics.postViews) db.analytics.postViews = {};
  if (!db.analytics.referrers) db.analytics.referrers = {};
  if (!db.analytics.visitorHashes || typeof db.analytics.visitorHashes !== 'object') {
    db.analytics.visitorHashes = {};
  }
  if (!Array.isArray(db.analytics.knownVisitors)) db.analytics.knownVisitors = [];
  if (!Array.isArray(db.analytics.recentEvents)) db.analytics.recentEvents = [];

  const dev = device === 'mobile' || device === 'tablet' ? device : 'desktop';

  if (type === 'view') {
    bucket.views += 1;
    db.analytics.devices[dev] = (Number(db.analytics.devices[dev]) || 0) + 1;
    db.stats.views = (Number(db.stats.views) || 0) + 1;

    const cleanRef = sanitizeString(referrer, 80, 'Doğrudan') || 'Doğrudan';
    db.analytics.referrers[cleanRef] = (Number(db.analytics.referrers[cleanRef]) || 0) + 1;

    if (visitorHash) {
      if (!Array.isArray(db.analytics.visitorHashes[key])) {
        db.analytics.visitorHashes[key] = [];
      }
      if (!db.analytics.visitorHashes[key].includes(visitorHash)) {
        db.analytics.visitorHashes[key].push(visitorHash);
        if (db.analytics.visitorHashes[key].length > 5000) {
          db.analytics.visitorHashes[key] = db.analytics.visitorHashes[key].slice(-5000);
        }
        bucket.uniqueVisitors = (Number(bucket.uniqueVisitors) || 0) + 1;
      }
      if (!db.analytics.knownVisitors.includes(visitorHash)) {
        db.analytics.knownVisitors.push(visitorHash);
        if (db.analytics.knownVisitors.length > 10000) {
          db.analytics.knownVisitors = db.analytics.knownVisitors.slice(-10000);
        }
        db.stats.uniqueVisitors = (Number(db.stats.uniqueVisitors) || 0) + 1;
      }
      // Keep only last 30 days of daily visitor hash buckets
      const hashKeys = Object.keys(db.analytics.visitorHashes).sort();
      while (hashKeys.length > 30) {
        const oldest = hashKeys.shift();
        delete db.analytics.visitorHashes[oldest];
      }
    }
  } else if (type === 'project_click') {
    bucket.projectClicks += 1;
    if (id) db.analytics.projectClicks[id] = (Number(db.analytics.projectClicks[id]) || 0) + 1;
  } else if (type === 'post_read') {
    bucket.postReads += 1;
    if (id) db.analytics.postViews[id] = (Number(db.analytics.postViews[id]) || 0) + 1;
  } else if (type === 'contact') {
    bucket.contacts += 1;
  } else if (type === 'booking') {
    bucket.bookings += 1;
  } else if (type === 'cv_download') {
    bucket.cvDownloads += 1;
  } else if (type === 'newsletter') {
    bucket.subscribers = (Number(bucket.subscribers) || 0) + 1;
  } else if (type === 'guestbook') {
    bucket.guestbook = (Number(bucket.guestbook) || 0) + 1;
  }

  db.analytics.recentEvents.unshift({
    type,
    label: sanitizeString(label || type, 120),
    device: dev,
    at: new Date().toISOString()
  });
  if (db.analytics.recentEvents.length > 40) {
    db.analytics.recentEvents = db.analytics.recentEvents.slice(0, 40);
  }
}

export function createDefaultSections() {
  return [
    {
      id: 'sec_hero',
      type: 'hero',
      builtin: true,
      visible: true,
      anchor: 'ust',
      eyebrow: '',
      eyebrowEn: '',
      title: 'Giriş (Hero)',
      titleEn: 'Hero',
      description: '',
      descriptionEn: ''
    },
    {
      id: 'sec_projects',
      type: 'projects',
      builtin: true,
      visible: true,
      anchor: 'projeler',
      eyebrow: 'Seçili İşler',
      eyebrowEn: 'Selected Work',
      title: 'Öne Çıkan Projeler',
      titleEn: 'Featured Projects',
      description: 'Geliştirdiğim gerçek yazılım, otomasyon ve web projeleri.',
      descriptionEn: 'Real software, automation, and web projects I have built.'
    },
    {
      id: 'sec_now',
      type: 'now',
      builtin: true,
      visible: true,
      anchor: 'su-an',
      eyebrow: 'Canlı Stüdyo',
      eyebrowEn: 'Live Studio',
      title: 'Şu An Ne Üzerinde Çalışıyorum?',
      titleEn: 'What I Am Building Now',
      description: 'Güncel odağım, aktif geliştirilen sistemler ve ilerleme durumları.',
      descriptionEn: 'Current focus, active systems in progress, and live completion status.'
    },
    {
      id: 'sec_before_after',
      type: 'before_after',
      builtin: true,
      visible: true,
      anchor: 'fark',
      eyebrow: 'Önce / Sonra',
      eyebrowEn: 'Before / After',
      title: 'Süreç ve Arayüz Farkını Canlı Gör',
      titleEn: 'Slide to Compare Before & After',
      description: 'Ortadaki kolu sağa-sola kaydırarak manuel süreçten modern otomasyona geçişi incele.',
      descriptionEn: 'Drag the handle to compare manual workflows against modern automated systems.'
    },
    {
      id: 'sec_services',
      type: 'services',
      builtin: true,
      visible: true,
      anchor: 'hizmetler',
      eyebrow: 'Nasıl Yardımcı Olabilirim?',
      eyebrowEn: 'Capabilities',
      title: 'Hizmetler',
      titleEn: 'Services',
      description: 'İhtiyacınıza göre uçtan uca ürün geliştirme veya odaklanmış danışmanlık paketleri.',
      descriptionEn: 'End-to-end product development or focused technical consulting packages.'
    },
    {
      id: 'sec_process',
      type: 'custom_cards',
      builtin: false,
      visible: true,
      anchor: 'surec',
      eyebrow: 'Çalışma Süreci',
      eyebrowEn: 'Workflow',
      title: 'Nasıl Çalışıyorum?',
      titleEn: 'How I Work',
      description: 'Fikirden canlı yayına kadar şeffaf ve adım adım ilerleyen geliştirme akışı.',
      descriptionEn: 'A transparent, step-by-step delivery workflow from discovery to launch.',
      items: [
        {
          id: 'prc_1',
          subtitle: '01 · Keşif & Kapsam',
          title: 'İhtiyaç Analizi',
          text: 'Hedefi, kullanıcı akışını ve teknik gereksinimleri netleştirip yazılı bir yol haritası çıkarıyorum.',
          image: '',
          url: '',
          urlLabel: ''
        },
        {
          id: 'prc_2',
          subtitle: '02 · Tasarım & Akış',
          title: 'Arayüz & Prototip',
          text: 'Sade, mobil uyumlu ve hızlı kullanılan ekran yapısını kodlamadan önce birlikte onaylıyoruz.',
          image: '',
          url: '',
          urlLabel: ''
        },
        {
          id: 'prc_3',
          subtitle: '03 · Geliştirme & Test',
          title: 'Temiz Kod & Otomasyon',
          text: 'Güvenli, bakımı kolay altyapıyla sistemi kurup masaüstü ve mobil cihazlarda test ediyorum.',
          image: '',
          url: '',
          urlLabel: ''
        },
        {
          id: 'prc_4',
          subtitle: '04 · Canlı Yayın & Destek',
          title: 'Yayın & Takip',
          text: 'Canlıya alma, analitik kurulumu, mobil yönetim erişimi ve teslim sonrası destek sağlıyorum.',
          image: '',
          url: '',
          urlLabel: ''
        }
      ]
    },
    {
      id: 'sec_blog',
      type: 'blog',
      builtin: true,
      visible: true,
      anchor: 'blog',
      eyebrow: 'Yazılar & Notlar',
      eyebrowEn: 'Articles & Notes',
      title: 'Blog',
      titleEn: 'Blog',
      description: 'Tasarım, yazılım ve ürün geliştirme üzerine paylaştığım deneyimler ve rehberler.',
      descriptionEn: 'Thoughts, guides, and practical notes on design, engineering, and shipping products.'
    },
    {
      id: 'sec_milestones',
      type: 'milestones',
      builtin: true,
      visible: true,
      anchor: 'yolculuk',
      eyebrow: 'Gelişim Hikâyesi',
      eyebrowEn: 'Journey',
      title: 'Kilometre Taşları',
      titleEn: 'Milestones',
      description: 'Fikirden canlıya uzanan gerçek proje ve üretim adımlarım.',
      descriptionEn: 'Key moments across the tools and platforms I have designed and shipped.'
    },
    {
      id: 'sec_about',
      type: 'about',
      builtin: true,
      visible: true,
      anchor: 'hakkimda',
      eyebrow: 'Hakkımda',
      eyebrowEn: 'About',
      title: 'Estetik duyarlılığı mühendislik disipliniyle birleştiriyorum.',
      titleEn: 'Combining aesthetic clarity with engineering discipline.',
      description: '',
      descriptionEn: ''
    },
    {
      id: 'sec_testimonials',
      type: 'testimonials',
      builtin: true,
      visible: true,
      anchor: 'referanslar',
      eyebrow: 'Müşteri Görüşleri',
      eyebrowEn: 'Testimonials',
      title: 'Birlikte Çalıştığım Ekipler',
      titleEn: 'What Teams Say',
      description: '',
      descriptionEn: ''
    },
    {
      id: 'sec_guestbook',
      type: 'guestbook',
      builtin: true,
      visible: true,
      anchor: 'ziyaretci-defteri',
      eyebrow: 'Geri Bildirim Duvarı',
      eyebrowEn: 'Guestbook',
      title: 'Ziyaretçi Defteri',
      titleEn: 'Visitor Guestbook',
      description: 'Site veya projeler hakkında kısa bir not bırakabilirsin; onaylanan notlar burada yayınlanır.',
      descriptionEn: 'Leave a quick note about the site or projects; approved notes appear here.'
    },
    {
      id: 'sec_booking',
      type: 'booking',
      builtin: true,
      visible: true,
      anchor: 'randevu',
      eyebrow: 'Online Görüşme',
      eyebrowEn: 'Book a Call',
      title: 'Toplantı Planla',
      titleEn: 'Schedule a Call',
      description: 'Uygun gün ve saati seçerek takvimime doğrudan görüşme talebi bırakın.',
      descriptionEn: 'Pick a suitable day and time slot to request an online intro call.'
    },
    {
      id: 'sec_faq',
      type: 'custom_faq',
      builtin: false,
      visible: true,
      anchor: 'sss',
      eyebrow: 'Merak Edilenler',
      eyebrowEn: 'FAQ',
      title: 'Sıkça Sorulan Sorular',
      titleEn: 'Frequently Asked Questions',
      description: 'Çalışma şeklim, teslim süreci ve destek kapsamı hakkında kısa yanıtlar.',
      descriptionEn: 'Quick answers about workflow, timelines, and post-launch support.',
      items: [
        {
          id: 'faq_1',
          question: 'Bir web sitesi veya otomasyon projesi ne kadar sürede teslim edilir?',
          answer: 'Kapsama göre tanıtım sitesi ve portföy projeleri genellikle 1–2 hafta, özel yönetim paneli veya otomasyon sistemleri 3–6 hafta içinde tamamlanır.'
        },
        {
          id: 'faq_2',
          question: 'Site içeriğini kendim güncelleyebilir miyim?',
          answer: 'Evet. Kurduğum her dinamik sitede metinleri, görselleri, projeleri ve görünürlüğü kod yazmadan güncelleyebileceğiniz sade bir yönetim portalı bulunur.'
        },
        {
          id: 'faq_3',
          question: 'Site ve yönetim paneli telefonumda sorunsuz çalışır mı?',
          answer: 'Tüm arayüzler mobil öncelikli tasarlanır. Ayrıca iPhone’da doğrudan ana ekrana eklenebilen özel mobil yönetim uygulaması (/app) ile anlık müdahale edilebilir.'
        },
        {
          id: 'faq_4',
          question: 'Yayın sonrasında teknik destek sağlıyor musunuz?',
          answer: 'Evet. Teslim sonrasında hata düzeltme, küçük içerik düzenlemeleri ve performans takibi için destek vermeye devam ediyorum.'
        }
      ]
    },
    {
      id: 'sec_contact',
      type: 'contact',
      builtin: true,
      visible: true,
      anchor: 'iletisim',
      eyebrow: 'İletişim',
      eyebrowEn: 'Contact',
      title: 'Bir Projeniz mi Var?',
      titleEn: 'Have a Project in Mind?',
      description: 'Kısa bir özet bırakın, genellikle 1 iş günü içinde dönüş yaparım.',
      descriptionEn: 'Share a brief summary and I will usually get back within 1 business day.'
    }
  ];
}

export function createSeedPosts() {
  const now = new Date();
  const isoAgo = (days) => new Date(now.getTime() - days * 86400000).toISOString();
  return [
    {
      id: 'post_nos_mimarisi',
      slug: 'nos-nobet-olusturma-sistemi-adil-dagilim-mimarisi',
      title: 'NOS Nöbet Oluşturma Sisteminde Adil Dağılım Mimarisi',
      titleEn: 'Fair Shift Distribution Architecture in NOS',
      excerpt: 'Nöbet çizelgesi hazırlarken çakışmaları önleyen ve iş yükünü dengeli dağıtan otomasyon yaklaşımım.',
      excerptEn: 'How I designed a rule-driven scheduling engine that prevents conflicts and balances shifts fairly.',
      content: `Nöbet çizelgesini elle hazırlamak hem zaman alır hem de hafta sonu veya ardışık gün çakışmaları yüzünden kolayca hata üretir.

## 1. Kural ve Kısıt Katmanı
**NOS — Nöbet Oluşturma Sistemi** üzerinde çalışırken önce tüm zorunlu kuralları netleştirdik:
- Aynı kişinin uygunsuz veya izinli güne atanmaması
- Hafta içi ve hafta sonu nöbet sayılarının dengeli tutulması
- Ardışık gün dinlenme aralıklarının korunması

## 2. Çakışma Önleme ve Önceliklendirme
Her gün için aday listesi filtrelenir; toplam nöbet yükü en düşük ve son nöbetinden en uzun süre geçmiş kişi öncelikli seçilir.

## 3. İnsan Kontrolü ve Hızlı Müdahale
Otomasyon nihai kararı kolaylaştırır ama operatöre son sözü bırakır: oluşturulan çizelge üzerinde elle düzeltme yapıldığında sistem kuralları yeniden doğrular.

> İyi bir otomasyon aracı yalnızca hız kazandırmaz; hatayı en baştan imkânsız hale getirir.`,
      contentEn: `Manual shift scheduling is slow and prone to conflicts across weekends and consecutive days.

## 1. Rules & Constraints Layer
When building **NOS**, core rules are separated clearly:
- Respect leave and unavailable days
- Balance weekday and weekend shift totals evenly
- Preserve rest intervals between consecutive shifts

## 2. Fair Scoring
For each open day, eligible candidates are ranked by lowest accumulated load and longest gap since their last duty.

## 3. Human Oversight
Generated rosters remain editable while preserving real-time conflict validation.`,
      category: 'Otomasyon',
      tags: ['NOS', 'Otomasyon', 'Algoritma'],
      coverImage: '/assets/project-nos.svg',
      readingTime: 3,
      status: 'published',
      featured: true,
      views: 0,
      publishedAt: isoAgo(5),
      createdAt: isoAgo(5),
      updatedAt: isoAgo(5)
    },
    {
      id: 'post_sifir_bagimlilik_cms',
      slug: 'sifir-bagimlilikla-kisisel-portfoy-ve-yonetim-portali',
      title: 'Sıfır Bağımlılıkla Kendi Yönetim Portalımı Nasıl Kurdum?',
      titleEn: 'Building a Zero-Dependency Portfolio & CMS Portal',
      excerpt: 'Ağır frameworkler yerine yalnızca Node.js yerleşik modülleriyle hızlı, güvenli ve mobil uyumlu CMS tasarlamak.',
      excerptEn: 'Designing a fast, secure, mobile-ready CMS using only native Node.js modules.',
      content: `Kişisel bir portföy ve yönetim paneli için onlarca paket kurmak çoğu zaman gereksiz bakım yükü yaratır.

## Neden Sıfır Bağımlılık?
- Saniyeler içinde ayağa kalkan sade sunucu (\`node server.js\`)
- \`node:crypto\` ile \`scrypt\` şifre özetleme ve \`HttpOnly\` oturum yönetimi
- Güvenli \`escapeHtml\` ve URL doğrulama ile doğrudan kontrol

## Tek Panelden Tam Hakimiyet
Sayfa bölümleri, tema renkleri, TR/EN metinler, randevu takvimi, blog yazıları, gelen mesajlar ve gerçek zamanlı analitik aynı sade mimari üzerinde çalışıyor.

## iPhone Üzerinden Anlık Kontrol
Özel \`/app\` mobil uygulaması sayesinde bilgisayar başında olmadan da siteyi izlemek, bakım modunu açmak veya gelen taleplere yanıt vermek mümkün.`,
      contentEn: `Shipping dozens of heavy packages for a personal portfolio often adds more maintenance burden than value.

## Why Zero Dependencies?
- Instant boot with native Node.js modules
- \`scrypt\` password hashing via \`node:crypto\` and \`HttpOnly\` sessions
- Strict HTML escaping and URL validation built in

## Mobile-First Control
With the dedicated \`/app\` companion PWA, you can monitor visits and act on incoming leads straight from an iPhone.`,
      category: 'Mühendislik',
      tags: ['Node.js', 'CMS', 'Güvenlik'],
      coverImage: '/assets/project-portal.svg',
      readingTime: 3,
      status: 'published',
      featured: false,
      views: 0,
      publishedAt: isoAgo(12),
      createdAt: isoAgo(12),
      updatedAt: isoAgo(12)
    },
    {
      id: 'post_upstash_bulut_kalicilik',
      slug: 'render-ve-upstash-redis-ile-ucretsiz-bulut-kaliciligi',
      title: 'Render ve Upstash Redis ile Ücretsiz Bulut Kalıcılığı',
      titleEn: 'Free Cloud Persistence with Render & Upstash Redis',
      excerpt: 'Ücretsiz barındırma ortamlarında yeniden başlatma sonrası veri ve görsellerin kaybolmasını nasıl önledim?',
      excerptEn: 'Preventing data and uploaded media loss across free-tier container restarts using Upstash Redis REST API.',
      content: `Ücretsiz bulut servislerinde diskler genellikle geçicidir; sunucu uyuduğunda veya güncellendiğinde yerel dosyalar sıfırlanabilir.

## Çözüm: Hafif REST Tabanlı Bulut Katmanı
Ekstra SDK kurmadan doğrudan **Upstash Redis REST API** ile iletişim kuran küçük bir \`lib/cloud.js\` modülü yazdım:
- Tüm veritabanı değişiklikleri sıralı kuyrukla atomik olarak kaydedilir
- Yüklenen görseller ve PDF dosyaları 360 KB parçalar halinde bulutta saklanır
- Sunucu sıfırlansa bile açılışta veriler otomatik geri yüklenir

## Sıfır Sahte Veri İlkesi
Gerçek ziyaretçiler, tekil cihazlar ve yönlendirme kaynakları güvenilir biçimde biriksin diye kalıcılık katmanı uçtan uca otomatik testle doğrulandı.`,
      contentEn: `Free hosting containers often have ephemeral filesystems that reset on every deploy or restart.

## Solution: Lean REST Cloud Layer
A tiny zero-dependency \`lib/cloud.js\` adapter syncs everything over the **Upstash Redis REST API**:
- Serialized write queue keeps database state consistent
- Uploaded images and PDFs are persisted in 360 KB chunks
- Restarts recover all records and media automatically`,
      category: 'Altyapı',
      tags: ['Render', 'Upstash Redis', 'Bulut'],
      coverImage: '/assets/project-1.svg',
      readingTime: 2,
      status: 'published',
      featured: false,
      views: 0,
      publishedAt: isoAgo(20),
      createdAt: isoAgo(20),
      updatedAt: isoAgo(20)
    },
    {
      id: 'post_ozel_web_yazilimi_rehberi',
      slug: 'ozel-web-yazilimi-ve-yonetim-paneli-secimi-rehberi',
      title: 'Özel Web Yazılımı mı Hazır Şablon mu? İşletmeler İçin Teknik Rehber',
      titleEn: 'Custom Web Software vs Templates: A Technical Guide for Teams',
      excerpt: 'Hız, güvenlik, teknik SEO ve yönetilebilirlik açısından özel web yazılımı ile hazır şablonların gerçek karşılaştırması.',
      excerptEn: 'A practical comparison of custom web applications versus templates across speed, security, SEO, and maintainability.',
      content: `Bir web sitesi veya işletme paneli yaptırırken en sık sorulan soru şudur: hazır bir şablon mu kullanmalıyım, yoksa ihtiyaca özel yazılım mı geliştirmeliyim?

## 1. Hız ve Teknik SEO Performansı
Hazır şablonlar çoğu zaman kullanılmayan eklentiler ve ağır kütüphanelerle birlikte gelir. Özel geliştirilen **Node.js** veya modern web uygulamalarında yalnızca gerekli kod çalışır; sayfalar daha hızlı açılır ve arama motorları içeriği temiz HTML ile doğrudan okur.

## 2. Güvenlik ve Bakım Yükü
Çok kullanılan hazır sistemlerde eklenti güncellemeleri ve bilinen açıklar sürekli takip gerektirir. Sade, az bağımlılıklı bir mimaride saldırı yüzeyi küçüktür ve kontrol tamamen sizdedir.

## 3. Gerçek İş Akışına Uyum
Hazır paneller genellikle sizi kendi kalıbına uydurmaya çalışır. Özel yönetim portalı ise yalnızca sizin kullandığınız alanları, randevu akışını, bildirimleri ve raporları tek ekranda sunar.

## Ne Zaman Hangisini Seçmeli?
- **Kısa ömürlü basit tanıtım sayfası:** Hazır çözüm yeterli olabilir.
- **Büyüyen marka, otomasyon, randevu veya özel yönetim paneli:** Özel web yazılımı uzun vadede daha hızlı, güvenli ve esnek bir yatırımdır.`,
      contentEn: `When planning a website or internal dashboard, teams often weigh ready-made templates against custom web development.

## 1. Speed & Technical SEO
Templates frequently ship unused plugins and bloated bundles. Custom web apps load only what they need, delivering faster pages and clean semantic HTML for search engines.

## 2. Security & Maintenance
Popular plugin ecosystems demand constant patching. A lean, low-dependency codebase keeps the attack surface small and fully under your control.

## 3. Fit to Real Workflows
Custom admin portals reflect your actual business flow — bookings, content, leads, and alerts — without forcing awkward workarounds.`,
      category: 'Web Yazılım',
      tags: ['Web Yazılım', 'CMS', 'SEO', 'Performans'],
      coverImage: '/assets/project-portal.svg',
      readingTime: 4,
      status: 'published',
      featured: false,
      views: 0,
      publishedAt: isoAgo(3),
      createdAt: isoAgo(3),
      updatedAt: isoAgo(3)
    },
    {
      id: 'post_isletmeler_icin_yazilim_otomasyonu',
      slug: 'isletmeler-icin-yazilim-otomasyonu-manuel-sureclerden-kurtulmak',
      title: 'İşletmeler İçin Yazılım Otomasyonu: Manuel Tablolardan Hızlı Sistemlere',
      titleEn: 'Software Automation for Teams: Moving Beyond Manual Spreadsheets',
      excerpt: 'Tekrarlayan çizelge, nöbet, rapor ve bildirim süreçlerini özel otomasyon yazılımlarıyla dakikalara indirme yaklaşımı.',
      excerptEn: 'How custom rule-based automation replaces error-prone manual schedules, spreadsheets, and repetitive reporting.',
      content: `Birçok ekip hâlâ nöbet çizelgelerini, iş takibini veya günlük raporları dağınık tablolar üzerinden elle yönetiyor. Küçük gibi görünen bu işler her hafta saatler alır ve hata riskini büyütür.

## 1. Otomasyona En Uygun Süreçler
- Tekrarlayan kural ve kısıt kontrolleri (**ör. NOS Nöbet Oluşturma Sistemi**)
- Form veya randevu geldiğinde anlık **Telegram / Webhook** bildirimi
- Tek tıkla dışa aktarılabilen listeler ve özet raporlar

## 2. Kural Motoru + İnsan Onayı
İyi bir otomasyon sistemi karmaşık hesapları saniyeler içinde yapar; fakat son kontrolü her zaman kullanıcıya bırakır. Elle değişiklik yapıldığında çakışmalar anında yeniden kontrol edilir.

## 3. Ölçülebilir Kazanım
Amaç teknolojiyi karmaşıklaştırmak değil, ekibin enerjisini tekrarlayan tablo işlerinden kurtarıp asıl üretime yönlendirmektir.

> Tekrarlayan her manuel kontrol, otomasyona dönüştürülmeyi bekleyen bir yazılım fırsatıdır.`,
      contentEn: `Many teams still run schedules, checklists, and daily reporting in disconnected spreadsheets — losing hours every week to manual checks.

## 1. Best Candidates for Automation
- Rule-heavy scheduling and conflict checks (such as **NOS**)
- Instant **Telegram / Webhook** alerts on new leads or bookings
- One-click exports and clean operational dashboards

## 2. Rule Engine + Human Control
Good automation handles heavy constraints in seconds while letting operators review and adjust final schedules with live validation.`,
      category: 'Otomasyon',
      tags: ['Otomasyon Yazılımı', 'Özel Yazılım', 'Verimlilik', 'Node.js'],
      coverImage: '/assets/project-nos.svg',
      readingTime: 4,
      status: 'published',
      featured: false,
      views: 0,
      publishedAt: isoAgo(2),
      createdAt: isoAgo(2),
      updatedAt: isoAgo(2)
    }
  ];
}

export function createSeedBookings() {
  return [];
}

export function createDefaultEnSettings() {
  return {
    role: 'Product Designer & Full-Stack Developer',
    availabilityLabel: 'Available for new projects',
    headerCtaLabel: 'Get a Quote',
    hero: {
      badge: 'Based in Erzurum, Turkey',
      headline: 'Designing clean, fast, and memorable digital experiences for modern brands.',
      subtitle:
        'From concept to launch, I partner with startups and teams on product design, web engineering, and scalable design systems.',
      primaryCta: 'View Projects',
      secondaryCta: 'Start a Project'
    },
    about: {
      heading: 'Combining aesthetic clarity with engineering discipline.',
      bioTitle: 'About Me',
      experienceTitle: 'Experience Timeline',
      bio:
        'I design and build practical web applications, automation tools, and manageable digital platforms with a focus on clean interfaces, performance, and maintainability.'
    },
    contact: {
      cardTitle: 'Direct Contact',
      cardSubtitle:
        'Fill out the form for a new web product, UI redesign, or technical consulting inquiry — or reach out directly below.',
      submitLabel: 'Send Message',
      successMessage: 'Thank you! Your message has been sent. I will get back to you shortly.'
    },
    footerText: '© 2026 Emre Aras. All rights reserved.',
    seo: {
      title: 'Emre Aras — Full-Stack Software Developer | Web Apps & Automation',
      description: 'Full-stack software developer Emre Aras: Node.js & React web applications, custom CMS portals, NOS shift scheduling automation, and UI/UX engineering.'
    }
  };
}

export function createDefaultBookingSettings() {
  return {
    enabled: true,
    durationMinutes: 30,
    workingDays: [1, 2, 3, 4, 5],
    slots: ['10:00', '11:30', '14:00', '15:30', '17:00'],
    meetingTypes: [
      'Ücretsiz Ön Görüşme (30 dk)',
      'Proje Keşif Toplantısı (45 dk)',
      'Teknik Danışmanlık (60 dk)'
    ],
    timezone: 'Europe/Istanbul',
    note: 'Görüşmeler Google Meet veya Zoom üzerinden çevrimiçi yapılır.'
  };
}

export function createDefaultCvSettings() {
  return {
    enabled: true,
    buttonLabel: 'CV İndir',
    buttonLabelEn: 'Download CV',
    mode: 'auto',
    uploadedUrl: '',
    summary:
      'Web uygulamaları, otomasyon sistemleri ve içerik yönetim portalları geliştiren yazılım ve dijital ürün geliştiricisi. Karmaşık iş akışlarını sade, hızlı ve güvenilir arayüzlere dönüştürmeye odaklanıyorum.',
    summaryEn:
      'Software and digital product developer building web applications, automation systems, and content management portals focused on clarity, speed, and reliability.',
    education: [],
    languages: [
      { id: 'lng_tr', name: 'Türkçe', level: 'Ana Dil' },
      { id: 'lng_en', name: 'İngilizce', level: 'İleri Düzey (C1)' }
    ],
    certifications: []
  };
}

export function createSeedData(existingAuth = null) {
  const now = new Date();
  const isoAgo = (days) => new Date(now.getTime() - days * 86400000).toISOString();
  const initUser = sanitizeString(process.env.ADMIN_USERNAME, 64, 'admin') || 'admin';
  const initPass = typeof process.env.ADMIN_PASSWORD === 'string' && process.env.ADMIN_PASSWORD.length >= 4
    ? process.env.ADMIN_PASSWORD
    : 'admin123';
  const isDefault = initUser === 'admin' && initPass === 'admin123';

  return {
    auth: existingAuth || {
      username: initUser,
      passwordHash: hashPassword(initPass),
      isDefault,
      updatedAt: now.toISOString()
    },
    settings: {
      ownerName: 'Emre Aras',
      role: 'Ürün Tasarımcısı & Full-Stack Geliştirici',
      monogram: 'EA',
      avatar: '/assets/avatar-default.svg',
      availability: {
        available: true,
        label: 'Yeni projelere açığım'
      },
      header: {
        showCta: true,
        ctaLabel: 'Teklif Al',
        ctaUrl: '#iletisim'
      },
      navLinks: [
        { id: 'nav_projects', label: 'Projeler', labelEn: 'Projects', url: '#projeler', newTab: false },
        { id: 'nav_services', label: 'Hizmetler', labelEn: 'Services', url: '#hizmetler', newTab: false },
        { id: 'nav_blog', label: 'Blog', labelEn: 'Blog', url: '#blog', newTab: false },
        { id: 'nav_about', label: 'Hakkımda', labelEn: 'About', url: '#hakkimda', newTab: false },
        { id: 'nav_booking', label: 'Randevu', labelEn: 'Book Call', url: '#randevu', newTab: false },
        { id: 'nav_contact', label: 'İletişim', labelEn: 'Contact', url: '#iletisim', newTab: false }
      ],
      hero: {
        badge: 'Palandöken, Erzurum',
        headline: 'Markalar için sade, hızlı ve akılda kalıcı dijital deneyimler tasarlıyorum.',
        subtitle:
          'Fikir aşamasından canlı yayına kadar ürün tasarımı, arayüz geliştirme ve tasarım sistemleri konularında girişimlerle ve ekiplerle çalışıyorum.',
        primaryCta: 'Projeleri İncele',
        primaryCtaUrl: '#projeler',
        secondaryCta: 'Teklif Al',
        secondaryCtaUrl: '#iletisim'
      },
      about: {
        heading: 'Estetik duyarlılığı mühendislik disipliniyle birleştiriyorum.',
        bioTitle: 'Kısaca Ben',
        experienceTitle: 'Deneyim Zaman Çizelgesi',
        bio:
          'Web uygulamaları, otomasyon sistemleri ve yönetilebilir dijital platformlar geliştiriyorum. Karmaşık süreçleri sade, hızlı ve güvenilir kullanıcı deneyimlerine dönüştürmeye odaklanıyorum.',
        stats: []
      },
      contact: {
        email: 'arase992@gmail.com',
        phone: '',
        location: 'Palandöken, Erzurum',
        cardTitle: 'Doğrudan İletişim',
        cardSubtitle:
          'Yeni bir web ürünü, arayüz yenileme veya danışmanlık talebiniz için formu doldurabilir ya da aşağıdaki kanallardan ulaşabilirsiniz.',
        submitLabel: 'Mesaj Gönder',
        successMessage:
          'Teşekkürler! Mesajınız başarıyla iletildi. En kısa sürede dönüş yapacağım.',
        projectTypes: [
          'Web Geliştirme',
          'UI/UX Tasarım',
          'Marka Kimliği',
          'Teknik Danışmanlık',
          'Diğer'
        ],
        budgetOptions: [
          'Belirtilmedi',
          '₺20.000 altı',
          '₺20.000 — ₺40.000',
          '₺40.000 — ₺70.000',
          '₺70.000+'
        ]
      },
      socialLinks: [
        { id: 'soc_github', platform: 'github', label: 'GitHub', url: 'https://github.com/arasemreo' },
        { id: 'soc_instagram', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/arasemreo' },
        { id: 'soc_x', platform: 'x', label: 'X', url: 'https://x.com/arasemreo' }
      ],
      theme: {
        mode: 'dark',
        accent: 'indigo',
        customColor: '#6366f1',
        fontPair: 'modern',
        radius: 'rounded',
        cardStyle: 'solid',
        bgPattern: 'glow'
      },
      i18n: {
        enabled: true,
        defaultLang: 'tr'
      },
      en: createDefaultEnSettings(),
      booking: createDefaultBookingSettings(),
      cv: createDefaultCvSettings(),
      whatsapp: {
        enabled: true,
        phone: '',
        label: 'WhatsApp',
        message: 'Merhaba Emre, bir proje hakkında görüşmek istiyorum.'
      },
      notifications: {
        enabled: true,
        telegramBotToken: '',
        telegramChatId: '',
        webhookUrl: '',
        onContact: true,
        onBooking: true
      },
      calculator: {
        enabled: true
      },
      announcement: {
        enabled: false,
        text: '',
        textEn: '',
        url: ''
      },
      maintenance: {
        enabled: false,
        title: 'Kısa Bakım Çalışması',
        message: 'Sitemiz şu an güncelleniyor. Çok yakında tekrar yayındayız.'
      },
      newsletter: {
        enabled: true,
        eyebrow: 'Güncellemeler',
        eyebrowEn: 'Newsletter',
        title: 'Yeni Projelerden Haberdar Ol',
        titleEn: 'Stay Updated on New Projects',
        description: 'Yeni ücretsiz araçlar, otomasyon şablonları ve teknik rehberler yayınlandığında ilk sen haberdar ol. Spam yok.',
        descriptionEn: 'Be first to get new free tools, automation templates, and technical guides. No spam.',
        buttonLabel: 'Abone Ol',
        buttonLabelEn: 'Subscribe'
      },
      intro: {
        enabled: true,
        tagline: 'EMRE ARAS · STUDIO'
      },
      assistant: {
        enabled: true,
        name: 'Emre Asistan',
        greeting: 'Merhaba! Ben Emre Asistan. Projeler, NOS Nöbet Sistemi, hizmetler veya iletişim hakkında istediğini sorabilirsin.',
        greetingEn: 'Hi! I am Emre Assistant. Ask me about projects, NOS, services, or getting in touch.',
        customQa: []
      },
      now: {
        focus: 'NOS Otomasyon Geliştirmeleri & Kişisel Web Stüdyosu',
        focusEn: 'NOS Automation Refinements & Personal Web Studio',
        updatedAt: now.toISOString().slice(0, 10),
        items: [
          {
            id: 'now_1',
            title: 'NOS — Nöbet Oluşturma Sistemi',
            status: 'Aktif',
            progress: 85,
            note: 'Adil dağılım kuralları ve çakışma kontrolleri iyileştiriliyor.'
          },
          {
            id: 'now_2',
            title: 'Emre Aras Web & Yönetim Portalı',
            status: 'Aktif',
            progress: 94,
            note: 'Etkileşimli deneyim, canlı asistan ve içerik araçları ekleniyor.'
          },
          {
            id: 'now_3',
            title: 'Aras AI Platform Prototipi',
            status: 'Sırada',
            progress: 55,
            note: 'Müşteri portalı ve yapay zeka destek akışları geliştiriliyor.'
          }
        ]
      },
      beforeAfter: {
        beforeLabel: 'Önce · Manuel Süreç',
        beforeLabelEn: 'Before · Manual Process',
        afterLabel: 'Sonra · NOS & Modern Sistem',
        afterLabelEn: 'After · NOS & Modern System',
        beforeSummary: 'Dağınık tablolar, nöbet çakışmaları, saatler süren elle kontrol ve mobil uyumsuz ekranlar.',
        afterSummary: '0 çakışma kontrollü otomatik dağıtım, tek tık yönetim portalı ve hızlı modern arayüz.',
        beforeImage: '',
        afterImage: ''
      },
      seo: {
        title: 'Emre Aras — Full-Stack Yazılım Geliştirici | Web Uygulamaları & Otomasyon',
        description:
          'Full-Stack yazılım geliştirici Emre Aras: Node.js & React web uygulamaları, özel yönetim portalları (CMS), NOS nöbet otomasyon sistemi ve modern arayüz tasarımı.',
        keywords:
          'yazılım geliştirici, full-stack developer, web yazılım, Node.js geliştirici, React, otomasyon yazılımı, nöbet oluşturma sistemi, özel yönetim paneli, Emre Aras, Erzurum yazılım',
        googleVerification: 'Hg3wlmztZR-CMVxNHbmPGpMNEevXFvlbZlKgNtqRGUg',
        bingVerification: '',
        yandexVerification: '',
        indexNowKey: generateIndexNowKey()
      },
      footer: {
        text: '© 2026 Emre Aras. Tüm hakları saklıdır.',
        showPortalLink: true,
        links: [
          { id: 'ft_projects', label: 'Projeler', labelEn: 'Projects', url: '#projeler', newTab: false },
          { id: 'ft_nos_demo', label: 'NOS Demo', labelEn: 'NOS Demo', url: '/araclar/nobet-olusturucu', newTab: false },
          { id: 'ft_blog', label: 'Blog', labelEn: 'Blog', url: '#blog', newTab: false },
          { id: 'ft_cv', label: 'CV', labelEn: 'Resume', url: '/cv', newTab: false },
          { id: 'ft_contact', label: 'İletişim', labelEn: 'Contact', url: '#iletisim', newTab: false }
        ]
      }
    },
    sections: createDefaultSections(),
    projects: [
      {
        id: 'prj_nos_nobet',
        title: 'NOS — Nöbet Oluşturma Sistemi',
        titleEn: 'NOS — Shift Scheduling System',
        category: 'Otomasyon Sistemi',
        categoryEn: 'Automation System',
        stage: 'live',
        summary: 'Nöbet çizelgelerini adil, çakışmasız ve kurallara uygun biçimde otomatik oluşturan nöbet planlama ve otomasyon sistemi.',
        summaryEn: 'Automated shift scheduling system that generates fair, conflict-free duty rosters according to custom rules.',
        description:
          'Eczane ve ekip nöbet süreçlerindeki manuel planlama yükünü ortadan kaldırmak için geliştirilen otomasyon sistemi. Adil nöbet dağılımı, çakışma önleme kontrolleri, özel gün ve izin yönetimi ile hızlı, düzenli ve hatasız nöbet çizelgesi oluşturma imkânı sunar.',
        descriptionEn:
          'An automation system built to eliminate manual scheduling overhead in pharmacy and team shift planning. Supports fair distribution rules, conflict prevention checks, holiday and leave handling, and fast roster generation.',
        challenge: 'Manuel nöbet listeleri hazırlamak saatler sürüyor; izin günleri, hafta sonu adaleti ve ardışık nöbet çakışmaları sık sık hataya yol açıyordu.',
        challengeEn: 'Preparing shift schedules manually took hours and frequently caused conflicts with leaves, weekend fairness, and back-to-back duties.',
        solution: 'Özel kısıt kurallarını ve denge puanlamasını kullanan otomatik dağıtım motoru ile çakışmasız, kontrol edilebilir ve hızlı planlama akışı kurgulandı.',
        solutionEn: 'Built an automated distribution engine combining constraint rules and fairness scoring for fast, conflict-free roster generation.',
        outcome: 'Planlama süresi dakikalara indi ve tüm ekipte dengeli, şeffaf bir nöbet dağılımı elde edildi.',
        outcomeEn: 'Cut scheduling effort down to minutes while achieving a transparent, balanced distribution across the team.',
        client: 'Özel Geliştirme',
        year: '2026',
        tags: ['Nöbet Otomasyonu', 'Planlama Algoritması', 'Yazılım', 'Otomasyon'],
        coverImage: '/assets/project-nos.svg',
        gallery: ['/assets/project-nos.svg'],
        liveUrl: '',
        repoUrl: '',
        featured: true,
        status: 'published',
        createdAt: isoAgo(5)
      },
      {
        id: 'prj_emrearas_portal',
        title: 'Emre Aras — Portföy & Yönetim Portalı',
        titleEn: 'Emre Aras — Portfolio & Admin Portal',
        category: 'Web Uygulaması',
        categoryEn: 'Web App',
        stage: 'live',
        summary: 'Sıfır dış bağımlılıkla geliştirilen, tam yetkili yönetim portalına, gerçek analitiğe, bloga, randevu takvimine ve iPhone uygulamasına sahip web platformu.',
        summaryEn: 'Zero-dependency personal web platform with full-control CMS portal, real analytics, blog, booking calendar, and iPhone companion app.',
        description:
          'Yalnızca yerleşik Node.js modülleriyle geliştirilen uçtan uca kişisel marka sitesi ve içerik yönetim sistemi (CMS). Canlı tema özelleştirme, TR/EN çift dil desteği, gerçek tekil ziyaretçi ve kaynak analitiği, sürükle-bırak bölüm sıralama, yazdırılabilir CV sayfası, Telegram anlık bildirimleri, iPhone 11 mobil uygulaması (/app) ve Upstash Redis bulut kalıcılığı içerir.',
        descriptionEn:
          'An end-to-end personal website and CMS built purely with native Node.js modules. Includes live theme customization, TR/EN bilingual support, real unique visitor & referrer analytics, drag-and-drop section ordering, printable CV page, Telegram alerts, iPhone 11 companion app (/app), and Upstash Redis cloud persistence.',
        challenge: 'Ağır framework bağımlılıkları olmadan hızlı, ücretsiz barındırılabilen ve telefondan bile anında yönetilebilen bir kişisel marka sistemi gerekiyordu.',
        challengeEn: 'Needed a fast, free-to-host personal platform with zero heavy dependencies that could also be managed instantly from a phone.',
        solution: 'Node.js yerleşik modülleriyle tek sunucu mimarisi, Upstash Redis REST kalıcılık katmanı, PWA tabanlı iPhone uygulaması (/app) ve Telegram bildirim entegrasyonu geliştirildi.',
        solutionEn: 'Engineered a single-server architecture using native Node.js, Upstash Redis REST persistence, a standalone iPhone PWA (/app), and Telegram notifications.',
        outcome: 'Tüm içerik, tasarım, randevu ve gelen talepler tek tıkla hem web portalından hem iPhone 11 üzerinden gerçek zamanlı yönetiliyor.',
        outcomeEn: 'All content, themes, bookings, and leads are controlled in real time from both the web portal and iPhone 11.',
        client: 'Emre Aras',
        year: '2026',
        tags: ['Node.js', 'Full-Stack', 'CMS Portal', 'iOS PWA'],
        coverImage: '/assets/project-portal.svg',
        gallery: ['/assets/project-portal.svg'],
        liveUrl: 'https://emrearas-6y9q.onrender.com',
        repoUrl: 'https://github.com/arasemreo/emrearas',
        featured: true,
        status: 'published',
        createdAt: isoAgo(1)
      },
      {
        id: 'prj_aras_ai',
        title: 'Aras AI — Teknoloji & Müşteri Platformu',
        titleEn: 'Aras AI — Tech & Client Platform',
        category: 'Web Uygulaması',
        categoryEn: 'Web App',
        stage: 'in_progress',
        summary: 'Hizmet tanıtımı, bilgi bankası, AI destek asistanı, müşteri portalı ve admin paneli barındıran aktif geliştirme aşamasındaki web platformu.',
        summaryEn: 'Full-stack technology platform prototype combining services, knowledge base, AI support assistant, client portal, and admin panel.',
        description:
          'React 19, Express ve SQLite altyapısıyla geliştirilen çok modüllü web platformu prototipi. Kurumsal hizmet sayfaları, etkileşimli AI asistan bileşeni, müşteri talep portalı ve yönetim paneli ekranları üzerinde aktif geliştirme devam ediyor.',
        descriptionEn:
          'A multi-module web platform prototype powered by React 19, Express, and SQLite. Features service pages, an interactive AI assistant widget, client portal, and admin dashboard under active development.',
        challenge: 'Hizmet tanıtımı, müşteri destek talepleri ve içerik yönetimini tek modern arayüz altında toplamak.',
        challengeEn: 'Unify service pages, customer support requests, and admin content controls under one modern interface.',
        solution: 'React 19 bileşen mimarisi ile Express/SQLite API katmanı ayrıştırılarak modüler ve genişletilebilir bir prototip kuruldu.',
        solutionEn: 'Separated a modular React 19 frontend from an Express/SQLite REST API to keep features easy to expand.',
        outcome: 'Çekirdek sayfalar ve portal akışları prototip olarak hazır; canlı yayın öncesi iyileştirmeler sürüyor.',
        outcomeEn: 'Core pages and portal flows are built as a working prototype while pre-launch refinements continue.',
        client: 'Kendi Projem (Prototip)',
        year: '2026',
        tags: ['React 19', 'Express', 'SQLite', 'Müşteri Portalı'],
        coverImage: '/assets/project-arasai.svg',
        gallery: ['/assets/project-arasai.svg'],
        liveUrl: '',
        repoUrl: '',
        featured: false,
        status: 'published',
        createdAt: isoAgo(18)
      }
    ],
    services: [
      {
        id: 'srv_web_portal',
        title: 'Web Sitesi & Yönetim Portalı',
        titleEn: 'Website & CMS Portal',
        icon: 'code',
        price: 'Kapsama göre',
        duration: '2–5 hafta',
        description: 'Hızlı açılan, mobil uyumlu ve içeriğini kendiniz yönetebileceğiniz özel web siteleri ve paneller.',
        descriptionEn: 'Fast, responsive websites paired with custom admin portals you can edit effortlessly.',
        features: [
          'Mobil uyumlu (iPhone/Android) modern arayüz',
          'Özel yönetim portalı ve canlı önizleme',
          'SEO, paylaşım kartı ve gerçek analitik',
          'Canlıya alma ve bulut kalıcılık kurulumu'
        ],
        active: true
      },
      {
        id: 'srv_automation',
        title: 'Otomasyon & Planlama Araçları',
        titleEn: 'Automation & Scheduling Tools',
        icon: 'layers',
        price: 'Kapsama göre',
        duration: '2–6 hafta',
        description: 'Tekrarlayan manuel işleri (nöbet, çizelge, rapor, bildirim) azaltan kurallara dayalı özel yazılımlar.',
        descriptionEn: 'Rule-based custom software reducing manual overhead in scheduling, reporting, and alerts.',
        features: [
          'İhtiyaca özel algoritma ve kural kontrolü',
          'Çakışma önleme ve denge hesaplamaları',
          'Telegram / Webhook anlık bildirim entegrasyonu',
          'Kolay anlaşılır ve sade kullanım paneli'
        ],
        active: true
      },
      {
        id: 'srv_ui_perf',
        title: 'Arayüz Yenileme & İyileştirme',
        titleEn: 'UI Refresh & Optimization',
        icon: 'palette',
        price: 'Esnek paket',
        duration: '1–2 hafta',
        description: 'Mevcut web sitenizde hız, mobil uyum, görsel bütünlük ve kullanıcı deneyimi iyileştirmeleri.',
        descriptionEn: 'Speed, mobile responsiveness, visual clarity, and UX upgrades for existing websites.',
        features: [
          'Koyu/açık tema ve modern tipografi düzeni',
          'Mobil görünüm ve erişilebilirlik iyileştirmeleri',
          'Sayfa hızı ve temel teknik SEO düzenlemesi',
          'Hızlı teslim ve net aksiyon listesi'
        ],
        active: true
      }
    ],
    posts: createSeedPosts(),
    skills: [
      { id: 'skl_1', name: 'UI / UX Tasarım', category: 'Tasarım', level: 95 },
      { id: 'skl_2', name: 'Tasarım Sistemleri', category: 'Tasarım', level: 90 },
      { id: 'skl_3', name: 'Prototipleme', category: 'Tasarım', level: 88 },
      { id: 'skl_4', name: 'HTML / CSS / Modern JS', category: 'Geliştirme', level: 94 },
      { id: 'skl_5', name: 'React & TypeScript', category: 'Geliştirme', level: 86 },
      { id: 'skl_6', name: 'Node.js & REST API', category: 'Geliştirme', level: 80 },
      { id: 'skl_7', name: 'Ürün Stratejisi', category: 'Strateji', level: 84 },
      { id: 'skl_8', name: 'Erişilebilirlik (WCAG)', category: 'Strateji', level: 88 }
    ],
    experience: [
      {
        id: 'exp_1',
        period: '2025 — Günümüz',
        role: 'Yazılım & Dijital Ürün Geliştirici',
        company: 'Bağımsız Çalışmalar',
        description: 'Web uygulamaları, otomasyon sistemleri (NOS) ve yönetilebilir dijital platformlar tasarlayıp geliştiriyorum.'
      }
    ],
    testimonials: [],
    milestones: [
      {
        id: 'ms_1',
        date: '2025',
        tag: 'Başlangıç',
        title: 'NOS Fikri & Kural Tasarımı',
        description: 'Eczane ve ekip nöbet süreçlerindeki çakışma ve adaletsizlik sorunlarını çözen algoritma yaklaşımı oluşturuldu.'
      },
      {
        id: 'ms_2',
        date: '2026 · Q1',
        tag: 'Otomasyon',
        title: 'NOS — Nöbet Oluşturma Sistemi',
        description: 'İzin günleri, hafta sonu dengesi ve otomatik çakışma kontrolü içeren çalışan nöbet otomasyon sistemi geliştirildi.'
      },
      {
        id: 'ms_3',
        date: '2026 · Q2',
        tag: 'Prototip',
        title: 'Aras AI Platform Prototipi',
        description: 'React 19, Express ve SQLite tabanlı müşteri portalı ve yapay zeka destek asistanı prototipi geliştirilmeye başlandı.'
      },
      {
        id: 'ms_4',
        date: '2026 · Aralık',
        tag: 'Canlı Yayın',
        title: 'Emre Aras Portföy & Yönetim Portalı',
        description: 'Sıfır bağımlılık Node.js CMS, Upstash bulut kalıcılığı, Atölye Mührü logosu ve etkileşimli kodlama stüdyosu canlıya alındı.'
      }
    ],
    guestbook: [],
    bookings: [],
    messages: [],
    subscribers: [],
    analytics: createEmptyAnalytics(),
    stats: {
      views: 0,
      uniqueVisitors: 0
    }
  };
}

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export async function initDb() {
  ensureDirs();
  if (isCloudEnabled()) {
    try {
      const remote = await cloudGetDb();
      if (remote && typeof remote === 'object') {
        const merged = mergeWithDefaults(remote);
        writeLocalDb(merged);
        console.log('Bulut veritabanı (Upstash Redis) bağlandı ve mevcut veriler yüklendi.');
        return merged;
      }
      const seed = fs.existsSync(DB_PATH) ? loadDbLocalOnly() : createSeedData();
      writeLocalDb(seed);
      await cloudSaveDb(seed);
      console.log('Bulut veritabanı (Upstash Redis) ilk kez başlatıldı.');
      return seed;
    } catch (err) {
      console.error('[cloud initDb fallback to local]', err.message);
      return loadDbLocalOnly();
    }
  }
  return loadDbLocalOnly();
}

function loadDbLocalOnly() {
  ensureDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    writeLocalDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const merged = mergeWithDefaults(parsed);
    writeLocalDb(merged);
    return merged;
  } catch {
    const backupPath = `${DB_PATH}.corrupt-${Date.now()}`;
    try {
      fs.copyFileSync(DB_PATH, backupPath);
    } catch {
      // Ignore backup error
    }
    const seed = createSeedData();
    writeLocalDb(seed);
    return seed;
  }
}

export function loadDb() {
  return loadDbLocalOnly();
}

function writeLocalDb(db) {
  ensureDirs();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function saveDb(db) {
  writeLocalDb(db);
  if (isCloudEnabled()) {
    cloudSaveDb(db);
  }
}

function sanitizeLinks(list, fallback, maxItems = 12) {
  if (!Array.isArray(list)) return fallback;
  return list
    .slice(0, maxItems)
    .map((item) => {
      const label = sanitizeString(item?.label, 50);
      const url = sanitizeUrl(item?.url, true);
      if (!label || !url) return null;
      return {
        id: sanitizeString(item?.id, 60) || generateId('lnk'),
        label,
        labelEn: sanitizeString(item?.labelEn, 50),
        url,
        newTab: Boolean(item?.newTab)
      };
    })
    .filter(Boolean);
}

function sanitizeSocialLinks(input, legacyObj, fallback) {
  if (Array.isArray(input)) {
    return input
      .slice(0, 16)
      .map((item) => {
        const platform = ALLOWED_SOCIAL_PLATFORMS.has(item?.platform)
          ? item.platform
          : 'globe';
        const url = sanitizeUrl(item?.url, true);
        if (!url) return null;
        return {
          id: sanitizeString(item?.id, 60) || generateId('soc'),
          platform,
          label: sanitizeString(item?.label, 40) || PLATFORM_DEFAULT_LABELS[platform] || 'Bağlantı',
          url
        };
      })
      .filter(Boolean);
  }

  if (legacyObj && typeof legacyObj === 'object' && !Array.isArray(legacyObj)) {
    const migrated = [];
    for (const [key, rawUrl] of Object.entries(legacyObj)) {
      const platform = ALLOWED_SOCIAL_PLATFORMS.has(key) ? key : 'globe';
      const url = sanitizeUrl(rawUrl, true);
      if (!url) continue;
      migrated.push({
        id: `soc_${platform}`,
        platform,
        label: PLATFORM_DEFAULT_LABELS[platform] || key,
        url
      });
    }
    if (migrated.length > 0) return migrated;
  }

  return fallback;
}

export function sanitizeSection(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const isBuiltin = existing ? Boolean(existing.builtin) : false;

  let type = existing?.type || src.type || 'custom_text';
  if (!isBuiltin && !ALLOWED_CUSTOM_SECTION_TYPES.has(type)) {
    return { error: 'Geçersiz özel bölüm türü.' };
  }
  if (isBuiltin && !ALLOWED_BUILTIN_SECTION_TYPES.has(type)) {
    type = existing.type;
  }

  const title = sanitizeString(src.title, 160, existing?.title || '');
  if (!isBuiltin && !title) {
    return { error: 'Bölüm başlığı zorunludur.' };
  }

  const id = existing?.id || generateId('sec');
  const fallbackAnchor = existing?.anchor || sanitizeAnchor(title, `bolum-${id.slice(-4)}`);
  const anchor = sanitizeAnchor(src.anchor, fallbackAnchor) || fallbackAnchor;

  const baseSection = {
    id,
    type,
    builtin: isBuiltin,
    visible: typeof src.visible === 'boolean'
      ? src.visible
      : (existing ? existing.visible !== false : true),
    anchor,
    eyebrow: src.eyebrow !== undefined ? sanitizeString(src.eyebrow, 80) : (existing?.eyebrow || ''),
    eyebrowEn: src.eyebrowEn !== undefined ? sanitizeString(src.eyebrowEn, 80) : (existing?.eyebrowEn || ''),
    title: title || existing?.title || '',
    titleEn: src.titleEn !== undefined ? sanitizeString(src.titleEn, 160) : (existing?.titleEn || ''),
    description: src.description !== undefined
      ? sanitizeString(src.description, 500)
      : (existing?.description || ''),
    descriptionEn: src.descriptionEn !== undefined
      ? sanitizeString(src.descriptionEn, 500)
      : (existing?.descriptionEn || '')
  };

  if (type === 'custom_text') {
    baseSection.body = src.body !== undefined ? sanitizeString(src.body, 5000) : (existing?.body || '');
    baseSection.image = src.image !== undefined ? sanitizeUrl(src.image) : (existing?.image || '');
    baseSection.buttonLabel = src.buttonLabel !== undefined ? sanitizeString(src.buttonLabel, 50) : (existing?.buttonLabel || '');
    baseSection.buttonUrl = src.buttonUrl !== undefined ? sanitizeUrl(src.buttonUrl, true) : (existing?.buttonUrl || '');
  } else if (type === 'custom_cards') {
    const rawItems = Array.isArray(src.items) ? src.items : (existing?.items || []);
    baseSection.items = rawItems
      .slice(0, 24)
      .map((item) => {
        const cardTitle = sanitizeString(item?.title, 120);
        if (!cardTitle) return null;
        return {
          id: sanitizeString(item?.id, 60) || generateId('crd'),
          title: cardTitle,
          subtitle: sanitizeString(item?.subtitle, 100),
          text: sanitizeString(item?.text, 1000),
          image: sanitizeUrl(item?.image),
          url: sanitizeUrl(item?.url, true),
          urlLabel: sanitizeString(item?.urlLabel, 50)
        };
      })
      .filter(Boolean);
  } else if (type === 'custom_faq') {
    const rawItems = Array.isArray(src.items) ? src.items : (existing?.items || []);
    baseSection.items = rawItems
      .slice(0, 30)
      .map((item) => {
        const question = sanitizeString(item?.question, 220);
        const answer = sanitizeString(item?.answer, 2000);
        if (!question) return null;
        return {
          id: sanitizeString(item?.id, 60) || generateId('faq'),
          question,
          answer
        };
      })
      .filter(Boolean);
  } else if (type === 'custom_cta') {
    baseSection.buttonLabel = src.buttonLabel !== undefined ? sanitizeString(src.buttonLabel, 50) : (existing?.buttonLabel || '');
    baseSection.buttonUrl = src.buttonUrl !== undefined ? sanitizeUrl(src.buttonUrl, true) : (existing?.buttonUrl || '');
    baseSection.secondaryLabel = src.secondaryLabel !== undefined ? sanitizeString(src.secondaryLabel, 50) : (existing?.secondaryLabel || '');
    baseSection.secondaryUrl = src.secondaryUrl !== undefined ? sanitizeUrl(src.secondaryUrl, true) : (existing?.secondaryUrl || '');
  }

  return { data: baseSection };
}

function mergeSections(rawSections) {
  const defaults = createDefaultSections();
  if (!Array.isArray(rawSections) || rawSections.length === 0) {
    return defaults;
  }
  const seenIds = new Set();
  const seenBuiltinTypes = new Set();
  const result = [];

  for (const item of rawSections) {
    if (!item || typeof item !== 'object') continue;
    const defaultMatch = defaults.find((d) => d.id === item.id || (item.builtin && d.type === item.type));
    const sanitized = sanitizeSection(item, defaultMatch || null);
    if (!sanitized.data) continue;
    const sec = sanitized.data;
    if (seenIds.has(sec.id)) continue;
    seenIds.add(sec.id);
    if (sec.builtin) seenBuiltinTypes.add(sec.type);
    result.push(sec);
  }

  // Ensure all built-in sections exist — never re-add deleted custom sections
  for (const def of defaults) {
    if (!def.builtin) continue;
    if (!seenBuiltinTypes.has(def.type) && !seenIds.has(def.id)) {
      const contactIdx = result.findIndex((s) => s.builtin && s.type === 'contact');
      if (contactIdx !== -1 && ['now', 'before_after', 'milestones', 'guestbook', 'booking', 'blog'].includes(def.type)) {
        result.splice(contactIdx, 0, def);
      } else {
        result.push(def);
      }
    }
  }
  return result;
}

function sanitizeEnSettings(input, base) {
  const src = input && typeof input === 'object' ? input : {};
  return {
    role: sanitizeString(src.role, 120, base.role),
    availabilityLabel: sanitizeString(src.availabilityLabel, 80, base.availabilityLabel),
    headerCtaLabel: sanitizeString(src.headerCtaLabel, 40, base.headerCtaLabel),
    hero: {
      badge: src.hero?.badge !== undefined ? sanitizeString(src.hero.badge, 100) : base.hero.badge,
      headline: sanitizeString(src.hero?.headline, 240, base.hero.headline),
      subtitle: src.hero?.subtitle !== undefined ? sanitizeString(src.hero.subtitle, 500) : base.hero.subtitle,
      primaryCta: src.hero?.primaryCta !== undefined ? sanitizeString(src.hero.primaryCta, 40) : base.hero.primaryCta,
      secondaryCta: src.hero?.secondaryCta !== undefined ? sanitizeString(src.hero.secondaryCta, 40) : base.hero.secondaryCta
    },
    about: {
      heading: sanitizeString(src.about?.heading, 180, base.about.heading),
      bioTitle: sanitizeString(src.about?.bioTitle, 80, base.about.bioTitle),
      experienceTitle: sanitizeString(src.about?.experienceTitle, 80, base.about.experienceTitle),
      bio: src.about?.bio !== undefined ? sanitizeString(src.about.bio, 2500) : base.about.bio
    },
    contact: {
      cardTitle: sanitizeString(src.contact?.cardTitle, 100, base.contact.cardTitle),
      cardSubtitle: src.contact?.cardSubtitle !== undefined ? sanitizeString(src.contact.cardSubtitle, 400) : base.contact.cardSubtitle,
      submitLabel: sanitizeString(src.contact?.submitLabel, 50, base.contact.submitLabel),
      successMessage: sanitizeString(src.contact?.successMessage, 300, base.contact.successMessage)
    },
    footerText: sanitizeString(src.footerText, 200, base.footerText),
    seo: {
      title: sanitizeString(src.seo?.title, 140, base.seo.title),
      description: sanitizeString(src.seo?.description, 300, base.seo.description)
    }
  };
}

function sanitizeBookingSettings(input, base) {
  const src = input && typeof input === 'object' ? input : {};
  const workingDays = Array.isArray(src.workingDays)
    ? [...new Set(src.workingDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
    : base.workingDays;
  const slots = src.slots !== undefined
    ? sanitizeLineList(src.slots, 24, 10).filter((t) => TIME_RE.test(t))
    : base.slots;
  const meetingTypes = src.meetingTypes !== undefined
    ? sanitizeLineList(src.meetingTypes, 12, 80)
    : base.meetingTypes;
  const rawDur = Number(src.durationMinutes);
  const durationMinutes = Number.isFinite(rawDur)
    ? Math.max(10, Math.min(240, Math.round(rawDur)))
    : base.durationMinutes;

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    durationMinutes,
    workingDays: workingDays.length ? workingDays : base.workingDays,
    slots: slots.length ? slots : base.slots,
    meetingTypes: meetingTypes.length ? meetingTypes : base.meetingTypes,
    timezone: sanitizeString(src.timezone, 60, base.timezone),
    note: src.note !== undefined ? sanitizeString(src.note, 300) : base.note
  };
}

function sanitizeCvSettings(input, base) {
  const src = input && typeof input === 'object' ? input : {};
  const education = Array.isArray(src.education)
    ? src.education.slice(0, 12).map((e) => ({
        id: sanitizeString(e?.id, 60) || generateId('edu'),
        period: sanitizeString(e?.period, 60),
        degree: sanitizeString(e?.degree, 120),
        school: sanitizeString(e?.school, 120),
        note: sanitizeString(e?.note, 300)
      })).filter((e) => e.degree || e.school)
    : base.education;

  const languages = Array.isArray(src.languages)
    ? src.languages.slice(0, 12).map((l) => ({
        id: sanitizeString(l?.id, 60) || generateId('lng'),
        name: sanitizeString(l?.name, 60),
        level: sanitizeString(l?.level, 60)
      })).filter((l) => l.name)
    : base.languages;

  const certifications = Array.isArray(src.certifications)
    ? src.certifications.slice(0, 20).map((c) => ({
        id: sanitizeString(c?.id, 60) || generateId('crt'),
        title: sanitizeString(c?.title, 140),
        issuer: sanitizeString(c?.issuer, 120),
        year: sanitizeString(c?.year, 16)
      })).filter((c) => c.title)
    : base.certifications;

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    buttonLabel: sanitizeString(src.buttonLabel, 40, base.buttonLabel),
    buttonLabelEn: sanitizeString(src.buttonLabelEn, 40, base.buttonLabelEn),
    mode: src.mode === 'upload' ? 'upload' : (src.mode === 'auto' ? 'auto' : base.mode),
    uploadedUrl: src.uploadedUrl !== undefined ? sanitizeUrl(src.uploadedUrl) : base.uploadedUrl,
    summary: src.summary !== undefined ? sanitizeString(src.summary, 1000) : base.summary,
    summaryEn: src.summaryEn !== undefined ? sanitizeString(src.summaryEn, 1000) : base.summaryEn,
    education,
    languages,
    certifications
  };
}

function mergeWithDefaults(data) {
  const seed = createSeedData(data?.auth || null);
  const rawSettings = data?.settings && typeof data.settings === 'object' ? { ...data.settings } : undefined;
  if (
    rawSettings?.seo &&
    rawSettings.seo.keywords === undefined &&
    rawSettings.seo.title === 'Emre Aras — Ürün Tasarımcısı & Full-Stack Geliştirici'
  ) {
    rawSettings.seo = { ...seed.settings.seo };
  }
  return {
    auth: data?.auth && typeof data.auth.username === 'string' && typeof data.auth.passwordHash === 'string'
      ? {
          username: data.auth.username,
          passwordHash: data.auth.passwordHash,
          isDefault: Boolean(data.auth.isDefault),
          updatedAt: data.auth.updatedAt || seed.auth.updatedAt
        }
      : seed.auth,
    settings: sanitizeSettings(rawSettings, seed.settings),
    sections: mergeSections(data?.sections),
    projects: Array.isArray(data?.projects) ? data.projects : seed.projects,
    services: Array.isArray(data?.services) ? data.services : seed.services,
    posts: Array.isArray(data?.posts) ? data.posts : seed.posts,
    skills: Array.isArray(data?.skills) ? data.skills : seed.skills,
    experience: Array.isArray(data?.experience) ? data.experience : seed.experience,
    testimonials: Array.isArray(data?.testimonials) ? data.testimonials : seed.testimonials,
    milestones: Array.isArray(data?.milestones) ? data.milestones : seed.milestones,
    guestbook: Array.isArray(data?.guestbook) ? data.guestbook : [],
    bookings: Array.isArray(data?.bookings) ? data.bookings : seed.bookings,
    messages: Array.isArray(data?.messages) ? data.messages : seed.messages,
    subscribers: Array.isArray(data?.subscribers) ? data.subscribers : [],
    analytics: data?.analytics && typeof data.analytics === 'object'
      ? {
          daily: Array.isArray(data.analytics.daily) ? data.analytics.daily : [],
          projectClicks: data.analytics.projectClicks && typeof data.analytics.projectClicks === 'object' ? data.analytics.projectClicks : {},
          postViews: data.analytics.postViews && typeof data.analytics.postViews === 'object' ? data.analytics.postViews : {},
          devices: data.analytics.devices && typeof data.analytics.devices === 'object'
            ? {
                desktop: Number(data.analytics.devices.desktop) || 0,
                mobile: Number(data.analytics.devices.mobile) || 0,
                tablet: Number(data.analytics.devices.tablet) || 0
              }
            : { desktop: 0, mobile: 0, tablet: 0 },
          referrers: data.analytics.referrers && typeof data.analytics.referrers === 'object' ? data.analytics.referrers : {},
          visitorHashes: data.analytics.visitorHashes && typeof data.analytics.visitorHashes === 'object' ? data.analytics.visitorHashes : {},
          knownVisitors: Array.isArray(data.analytics.knownVisitors) ? data.analytics.knownVisitors : [],
          recentEvents: Array.isArray(data.analytics.recentEvents) ? data.analytics.recentEvents.slice(0, 40) : []
        }
      : createEmptyAnalytics(),
    stats: {
      views: Number.isFinite(Number(data?.stats?.views)) ? Math.max(0, Math.floor(Number(data.stats.views))) : 0,
      uniqueVisitors: Number.isFinite(Number(data?.stats?.uniqueVisitors)) ? Math.max(0, Math.floor(Number(data.stats.uniqueVisitors))) : 0
    }
  };
}

export function sanitizeSettings(input, base) {
  const src = input && typeof input === 'object' ? input : {};
  const statsRaw = Array.isArray(src.about?.stats) ? src.about.stats : base.about.stats;
  const stats = statsRaw
    .slice(0, 8)
    .map((item) => ({
      id: sanitizeString(item?.id, 60) || generateId('st'),
      value: sanitizeString(item?.value, 24, ''),
      label: sanitizeString(item?.label, 48, '')
    }))
    .filter((item) => item.value || item.label);

  const mode = ALLOWED_THEMES.has(src.theme?.mode) ? src.theme.mode : base.theme.mode;
  const accent = ALLOWED_ACCENTS.has(src.theme?.accent) ? src.theme.accent : base.theme.accent;
  const customColor = sanitizeHexColor(src.theme?.customColor, base.theme.customColor || '#6366f1');
  const fontPair = ALLOWED_FONT_PAIRS.has(src.theme?.fontPair) ? src.theme.fontPair : (base.theme.fontPair || 'modern');
  const radius = ALLOWED_RADII.has(src.theme?.radius) ? src.theme.radius : (base.theme.radius || 'rounded');
  const cardStyle = ALLOWED_CARD_STYLES.has(src.theme?.cardStyle) ? src.theme.cardStyle : (base.theme.cardStyle || 'solid');
  const bgPattern = ALLOWED_BG_PATTERNS.has(src.theme?.bgPattern) ? src.theme.bgPattern : (base.theme.bgPattern || 'glow');

  const avatar = src.avatar !== undefined
    ? (sanitizeUrl(src.avatar) || '/assets/avatar-default.svg')
    : (base.avatar || '/assets/avatar-default.svg');

  const legacyFooterText = typeof src.footerText === 'string' ? src.footerText : base.footer.text;
  const footerText = src.footer?.text !== undefined
    ? sanitizeString(src.footer.text, 200, base.footer.text)
    : sanitizeString(legacyFooterText, 200, base.footer.text);

  const projectTypes = src.contact?.projectTypes !== undefined
    ? sanitizeLineList(src.contact.projectTypes, 20, 80)
    : base.contact.projectTypes;
  const budgetOptions = src.contact?.budgetOptions !== undefined
    ? sanitizeLineList(src.contact.budgetOptions, 20, 80)
    : base.contact.budgetOptions;

  return {
    ownerName: sanitizeString(src.ownerName, 80, base.ownerName),
    role: sanitizeString(src.role, 120, base.role),
    monogram: sanitizeString(src.monogram, 4, base.monogram).toUpperCase() || 'EA',
    avatar,
    availability: {
      available: typeof src.availability?.available === 'boolean'
        ? src.availability.available
        : base.availability.available,
      label: sanitizeString(src.availability?.label, 80, base.availability.label)
    },
    header: {
      showCta: typeof src.header?.showCta === 'boolean'
        ? src.header.showCta
        : base.header.showCta,
      ctaLabel: sanitizeString(src.header?.ctaLabel, 40, base.header.ctaLabel),
      ctaUrl: src.header?.ctaUrl !== undefined
        ? (sanitizeUrl(src.header.ctaUrl, true) || '#iletisim')
        : base.header.ctaUrl
    },
    navLinks: src.navLinks !== undefined
      ? sanitizeLinks(src.navLinks, base.navLinks, 14)
      : base.navLinks,
    hero: {
      badge: src.hero?.badge !== undefined ? sanitizeString(src.hero.badge, 100) : base.hero.badge,
      headline: sanitizeString(src.hero?.headline, 240, base.hero.headline),
      subtitle: src.hero?.subtitle !== undefined ? sanitizeString(src.hero.subtitle, 500) : base.hero.subtitle,
      primaryCta: src.hero?.primaryCta !== undefined ? sanitizeString(src.hero.primaryCta, 40) : base.hero.primaryCta,
      primaryCtaUrl: src.hero?.primaryCtaUrl !== undefined
        ? (sanitizeUrl(src.hero.primaryCtaUrl, true) || '#projeler')
        : base.hero.primaryCtaUrl,
      secondaryCta: src.hero?.secondaryCta !== undefined ? sanitizeString(src.hero.secondaryCta, 40) : base.hero.secondaryCta,
      secondaryCtaUrl: src.hero?.secondaryCtaUrl !== undefined
        ? (sanitizeUrl(src.hero.secondaryCtaUrl, true) || '#iletisim')
        : base.hero.secondaryCtaUrl
    },
    about: {
      heading: sanitizeString(src.about?.heading, 180, base.about.heading),
      bioTitle: sanitizeString(src.about?.bioTitle, 80, base.about.bioTitle),
      experienceTitle: sanitizeString(src.about?.experienceTitle, 80, base.about.experienceTitle),
      bio: src.about?.bio !== undefined ? sanitizeString(src.about.bio, 2500) : base.about.bio,
      stats
    },
    contact: {
      email: src.contact?.email !== undefined ? sanitizeString(src.contact.email, 120) : base.contact.email,
      phone: src.contact?.phone !== undefined ? sanitizeString(src.contact.phone, 50) : base.contact.phone,
      location: src.contact?.location !== undefined ? sanitizeString(src.contact.location, 100) : base.contact.location,
      cardTitle: sanitizeString(src.contact?.cardTitle, 100, base.contact.cardTitle),
      cardSubtitle: src.contact?.cardSubtitle !== undefined
        ? sanitizeString(src.contact.cardSubtitle, 400)
        : base.contact.cardSubtitle,
      submitLabel: sanitizeString(src.contact?.submitLabel, 50, base.contact.submitLabel),
      successMessage: sanitizeString(src.contact?.successMessage, 300, base.contact.successMessage),
      projectTypes: projectTypes.length ? projectTypes : base.contact.projectTypes,
      budgetOptions: budgetOptions.length ? budgetOptions : base.contact.budgetOptions
    },
    socialLinks: sanitizeSocialLinks(src.socialLinks, src.social, base.socialLinks),
    theme: { mode, accent, customColor, fontPair, radius, cardStyle, bgPattern },
    i18n: {
      enabled: typeof src.i18n?.enabled === 'boolean' ? src.i18n.enabled : base.i18n.enabled,
      defaultLang: src.i18n?.defaultLang === 'en' ? 'en' : 'tr'
    },
    en: sanitizeEnSettings(src.en, base.en),
    booking: sanitizeBookingSettings(src.booking, base.booking),
    cv: sanitizeCvSettings(src.cv, base.cv),
    whatsapp: {
      enabled: typeof src.whatsapp?.enabled === 'boolean' ? src.whatsapp.enabled : (base.whatsapp?.enabled ?? true),
      phone: src.whatsapp?.phone !== undefined
        ? String(src.whatsapp.phone).replace(/[^0-9+]/g, '').slice(0, 20)
        : (base.whatsapp?.phone || ''),
      label: sanitizeString(src.whatsapp?.label, 40, base.whatsapp?.label || 'WhatsApp'),
      message: src.whatsapp?.message !== undefined
        ? sanitizeString(src.whatsapp.message, 300)
        : (base.whatsapp?.message || '')
    },
    notifications: {
      enabled: typeof src.notifications?.enabled === 'boolean' ? src.notifications.enabled : (base.notifications?.enabled ?? true),
      telegramBotToken: src.notifications?.telegramBotToken !== undefined
        ? sanitizeString(src.notifications.telegramBotToken, 160)
        : (base.notifications?.telegramBotToken || ''),
      telegramChatId: src.notifications?.telegramChatId !== undefined
        ? sanitizeString(src.notifications.telegramChatId, 80)
        : (base.notifications?.telegramChatId || ''),
      webhookUrl: src.notifications?.webhookUrl !== undefined
        ? sanitizeUrl(src.notifications.webhookUrl)
        : (base.notifications?.webhookUrl || ''),
      onContact: typeof src.notifications?.onContact === 'boolean' ? src.notifications.onContact : (base.notifications?.onContact ?? true),
      onBooking: typeof src.notifications?.onBooking === 'boolean' ? src.notifications.onBooking : (base.notifications?.onBooking ?? true)
    },
    calculator: {
      enabled: typeof src.calculator?.enabled === 'boolean' ? src.calculator.enabled : (base.calculator?.enabled ?? true)
    },
    announcement: {
      enabled: typeof src.announcement?.enabled === 'boolean' ? src.announcement.enabled : (base.announcement?.enabled ?? false),
      text: src.announcement?.text !== undefined ? sanitizeString(src.announcement.text, 220) : (base.announcement?.text || ''),
      textEn: src.announcement?.textEn !== undefined ? sanitizeString(src.announcement.textEn, 220) : (base.announcement?.textEn || ''),
      url: src.announcement?.url !== undefined ? sanitizeUrl(src.announcement.url, true) : (base.announcement?.url || '')
    },
    maintenance: {
      enabled: typeof src.maintenance?.enabled === 'boolean' ? src.maintenance.enabled : (base.maintenance?.enabled ?? false),
      title: sanitizeString(src.maintenance?.title, 120, base.maintenance?.title || 'Kısa Bakım Çalışması'),
      message: src.maintenance?.message !== undefined
        ? sanitizeString(src.maintenance.message, 400)
        : (base.maintenance?.message || 'Sitemiz şu an güncelleniyor. Çok yakında tekrar yayındayız.')
    },
    newsletter: {
      enabled: typeof src.newsletter?.enabled === 'boolean' ? src.newsletter.enabled : (base.newsletter?.enabled ?? true),
      eyebrow: sanitizeString(src.newsletter?.eyebrow, 60, base.newsletter?.eyebrow || 'Güncellemeler'),
      eyebrowEn: sanitizeString(src.newsletter?.eyebrowEn, 60, base.newsletter?.eyebrowEn || 'Newsletter'),
      title: sanitizeString(src.newsletter?.title, 140, base.newsletter?.title || 'Yeni Projelerden Haberdar Ol'),
      titleEn: sanitizeString(src.newsletter?.titleEn, 140, base.newsletter?.titleEn || 'Stay Updated on New Projects'),
      description: src.newsletter?.description !== undefined
        ? sanitizeString(src.newsletter.description, 320)
        : (base.newsletter?.description || ''),
      descriptionEn: src.newsletter?.descriptionEn !== undefined
        ? sanitizeString(src.newsletter.descriptionEn, 320)
        : (base.newsletter?.descriptionEn || ''),
      buttonLabel: sanitizeString(src.newsletter?.buttonLabel, 40, base.newsletter?.buttonLabel || 'Abone Ol'),
      buttonLabelEn: sanitizeString(src.newsletter?.buttonLabelEn, 40, base.newsletter?.buttonLabelEn || 'Subscribe')
    },
    intro: {
      enabled: typeof src.intro?.enabled === 'boolean' ? src.intro.enabled : (base.intro?.enabled ?? true),
      tagline: sanitizeString(src.intro?.tagline, 60, base.intro?.tagline || 'EMRE ARAS · STUDIO')
    },
    assistant: {
      enabled: typeof src.assistant?.enabled === 'boolean' ? src.assistant.enabled : (base.assistant?.enabled ?? true),
      name: sanitizeString(src.assistant?.name, 50, base.assistant?.name || 'Emre Asistan'),
      greeting: sanitizeString(src.assistant?.greeting, 320, base.assistant?.greeting || ''),
      greetingEn: sanitizeString(src.assistant?.greetingEn, 320, base.assistant?.greetingEn || ''),
      customQa: Array.isArray(src.assistant?.customQa)
        ? src.assistant.customQa.slice(0, 20).map((qa) => {
            const q = sanitizeString(qa?.question, 160);
            const a = sanitizeString(qa?.answer, 600);
            if (!q || !a) return null;
            return { id: sanitizeString(qa?.id, 60) || generateId('qa'), question: q, answer: a };
          }).filter(Boolean)
        : (base.assistant?.customQa || [])
    },
    now: {
      focus: sanitizeString(src.now?.focus, 160, base.now?.focus || ''),
      focusEn: sanitizeString(src.now?.focusEn, 160, base.now?.focusEn || ''),
      updatedAt: sanitizeString(src.now?.updatedAt, 30, base.now?.updatedAt || todayKey()),
      items: Array.isArray(src.now?.items)
        ? src.now.items.slice(0, 8).map((it) => {
            const title = sanitizeString(it?.title, 120);
            if (!title) return null;
            const prog = Number(it?.progress);
            return {
              id: sanitizeString(it?.id, 60) || generateId('now'),
              title,
              status: sanitizeString(it?.status, 30, 'Aktif'),
              progress: Number.isFinite(prog) ? Math.max(0, Math.min(100, Math.round(prog))) : 50,
              note: sanitizeString(it?.note, 260)
            };
          }).filter(Boolean)
        : (base.now?.items || [])
    },
    beforeAfter: {
      beforeLabel: sanitizeString(src.beforeAfter?.beforeLabel, 80, base.beforeAfter?.beforeLabel || 'Önce'),
      beforeLabelEn: sanitizeString(src.beforeAfter?.beforeLabelEn, 80, base.beforeAfter?.beforeLabelEn || 'Before'),
      afterLabel: sanitizeString(src.beforeAfter?.afterLabel, 80, base.beforeAfter?.afterLabel || 'Sonra'),
      afterLabelEn: sanitizeString(src.beforeAfter?.afterLabelEn, 80, base.beforeAfter?.afterLabelEn || 'After'),
      beforeSummary: sanitizeString(src.beforeAfter?.beforeSummary, 300, base.beforeAfter?.beforeSummary || ''),
      afterSummary: sanitizeString(src.beforeAfter?.afterSummary, 300, base.beforeAfter?.afterSummary || ''),
      beforeImage: src.beforeAfter?.beforeImage !== undefined ? sanitizeUrl(src.beforeAfter.beforeImage) : (base.beforeAfter?.beforeImage || ''),
      afterImage: src.beforeAfter?.afterImage !== undefined ? sanitizeUrl(src.beforeAfter.afterImage) : (base.beforeAfter?.afterImage || '')
    },
    seo: {
      title: sanitizeString(src.seo?.title, 140, base.seo.title),
      description: sanitizeString(src.seo?.description, 300, base.seo.description),
      keywords: src.seo?.keywords !== undefined
        ? sanitizeString(src.seo.keywords, 400)
        : (base.seo?.keywords || ''),
      googleVerification: src.seo?.googleVerification !== undefined
        ? sanitizeString(src.seo.googleVerification, 120)
        : (base.seo?.googleVerification || ''),
      bingVerification: src.seo?.bingVerification !== undefined
        ? sanitizeString(src.seo.bingVerification, 120)
        : (base.seo?.bingVerification || ''),
      yandexVerification: src.seo?.yandexVerification !== undefined
        ? sanitizeString(src.seo.yandexVerification, 120)
        : (base.seo?.yandexVerification || ''),
      indexNowKey: isValidIndexNowKey(src.seo?.indexNowKey)
        ? src.seo.indexNowKey.trim()
        : (isValidIndexNowKey(base.seo?.indexNowKey) ? base.seo.indexNowKey.trim() : generateIndexNowKey())
    },
    footer: {
      text: footerText,
      showPortalLink: typeof src.footer?.showPortalLink === 'boolean'
        ? src.footer.showPortalLink
        : base.footer.showPortalLink,
      links: src.footer?.links !== undefined
        ? sanitizeLinks(src.footer.links, base.footer.links, 12)
        : base.footer.links
    }
  };
}

export function sanitizeProject(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const title = sanitizeString(src.title, 120, existing?.title || '');
  if (!title) return { error: 'Proje başlığı zorunludur.' };

  const status = ALLOWED_PROJECT_STATUS.has(src.status)
    ? src.status
    : (existing?.status || 'published');
  const stage = ALLOWED_PROJECT_STAGES.has(src.stage)
    ? src.stage
    : (existing?.stage || 'live');
  const coverImage = src.coverImage !== undefined
    ? (sanitizeUrl(src.coverImage) || '/assets/project-1.svg')
    : (existing?.coverImage || '/assets/project-1.svg');
  const rawGallery = Array.isArray(src.gallery)
    ? src.gallery
    : (typeof src.gallery === 'string' ? src.gallery.split(/[\n,]/) : (existing?.gallery || []));
  const gallery = [...new Set(rawGallery.map((u) => sanitizeUrl(String(u || '').trim())).filter(Boolean))].slice(0, 8);

  return {
    data: {
      id: existing?.id || generateId('prj'),
      title,
      titleEn: src.titleEn !== undefined ? sanitizeString(src.titleEn, 120) : (existing?.titleEn || ''),
      category: sanitizeString(src.category, 60, existing?.category || 'Web Uygulaması') || 'Web Uygulaması',
      categoryEn: src.categoryEn !== undefined ? sanitizeString(src.categoryEn, 60) : (existing?.categoryEn || ''),
      stage,
      summary: sanitizeString(src.summary, 280, existing?.summary || ''),
      summaryEn: src.summaryEn !== undefined ? sanitizeString(src.summaryEn, 280) : (existing?.summaryEn || ''),
      description: sanitizeString(src.description, 4000, existing?.description || ''),
      descriptionEn: src.descriptionEn !== undefined ? sanitizeString(src.descriptionEn, 4000) : (existing?.descriptionEn || ''),
      challenge: src.challenge !== undefined ? sanitizeString(src.challenge, 1500) : (existing?.challenge || ''),
      challengeEn: src.challengeEn !== undefined ? sanitizeString(src.challengeEn, 1500) : (existing?.challengeEn || ''),
      solution: src.solution !== undefined ? sanitizeString(src.solution, 1500) : (existing?.solution || ''),
      solutionEn: src.solutionEn !== undefined ? sanitizeString(src.solutionEn, 1500) : (existing?.solutionEn || ''),
      outcome: src.outcome !== undefined ? sanitizeString(src.outcome, 1500) : (existing?.outcome || ''),
      outcomeEn: src.outcomeEn !== undefined ? sanitizeString(src.outcomeEn, 1500) : (existing?.outcomeEn || ''),
      client: sanitizeString(src.client, 100, existing?.client || ''),
      year: sanitizeString(src.year, 12, existing?.year || String(new Date().getFullYear())),
      tags: src.tags !== undefined ? sanitizeTags(src.tags) : (existing?.tags || []),
      coverImage,
      gallery: gallery.length ? gallery : [coverImage],
      liveUrl: src.liveUrl !== undefined ? sanitizeUrl(src.liveUrl) : (existing?.liveUrl || ''),
      repoUrl: src.repoUrl !== undefined ? sanitizeUrl(src.repoUrl) : (existing?.repoUrl || ''),
      featured: typeof src.featured === 'boolean' ? src.featured : Boolean(existing?.featured),
      status,
      createdAt: existing?.createdAt || new Date().toISOString()
    }
  };
}

export function sanitizePost(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const title = sanitizeString(src.title, 160, existing?.title || '');
  if (!title) return { error: 'Yazı başlığı zorunludur.' };
  const content = src.content !== undefined ? sanitizeString(src.content, 20000) : (existing?.content || '');
  const contentEn = src.contentEn !== undefined ? sanitizeString(src.contentEn, 20000) : (existing?.contentEn || '');
  const id = existing?.id || generateId('post');
  const slug = sanitizeSlug(src.slug || existing?.slug || title, id);
  const status = ALLOWED_POST_STATUS.has(src.status) ? src.status : (existing?.status || 'published');
  const now = new Date().toISOString();

  return {
    data: {
      id,
      slug,
      title,
      titleEn: src.titleEn !== undefined ? sanitizeString(src.titleEn, 160) : (existing?.titleEn || ''),
      excerpt: src.excerpt !== undefined ? sanitizeString(src.excerpt, 360) : (existing?.excerpt || ''),
      excerptEn: src.excerptEn !== undefined ? sanitizeString(src.excerptEn, 360) : (existing?.excerptEn || ''),
      content,
      contentEn,
      category: sanitizeString(src.category, 60, existing?.category || 'Genel') || 'Genel',
      tags: src.tags !== undefined ? sanitizeTags(src.tags) : (existing?.tags || []),
      coverImage: src.coverImage !== undefined
        ? (sanitizeUrl(src.coverImage) || '/assets/project-1.svg')
        : (existing?.coverImage || '/assets/project-1.svg'),
      readingTime: calcReadingTime(content || src.excerpt || title),
      status,
      featured: typeof src.featured === 'boolean' ? src.featured : Boolean(existing?.featured),
      views: Number.isFinite(Number(existing?.views)) ? Math.max(0, Math.floor(Number(existing.views))) : 0,
      publishedAt: status === 'published' ? (existing?.publishedAt || now) : (existing?.publishedAt || null),
      createdAt: existing?.createdAt || now,
      updatedAt: now
    }
  };
}

export function sanitizeService(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const title = sanitizeString(src.title, 100, existing?.title || '');
  if (!title) return { error: 'Hizmet başlığı zorunludur.' };

  const icon = ALLOWED_ICONS.has(src.icon) ? src.icon : (existing?.icon || 'code');
  const features = src.features !== undefined
    ? sanitizeLineList(src.features, 15, 160)
    : (existing?.features || []);

  return {
    data: {
      id: existing?.id || generateId('srv'),
      title,
      titleEn: src.titleEn !== undefined ? sanitizeString(src.titleEn, 100) : (existing?.titleEn || ''),
      icon,
      price: sanitizeString(src.price, 60, existing?.price || ''),
      duration: sanitizeString(src.duration, 60, existing?.duration || ''),
      description: sanitizeString(src.description, 600, existing?.description || ''),
      descriptionEn: src.descriptionEn !== undefined ? sanitizeString(src.descriptionEn, 600) : (existing?.descriptionEn || ''),
      features,
      active: typeof src.active === 'boolean' ? src.active : (existing ? existing.active : true)
    }
  };
}

export function sanitizeSkill(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const name = sanitizeString(src.name, 80, existing?.name || '');
  if (!name) return { error: 'Yetenek adı zorunludur.' };
  const rawLevel = Number(src.level);
  const level = Number.isFinite(rawLevel)
    ? Math.max(5, Math.min(100, Math.round(rawLevel)))
    : (existing?.level ?? 80);

  return {
    data: {
      id: existing?.id || generateId('skl'),
      name,
      category: sanitizeString(src.category, 50, existing?.category || 'Geliştirme') || 'Geliştirme',
      level
    }
  };
}

export function sanitizeExperience(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const role = sanitizeString(src.role, 120, existing?.role || '');
  if (!role) return { error: 'Pozisyon / başlık zorunludur.' };

  return {
    data: {
      id: existing?.id || generateId('exp'),
      period: sanitizeString(src.period, 60, existing?.period || ''),
      role,
      company: sanitizeString(src.company, 100, existing?.company || ''),
      description: sanitizeString(src.description, 800, existing?.description || '')
    }
  };
}

export function sanitizeMilestone(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const title = sanitizeString(src.title, 120, existing?.title || '');
  if (!title) return { error: 'Kilometre taşı başlığı zorunludur.' };
  return {
    data: {
      id: existing?.id || generateId('ms'),
      date: sanitizeString(src.date, 40, existing?.date || String(new Date().getFullYear())),
      tag: sanitizeString(src.tag, 40, existing?.tag || ''),
      title,
      description: sanitizeString(src.description, 800, existing?.description || '')
    }
  };
}

export function sanitizeTestimonial(input, existing = null) {
  const src = input && typeof input === 'object' ? input : {};
  const author = sanitizeString(src.author, 80, existing?.author || '');
  const quote = sanitizeString(src.quote, 1000, existing?.quote || '');
  if (!author || !quote) return { error: 'Kişi adı ve yorum metni zorunludur.' };
  const rawRating = Number(src.rating);
  const rating = Number.isFinite(rawRating)
    ? Math.max(1, Math.min(5, Math.round(rawRating)))
    : (existing?.rating ?? 5);

  return {
    data: {
      id: existing?.id || generateId('tst'),
      author,
      role: sanitizeString(src.role, 100, existing?.role || ''),
      quote,
      rating
    }
  };
}

export function isValidDateKey(value) {
  return typeof value === 'string' && DATE_RE.test(value);
}

export function isValidTimeSlot(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

export function reorderCollection(items, ids) {
  if (!Array.isArray(ids)) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const next = [];
  const used = new Set();
  for (const rawId of ids) {
    const id = String(rawId);
    if (byId.has(id) && !used.has(id)) {
      next.push(byId.get(id));
      used.add(id);
    }
  }
  for (const item of items) {
    if (!used.has(item.id)) next.push(item);
  }
  return next;
}

export function exportPublicContent(db) {
  const safeSettings = db.settings
    ? {
        ...db.settings,
        notifications: db.settings.notifications
          ? { ...db.settings.notifications, telegramBotToken: '' }
          : undefined
      }
    : db.settings;
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    settings: safeSettings,
    sections: db.sections,
    projects: db.projects,
    services: db.services,
    posts: db.posts,
    skills: db.skills,
    experience: db.experience,
    testimonials: db.testimonials,
    milestones: db.milestones || [],
    guestbook: db.guestbook || [],
    bookings: db.bookings,
    messages: db.messages,
    subscribers: db.subscribers || [],
    analytics: db.analytics,
    stats: db.stats
  };
}

export function validateImportPayload(payload, currentDb) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Geçersiz yedek dosyası biçimi.' };
  }
  const hasAnySection = [
    'settings',
    'sections',
    'projects',
    'services',
    'posts',
    'skills',
    'experience',
    'testimonials',
    'milestones',
    'guestbook',
    'bookings',
    'messages',
    'subscribers'
  ].some((k) => payload[k] !== undefined);
  if (!hasAnySection) {
    return { error: 'Yedek dosyasında içe aktarılacak içerik bölümü bulunamadı.' };
  }

  const next = {
    auth: currentDb.auth,
    settings: sanitizeSettings(payload.settings, currentDb.settings),
    sections: payload.sections !== undefined ? mergeSections(payload.sections) : currentDb.sections,
    projects: Array.isArray(payload.projects)
      ? payload.projects.map((p) => sanitizeProject(p).data).filter(Boolean).slice(0, 200)
      : currentDb.projects,
    services: Array.isArray(payload.services)
      ? payload.services.map((s) => sanitizeService(s).data).filter(Boolean).slice(0, 50)
      : currentDb.services,
    posts: Array.isArray(payload.posts)
      ? payload.posts.map((p) => sanitizePost(p).data).filter(Boolean).slice(0, 300)
      : currentDb.posts,
    skills: Array.isArray(payload.skills)
      ? payload.skills.map((s) => sanitizeSkill(s).data).filter(Boolean).slice(0, 100)
      : currentDb.skills,
    experience: Array.isArray(payload.experience)
      ? payload.experience.map((e) => sanitizeExperience(e).data).filter(Boolean).slice(0, 50)
      : currentDb.experience,
    testimonials: Array.isArray(payload.testimonials)
      ? payload.testimonials.map((t) => sanitizeTestimonial(t).data).filter(Boolean).slice(0, 50)
      : currentDb.testimonials,
    milestones: Array.isArray(payload.milestones)
      ? payload.milestones.map((m) => sanitizeMilestone(m).data).filter(Boolean).slice(0, 40)
      : (currentDb.milestones || []),
    guestbook: Array.isArray(payload.guestbook)
      ? payload.guestbook
          .filter((g) => g && typeof g === 'object' && sanitizeString(g.name, 60) && sanitizeString(g.message, 400))
          .slice(0, 300)
          .map((g) => ({
            id: sanitizeString(g.id, 60) || generateId('gst'),
            name: sanitizeString(g.name, 60),
            role: sanitizeString(g.role, 60),
            message: sanitizeString(g.message, 400),
            status: ALLOWED_GUESTBOOK_STATUS.has(g.status) ? g.status : 'pending',
            createdAt: sanitizeString(g.createdAt, 40) || new Date().toISOString()
          }))
      : (currentDb.guestbook || []),
    bookings: Array.isArray(payload.bookings)
      ? payload.bookings
          .filter((b) => b && typeof b === 'object' && sanitizeString(b.name, 100) && isValidDateKey(b.date) && isValidTimeSlot(b.time))
          .slice(0, 500)
          .map((b) => ({
            id: sanitizeString(b.id, 60) || generateId('bkg'),
            name: sanitizeString(b.name, 100),
            email: sanitizeString(b.email, 140),
            meetingType: sanitizeString(b.meetingType, 80),
            date: b.date,
            time: b.time,
            notes: sanitizeString(b.notes, 1000),
            status: ALLOWED_BOOKING_STATUS.has(b.status) ? b.status : 'pending',
            adminNote: sanitizeString(b.adminNote, 1000),
            createdAt: sanitizeString(b.createdAt, 40) || new Date().toISOString()
          }))
      : currentDb.bookings,
    messages: Array.isArray(payload.messages)
      ? payload.messages
          .filter((m) => m && typeof m === 'object' && sanitizeString(m.name, 100) && sanitizeString(m.message, 4000))
          .slice(0, 500)
          .map((m) => ({
            id: sanitizeString(m.id, 60) || generateId('msg'),
            name: sanitizeString(m.name, 100),
            email: sanitizeString(m.email, 140),
            projectType: sanitizeString(m.projectType, 80),
            budget: sanitizeString(m.budget, 80),
            message: sanitizeString(m.message, 4000),
            status: ALLOWED_MESSAGE_STATUS.has(m.status) ? m.status : 'read',
            note: sanitizeString(m.note, 1000),
            createdAt: sanitizeString(m.createdAt, 40) || new Date().toISOString()
          }))
      : currentDb.messages,
    subscribers: Array.isArray(payload.subscribers)
      ? payload.subscribers
          .filter((s) => s && typeof s === 'object' && sanitizeString(s.email, 140))
          .slice(0, 2000)
          .map((s) => ({
            id: sanitizeString(s.id, 60) || generateId('sub'),
            email: sanitizeString(s.email, 140).toLowerCase(),
            name: sanitizeString(s.name, 80),
            source: sanitizeString(s.source, 80, 'Doğrudan'),
            createdAt: sanitizeString(s.createdAt, 40) || new Date().toISOString()
          }))
      : (currentDb.subscribers || []),
    analytics: payload.analytics && typeof payload.analytics === 'object'
      ? {
          daily: Array.isArray(payload.analytics.daily) ? payload.analytics.daily.slice(-90) : currentDb.analytics.daily,
          projectClicks: payload.analytics.projectClicks && typeof payload.analytics.projectClicks === 'object' ? payload.analytics.projectClicks : currentDb.analytics.projectClicks,
          postViews: payload.analytics.postViews && typeof payload.analytics.postViews === 'object' ? payload.analytics.postViews : currentDb.analytics.postViews,
          devices: payload.analytics.devices && typeof payload.analytics.devices === 'object' ? payload.analytics.devices : currentDb.analytics.devices,
          recentEvents: Array.isArray(payload.analytics.recentEvents) ? payload.analytics.recentEvents.slice(0, 40) : currentDb.analytics.recentEvents
        }
      : currentDb.analytics,
    stats: {
      views: Number.isFinite(Number(payload.stats?.views))
        ? Math.max(0, Math.floor(Number(payload.stats.views)))
        : currentDb.stats.views
    }
  };

  return { data: next };
}
