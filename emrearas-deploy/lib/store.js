import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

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
export const ALLOWED_POST_STATUS = new Set(['published', 'draft']);
export const ALLOWED_MESSAGE_STATUS = new Set(['new', 'read', 'replied', 'archived']);
export const ALLOWED_BOOKING_STATUS = new Set(['pending', 'confirmed', 'cancelled', 'completed']);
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
  'services',
  'blog',
  'about',
  'testimonials',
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
    recentEvents: []
  };
}

export function createSeedAnalytics() {
  const now = new Date();
  const daily = [];
  const viewCurve = [14, 19, 16, 24, 28, 22, 18, 27, 32, 29, 35, 31, 38, 42];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const v = viewCurve[13 - i];
    daily.push({
      date: key,
      views: v,
      projectClicks: Math.max(2, Math.round(v * 0.32)),
      postReads: Math.max(1, Math.round(v * 0.24)),
      contacts: i % 5 === 0 ? 1 : 0,
      bookings: i % 6 === 1 ? 1 : 0,
      cvDownloads: i % 3 === 0 ? 1 : 0
    });
  }
  return {
    daily,
    projectClicks: {
      prj_kuzey_analitik: 41,
      prj_mavi_rota: 29,
      prj_luma_kahve: 22,
      prj_atlas_egitim: 17
    },
    postViews: {
      post_tasarim_sistemi: 54,
      post_performans_rehberi: 38,
      post_freelance_surec: 29
    },
    devices: {
      desktop: 214,
      mobile: 128,
      tablet: 23
    },
    recentEvents: [
      { type: 'view', label: 'Ana sayfa ziyareti', device: 'desktop', at: new Date(now.getTime() - 12 * 60000).toISOString() },
      { type: 'project_click', label: 'Kuzey Analitik Paneli', device: 'desktop', at: new Date(now.getTime() - 45 * 60000).toISOString() },
      { type: 'post_read', label: 'Tasarım Sistemi Kurarken 5 Kritik İlke', device: 'mobile', at: new Date(now.getTime() - 2 * 3600000).toISOString() },
      { type: 'cv_download', label: 'CV görüntülendi / indirildi', device: 'desktop', at: new Date(now.getTime() - 5 * 3600000).toISOString() }
    ]
  };
}

export function recordAnalyticsEvent(db, { type, id = '', label = '', device = 'desktop' }) {
  if (!db.analytics || typeof db.analytics !== 'object') {
    db.analytics = createEmptyAnalytics();
  }
  const key = todayKey();
  if (!Array.isArray(db.analytics.daily)) db.analytics.daily = [];
  let bucket = db.analytics.daily.find((d) => d.date === key);
  if (!bucket) {
    bucket = {
      date: key,
      views: 0,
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
  if (!Array.isArray(db.analytics.recentEvents)) db.analytics.recentEvents = [];

  const dev = device === 'mobile' || device === 'tablet' ? device : 'desktop';

  if (type === 'view') {
    bucket.views += 1;
    db.analytics.devices[dev] = (Number(db.analytics.devices[dev]) || 0) + 1;
    db.stats.views = (Number(db.stats.views) || 0) + 1;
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
      description: 'Farklı ölçeklerde tasarladığım ve geliştirdiğim güncel çalışmalardan örnekler.',
      descriptionEn: 'Recent digital products, design systems, and brand experiences.'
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
      id: 'post_tasarim_sistemi',
      slug: 'tasarim-sistemi-kurarken-5-kritik-ilke',
      title: 'Tasarım Sistemi Kurarken 5 Kritik İlke',
      titleEn: '5 Critical Principles for Building a Design System',
      excerpt: 'Büyüyen ürün ekiplerinde hızı ve tutarlılığı koruyan ölçeklenebilir bir bileşen dili nasıl kurulur?',
      excerptEn: 'How growing product teams build scalable component languages that preserve speed and consistency.',
      content: `Bir tasarım sistemi yalnızca renk paleti ve buton setinden ibaret değildir; ekiplerin ortak konuşma dilidir.

## 1. Önce Token Mimarisi
Renkleri, boşlukları ve yazı boyutlarını doğrudan bileşenlere yazmak yerine **anlamsal tokenlar** kullanın. Böylece karanlık/aydınlık tema geçişi tek bir katmandan yönetilir.

## 2. Küçük Başlayın, Gerçek İhtiyaçla Büyütün
İlk günden 80 bileşen tasarlamak yerine üründe en sık kullanılan 8–10 çekirdek bileşeni mükemmel hale getirin.

## 3. Erişilebilirliği Varsayılan Yapın
- Kontrast oranlarını her zaman kontrol edin
- Klavye ile gezinme ve odak halkalarını unutmayın
- Anlamlı \`aria-label\` açıklamaları ekleyin

> İyi bir tasarım sistemi geliştiriciyi kısıtlamaz; tekrar eden karar yükünü ortadan kaldırarak yaratıcı alana yer açar.`,
      contentEn: `A design system is more than a color palette and buttons — it is the shared language of your team.

## 1. Start with Design Tokens
Use **semantic tokens** for color, spacing, and typography so dark/light themes remain effortless to maintain.

## 2. Start Small and Grow from Real Needs
Instead of shipping 80 components on day one, polish the 8–10 core primitives used across every screen.

## 3. Make Accessibility Default
- Check color contrast early
- Support keyboard navigation and focus rings
- Include meaningful \`aria-label\` attributes

> Great design systems do not restrict engineers; they remove repetitive decisions.`,
      category: 'Tasarım',
      tags: ['Design System', 'UI/UX', 'Token'],
      coverImage: '/assets/project-4.svg',
      readingTime: 3,
      status: 'published',
      featured: true,
      views: 54,
      publishedAt: isoAgo(6),
      createdAt: isoAgo(6),
      updatedAt: isoAgo(6)
    },
    {
      id: 'post_performans_rehberi',
      slug: 'modern-web-uygulamalarinda-hiz-optimizasyonu',
      title: 'Modern Web Uygulamalarında Hız Optimizasyonu',
      titleEn: 'Speed Optimization in Modern Web Applications',
      excerpt: 'Kullanıcıyı bekletmeyen, Core Web Vitals değerleri yüksek arayüzler için pratik kontrol listesi.',
      excerptEn: 'A practical checklist for interfaces with fast load times and strong Core Web Vitals.',
      content: `Hız, kullanıcı deneyiminin sessiz ama en belirleyici parçasıdır. Araştırmalar ilk açılış süresindeki her saniyelik gecikmenin dönüşümü düşürdüğünü gösteriyor.

## Görsel ve Font Stratejisi
- Büyük görselleri \`WebP\` formatına dönüştürün
- Ekran dışı görsellere \`loading="lazy"\` ekleyin
- Yalnızca ihtiyaç duyulan font ağırlıklarını yükleyin

## Gereksiz JavaScript Yükünü Azaltın
Küçük etkileşimler için ağır kütüphaneler eklemek yerine modern tarayıcı API'larını ve hafif ES modüllerini tercih edin.

## Algılanan Hız
İçerik yüklenirken boş ekran yerine temiz bir iskelet yapı veya hızlı geçiş animasyonu kullanmak uygulamayı olduğundan çok daha akıcı hissettirir.`,
      contentEn: `Performance is the quiet but decisive layer of great UX.

## Image & Font Strategy
- Prefer modern \`WebP\` images
- Add \`loading="lazy"\` for off-screen media
- Only ship the font weights you actually use

## Reduce Unnecessary JavaScript
Reach for native browser APIs and lean ES modules before adding heavy dependencies.

## Perceived Speed
Clean loading states and snappy micro-transitions make applications feel instantaneous.`,
      category: 'Mühendislik',
      tags: ['Performans', 'Web', 'Frontend'],
      coverImage: '/assets/project-1.svg',
      readingTime: 2,
      status: 'published',
      featured: false,
      views: 38,
      publishedAt: isoAgo(18),
      createdAt: isoAgo(18),
      updatedAt: isoAgo(18)
    },
    {
      id: 'post_freelance_surec',
      slug: 'fikirden-yayina-urun-gelistirme-surecim',
      title: 'Fikirden Yayına Ürün Geliştirme Sürecim',
      titleEn: 'My Product Process from Idea to Launch',
      excerpt: 'Bir projeye başlarken keşif, tasarım, geliştirme ve teslim aşamalarını nasıl şeffaf yönetiyorum?',
      excerptEn: 'How I run discovery, design, engineering, and launch transparently on client projects.',
      content: `Başarılı bir dijital ürün tesadüf değil, net adımlarla ilerleyen şeffaf bir iş birliğinin sonucudur.

## Hafta 1: Keşif ve Yol Haritası
Hedef kitleyi, iş hedeflerini ve öncelikli ekranları netleştiririz. Kapsam ve zaman çizelgesi baştan yazılı olarak paylaşılır.

## Hafta 2–3: Arayüz Tasarımı & Prototip
Tıklanabilir prototiple akışı erken test eder, geri bildirimleri hızlıca uygularız.

## Hafta 3–5: Geliştirme ve Yayına Alma
Kodlama, mobil uyumluluk, hız testleri ve yönetim paneli kurulumu tamamlandıktan sonra proje canlıya alınır.

> Her hafta sonu kısa bir canlı önizleme bağlantısı paylaşarak sürprizsiz bir süreç yürütüyorum.`,
      contentEn: `Successful digital products come from clear milestones and transparent collaboration.

## Week 1: Discovery & Roadmap
We align on goals, audience, and core screens with a clear written timeline.

## Weeks 2–3: UI Design & Prototype
Interactive prototypes validate flows early before engineering begins.

## Weeks 3–5: Engineering & Launch
Responsive implementation, CMS setup, and performance checks bring the product live.

> I share a live preview link every week so there are never surprises.`,
      category: 'Süreç',
      tags: ['Freelance', 'Ürün', 'İş Akışı'],
      coverImage: '/assets/project-3.svg',
      readingTime: 2,
      status: 'published',
      featured: false,
      views: 29,
      publishedAt: isoAgo(30),
      createdAt: isoAgo(30),
      updatedAt: isoAgo(30)
    }
  ];
}

export function createSeedBookings() {
  const now = new Date();
  const nextWeekday = (offsetDays) => {
    const d = new Date(now.getTime() + offsetDays * 86400000);
    while (d.getDay() === 0 || d.getDay() === 6) {
      d.setDate(d.getDate() + 1);
    }
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: 'bkg_demo_1',
      name: 'Burak Özkan',
      email: 'burak@novayazilim.com',
      meetingType: 'Ücretsiz Ön Görüşme (30 dk)',
      date: nextWeekday(2),
      time: '14:00',
      notes: 'Yeni SaaS ürünümüzün arayüz tasarımı ve frontend mimarisi üzerine konuşmak isteriz.',
      status: 'pending',
      adminNote: '',
      createdAt: new Date(now.getTime() - 4 * 3600000).toISOString()
    },
    {
      id: 'bkg_demo_2',
      name: 'Seda Karaca',
      email: 'seda@studioornek.com',
      meetingType: 'Proje Keşif Toplantısı (45 dk)',
      date: nextWeekday(4),
      time: '11:30',
      notes: 'Marka yenileme ve portföy sitesi kapsamını netleştirelim.',
      status: 'confirmed',
      adminNote: 'Google Meet daveti takvime eklendi.',
      createdAt: new Date(now.getTime() - 26 * 3600000).toISOString()
    }
  ];
}

export function createDefaultEnSettings() {
  return {
    role: 'Product Designer & Full-Stack Developer',
    availabilityLabel: 'Available for new projects',
    headerCtaLabel: 'Get a Quote',
    hero: {
      badge: 'Independent studio based in Istanbul',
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
        'Over the past 7 years, I have built web applications, SaaS dashboards, and brand-focused digital showcases. I focus on interfaces that feel effortless, load instantly, and stay easy to maintain.'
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
      title: 'Emre Aras — Product Designer & Full-Stack Developer',
      description: 'Personal portfolio of Emre Aras: web applications, UI/UX design, brand identity, and consulting.'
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
      '7+ yıllık deneyime sahip ürün tasarımcısı ve full-stack geliştirici. Karmaşık iş akışlarını sade, hızlı ve ölçeklenebilir web deneyimlerine dönüştürmeye odaklanıyorum.',
    summaryEn:
      'Product designer and full-stack developer with 7+ years of experience turning complex workflows into clean, fast, and scalable web experiences.',
    education: [
      {
        id: 'edu_1',
        period: '2014 — 2018',
        degree: 'Bilgisayar Mühendisliği (Lisans)',
        school: 'İstanbul Teknik Üniversitesi',
        note: 'İnsan-Bilgisayar Etkileşimi ve Web Teknolojileri'
      }
    ],
    languages: [
      { id: 'lng_tr', name: 'Türkçe', level: 'Ana Dil' },
      { id: 'lng_en', name: 'İngilizce', level: 'İleri Düzey (C1)' }
    ],
    certifications: [
      { id: 'crt_1', title: 'Google UX Design Professional Certificate', issuer: 'Coursera / Google', year: '2023' },
      { id: 'crt_2', title: 'Web Accessibility Specialist (WCAG)', issuer: 'IAAP', year: '2024' }
    ]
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
        badge: 'İstanbul merkezli bağımsız stüdyo',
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
          'Son 7 yıldır web uygulamaları, SaaS panelleri ve marka odaklı dijital vitrinler üretiyorum. Kullanıcıların zahmetsizce kullandığı, performanslı ve bakımı kolay arayüzler kurmaya odaklanıyorum.',
        stats: [
          { id: 'st_exp', value: '7+', label: 'Yıl deneyim' },
          { id: 'st_prj', value: '42', label: 'Tamamlanan proje' },
          { id: 'st_cli', value: '28', label: 'Mutlu müşteri' }
        ]
      },
      contact: {
        email: 'merhaba@emrearas.dev',
        phone: '+90 555 000 00 00',
        location: 'Kadıköy, İstanbul',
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
        { id: 'soc_github', platform: 'github', label: 'GitHub', url: 'https://github.com/' },
        { id: 'soc_linkedin', platform: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com/' },
        { id: 'soc_instagram', platform: 'instagram', label: 'Instagram', url: 'https://instagram.com/' },
        { id: 'soc_x', platform: 'x', label: 'X', url: 'https://x.com/' },
        { id: 'soc_behance', platform: 'behance', label: 'Behance', url: 'https://behance.net/' }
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
      seo: {
        title: 'Emre Aras — Ürün Tasarımcısı & Full-Stack Geliştirici',
        description:
          'Emre Aras kişisel portföyü: web uygulamaları, UI/UX tasarım, marka kimliği ve teknik danışmanlık.'
      },
      footer: {
        text: '© 2026 Emre Aras. Tüm hakları saklıdır.',
        showPortalLink: true,
        links: [
          { id: 'ft_projects', label: 'Projeler', labelEn: 'Projects', url: '#projeler', newTab: false },
          { id: 'ft_blog', label: 'Blog', labelEn: 'Blog', url: '#blog', newTab: false },
          { id: 'ft_cv', label: 'CV', labelEn: 'Resume', url: '/cv', newTab: false },
          { id: 'ft_contact', label: 'İletişim', labelEn: 'Contact', url: '#iletisim', newTab: false }
        ]
      }
    },
    sections: createDefaultSections(),
    projects: [
      {
        id: 'prj_kuzey_analitik',
        title: 'Kuzey Analitik Paneli',
        titleEn: 'Kuzey Analytics Dashboard',
        category: 'Web Uygulaması',
        categoryEn: 'Web App',
        summary: 'E-ticaret ekipleri için gerçek zamanlı satış, kohort ve stok takip platformu.',
        summaryEn: 'Real-time sales, cohort, and inventory tracking platform for e-commerce teams.',
        description:
          'Çoklu mağaza verilerini tek bir sade kontrol panelinde birleştiren SaaS ürünü. Modüler grafik bileşenleri, klavye kısayolları ve karanlık/aydınlık tema desteğiyle ekip içi raporlama süresi %60 azaltıldı.',
        descriptionEn:
          'A SaaS product unifying multi-store metrics into one clean control center. Modular charts, keyboard shortcuts, and dark/light themes reduced team reporting time by 60%.',
        client: 'Kuzey Teknoloji',
        year: '2026',
        tags: ['Dashboard', 'Design System', 'Performans', 'E-Ticaret'],
        coverImage: '/assets/project-1.svg',
        liveUrl: 'https://example.com/kuzey',
        repoUrl: 'https://github.com/',
        featured: true,
        status: 'published',
        createdAt: isoAgo(12)
      },
      {
        id: 'prj_mavi_rota',
        title: 'Mavi Rota Seyahat Uygulaması',
        titleEn: 'Blue Route Travel App',
        category: 'Mobil Uygulama',
        categoryEn: 'Mobile App',
        summary: 'Kişiselleştirilmiş gezi planları ve çevrimdışı harita deneyimi sunan mobil arayüz.',
        summaryEn: 'Mobile interface offering personalized itineraries and offline map discovery.',
        description:
          'Kullanıcıların hafta sonu kaçamaklarını dakikalar içinde planlamasını sağlayan rota ve keşif uygulaması. Akıcı geçişler, yüksek kontrastlı dış mekan modu ve tek elle kullanım ergonomisi ön planda tutuldu.',
        descriptionEn:
          'A trip planning app helping travelers organize weekend getaways in minutes with fluid transitions, outdoor contrast mode, and one-handed ergonomics.',
        client: 'Mavi Rota Labs',
        year: '2026',
        tags: ['Mobil UX', 'Prototipleme', 'Harita', 'iOS / Android'],
        coverImage: '/assets/project-2.svg',
        liveUrl: 'https://example.com/mavirota',
        repoUrl: '',
        featured: true,
        status: 'published',
        createdAt: isoAgo(28)
      },
      {
        id: 'prj_luma_kahve',
        title: 'Luma Kahve Kavurucusu',
        titleEn: 'Luma Coffee Roastery',
        category: 'Marka Kimliği',
        categoryEn: 'Brand Identity',
        summary: 'Nitelikli kahve markası için görsel kimlik, ambalaj dili ve dijital vitrin.',
        summaryEn: 'Visual identity, packaging direction, and online showcase for a specialty coffee roaster.',
        description:
          'Sıcak tipografi, sade renk paleti ve hikâye odaklı ürün sunumuyla hem fiziksel paketlerde hem de online abonelik sitesinde tutarlı bir marka dünyası oluşturuldu.',
        descriptionEn:
          'Warm typography, restrained colors, and story-driven presentation crafted a cohesive brand across physical bags and the online subscription store.',
        client: 'Luma Roastery',
        year: '2025',
        tags: ['Marka Kimliği', 'Tipografi', 'Web Vitrini', 'Ambalaj'],
        coverImage: '/assets/project-3.svg',
        liveUrl: 'https://example.com/luma',
        repoUrl: '',
        featured: true,
        status: 'published',
        createdAt: isoAgo(46)
      },
      {
        id: 'prj_atlas_egitim',
        title: 'Atlas UI Tasarım Sistemi',
        titleEn: 'Atlas UI Design System',
        category: 'UI/UX Tasarım',
        categoryEn: 'UI/UX Design',
        summary: 'Çevrimiçi eğitim platformu için 90+ erişilebilir bileşen içeren çoklu ürün sistemi.',
        summaryEn: 'Multi-product system with 90+ accessible components for an online learning platform.',
        description:
          'Farklı ürün ekiplerinin aynı dilde hızla yeni ekranlar üretebilmesi için token mimarisi, dokümantasyon ve etkileşimli örneklerden oluşan ölçeklenebilir bir bileşen kütüphanesi kurgulandı.',
        descriptionEn:
          'A scalable component library featuring design tokens, documentation, and interactive examples enabling multiple teams to ship faster together.',
        client: 'Atlas Akademi',
        year: '2025',
        tags: ['UI Kit', 'Erişilebilirlik', 'Token Mimarisi', 'Figma'],
        coverImage: '/assets/project-4.svg',
        liveUrl: 'https://example.com/atlas',
        repoUrl: 'https://github.com/',
        featured: false,
        status: 'published',
        createdAt: isoAgo(65)
      }
    ],
    services: [
      {
        id: 'srv_web_dev',
        title: 'Web Geliştirme',
        titleEn: 'Web Development',
        icon: 'code',
        price: '₺35.000+',
        duration: '3–6 hafta',
        description: 'Hızlı açılan, mobil uyumlu, SEO dostu kurumsal siteler ve özel web uygulamaları.',
        descriptionEn: 'Fast, responsive, SEO-friendly websites and custom web applications.',
        features: [
          'Duyarlı (responsive) modern arayüz',
          'Yönetim paneli ve dinamik içerik',
          'Hız ve temel SEO optimizasyonu',
          'Yayın sonrası 30 gün teknik destek'
        ],
        active: true
      },
      {
        id: 'srv_uiux',
        title: 'UI/UX Tasarım',
        titleEn: 'UI/UX Design',
        icon: 'palette',
        price: '₺25.000+',
        duration: '2–4 hafta',
        description: 'Kullanıcı araştırması, bilgi mimarisi, etkileşimli prototip ve yüksek sadakatli arayüzler.',
        descriptionEn: 'User research, information architecture, interactive prototypes, and high-fidelity UI.',
        features: [
          'Kullanıcı akışları ve tel kafes (wireframe)',
          'Koyu/açık tema destekli tasarım dili',
          'Geliştiriciye hazır bileşen kütüphanesi',
          'Tıklanabilir prototip teslimi'
        ],
        active: true
      },
      {
        id: 'srv_consulting',
        title: 'Teknik Danışmanlık',
        titleEn: 'Technical Consulting',
        icon: 'compass',
        price: '₺4.500 / oturum',
        duration: 'Esnek',
        description: 'Mevcut ürünlerde performans iyileştirme, arayüz denetimi ve tasarım sistemi kurulumu.',
        descriptionEn: 'Performance audits, UX reviews, and design system architecture for existing products.',
        features: [
          'UX ve erişilebilirlik incelemesi',
          'Frontend mimari ve kod kalitesi değerlendirmesi',
          'Yol haritası ve önceliklendirme raporu',
          'Ekip içi bilgi aktarımı'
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
        period: '2023 — Günümüz',
        role: 'Bağımsız Ürün Tasarımcısı & Geliştirici',
        company: 'Serbest Stüdyo',
        description: 'Girişimler ve ajanslar için uçtan uca web ürünleri, tasarım sistemleri ve marka vitrinleri geliştiriyorum.'
      },
      {
        id: 'exp_2',
        period: '2020 — 2023',
        role: 'Kıdemli Arayüz Geliştiricisi',
        company: 'Kuzey Teknoloji',
        description: 'Kurumsal analitik panelinin frontend mimarisini ve paylaşımlı UI bileşen kütüphanesini yönettim.'
      },
      {
        id: 'exp_3',
        period: '2018 — 2020',
        role: 'UI/UX Tasarımcısı',
        company: 'Atölye Dijital',
        description: 'E-ticaret, fintech ve eğitim sektörlerinde 15+ web ve mobil ürünün arayüz tasarımını üstlendim.'
      }
    ],
    testimonials: [
      {
        id: 'tst_1',
        author: 'Selin Kaya',
        role: 'Ürün Müdürü, Kuzey Teknoloji',
        quote: 'Karmaşık analitik ekranlarını ekibimizin her gün keyifle kullandığı sade bir yapıya dönüştürdü. İletişim ve teslim disiplini kusursuzdu.',
        rating: 5
      },
      {
        id: 'tst_2',
        author: 'Kerem Arslan',
        role: 'Kurucu, Luma Roastery',
        quote: 'Markamızın ruhunu ilk görüşmede yakaladı. Yeni site yayına girdikten sonraki ilk ayda abonelik taleplerimiz belirgin şekilde arttı.',
        rating: 5
      },
      {
        id: 'tst_3',
        author: 'Elif Demir',
        role: 'Teknoloji Lideri, Atlas Akademi',
        quote: 'Kurduğu tasarım sistemi sayesinde farklı takımların ürettiği sayfalar artık tek bir elden çıkmış gibi görünüyor ve çok daha hızlı geliştiriliyor.',
        rating: 5
      }
    ],
    bookings: createSeedBookings(),
    messages: [
      {
        id: 'msg_demo_1',
        name: 'Zeynep Aydın',
        email: 'zeynep@ornekstudio.com',
        projectType: 'Web Geliştirme',
        budget: '₺40.000 — ₺70.000',
        message: 'Merhaba Emre, yeni danışmanlık girişimimiz için sade ve yönetim panelli bir tanıtım sitesi yaptırmak istiyoruz. Önümüzdeki hafta kısa bir görüşme planlayabilir miyiz?',
        status: 'new',
        note: '',
        createdAt: isoAgo(1)
      },
      {
        id: 'msg_demo_2',
        name: 'Mert Şahin',
        email: 'mert@fintechornek.com',
        projectType: 'UI/UX Tasarım',
        budget: '₺25.000 — ₺40.000',
        message: 'Mobil uygulamamızın onboarding akışını yenilemek istiyoruz. Referans projelerinizi inceledik, uygunluğunuzu öğrenebilir miyiz?',
        status: 'replied',
        note: 'Teklif taslağı e-posta ile iletildi.',
        createdAt: isoAgo(5)
      }
    ],
    analytics: createSeedAnalytics(),
    stats: {
      views: 365
    }
  };
}

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function loadDb() {
  ensureDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    saveDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const merged = mergeWithDefaults(parsed);
    saveDb(merged);
    return merged;
  } catch {
    const backupPath = `${DB_PATH}.corrupt-${Date.now()}`;
    try {
      fs.copyFileSync(DB_PATH, backupPath);
    } catch {
      // Ignore backup error
    }
    const seed = createSeedData();
    saveDb(seed);
    return seed;
  }
}

export function saveDb(db) {
  ensureDirs();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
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

  // Ensure all built-in sections exist — insert new ones before `contact` if possible
  for (const def of defaults) {
    if (!seenBuiltinTypes.has(def.type) && !seenIds.has(def.id)) {
      const contactIdx = result.findIndex((s) => s.builtin && s.type === 'contact');
      if (contactIdx !== -1 && (def.type === 'booking' || def.type === 'blog')) {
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
  return {
    auth: data?.auth && typeof data.auth.username === 'string' && typeof data.auth.passwordHash === 'string'
      ? {
          username: data.auth.username,
          passwordHash: data.auth.passwordHash,
          isDefault: Boolean(data.auth.isDefault),
          updatedAt: data.auth.updatedAt || seed.auth.updatedAt
        }
      : seed.auth,
    settings: sanitizeSettings(data?.settings, seed.settings),
    sections: mergeSections(data?.sections),
    projects: Array.isArray(data?.projects) ? data.projects : seed.projects,
    services: Array.isArray(data?.services) ? data.services : seed.services,
    posts: Array.isArray(data?.posts) ? data.posts : seed.posts,
    skills: Array.isArray(data?.skills) ? data.skills : seed.skills,
    experience: Array.isArray(data?.experience) ? data.experience : seed.experience,
    testimonials: Array.isArray(data?.testimonials) ? data.testimonials : seed.testimonials,
    bookings: Array.isArray(data?.bookings) ? data.bookings : seed.bookings,
    messages: Array.isArray(data?.messages) ? data.messages : seed.messages,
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
          recentEvents: Array.isArray(data.analytics.recentEvents) ? data.analytics.recentEvents.slice(0, 40) : []
        }
      : seed.analytics,
    stats: {
      views: Number.isFinite(Number(data?.stats?.views)) ? Math.max(0, Math.floor(Number(data.stats.views))) : seed.stats.views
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
    seo: {
      title: sanitizeString(src.seo?.title, 140, base.seo.title),
      description: sanitizeString(src.seo?.description, 300, base.seo.description)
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

  return {
    data: {
      id: existing?.id || generateId('prj'),
      title,
      titleEn: src.titleEn !== undefined ? sanitizeString(src.titleEn, 120) : (existing?.titleEn || ''),
      category: sanitizeString(src.category, 60, existing?.category || 'Web Uygulaması') || 'Web Uygulaması',
      categoryEn: src.categoryEn !== undefined ? sanitizeString(src.categoryEn, 60) : (existing?.categoryEn || ''),
      summary: sanitizeString(src.summary, 280, existing?.summary || ''),
      summaryEn: src.summaryEn !== undefined ? sanitizeString(src.summaryEn, 280) : (existing?.summaryEn || ''),
      description: sanitizeString(src.description, 4000, existing?.description || ''),
      descriptionEn: src.descriptionEn !== undefined ? sanitizeString(src.descriptionEn, 4000) : (existing?.descriptionEn || ''),
      client: sanitizeString(src.client, 100, existing?.client || ''),
      year: sanitizeString(src.year, 12, existing?.year || String(new Date().getFullYear())),
      tags: src.tags !== undefined ? sanitizeTags(src.tags) : (existing?.tags || []),
      coverImage: src.coverImage !== undefined
        ? (sanitizeUrl(src.coverImage) || '/assets/project-1.svg')
        : (existing?.coverImage || '/assets/project-1.svg'),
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
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    settings: db.settings,
    sections: db.sections,
    projects: db.projects,
    services: db.services,
    posts: db.posts,
    skills: db.skills,
    experience: db.experience,
    testimonials: db.testimonials,
    bookings: db.bookings,
    messages: db.messages,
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
    'bookings',
    'messages'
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
