import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import {
  UPLOADS_DIR,
  ALLOWED_MESSAGE_STATUS,
  ALLOWED_BOOKING_STATUS,
  ALLOWED_GUESTBOOK_STATUS,
  initDb,
  saveDb,
  createSeedData,
  createEmptyAnalytics,
  recordAnalyticsEvent,
  hashPassword,
  verifyPassword,
  generateId,
  sanitizeString,
  sanitizeSettings,
  sanitizeSection,
  sanitizeProject,
  sanitizePost,
  sanitizeService,
  sanitizeSkill,
  sanitizeExperience,
  sanitizeMilestone,
  sanitizeTestimonial,
  isValidDateKey,
  isValidTimeSlot,
  reorderCollection,
  exportPublicContent,
  validateImportPayload
} from './lib/store.js';
import {
  isCloudEnabled,
  flushCloudWrites,
  cloudSaveMedia,
  cloudGetMedia,
  cloudListMedia,
  cloudDeleteMedia
} from './lib/cloud.js';
import { getNotifyConfig, sendNotification } from './lib/notify.js';
import {
  projectSlug,
  findProjectBySlugOrId,
  buildSeoMetaAndJsonLd,
  renderSsrMainHtml,
  renderSsrCvHtml,
  buildSitemapXml,
  buildRssXml,
  buildLlmsTxt
} from './lib/seo.js';
import {
  isValidIndexNowKey,
  buildAllSiteUrls,
  pingIndexNow
} from './lib/indexnow.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(path.join(__dirname, 'public'));
const ASSETS_DIR = path.resolve(path.join(PUBLIC_DIR, 'assets'));
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'portal_session';
const VISITOR_COOKIE = 'ea_vid';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const VISITOR_TTL_S = 30 * 24 * 60 * 60;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.rss': 'application/rss+xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

const ALLOWED_IMAGE_MIME = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif']
]);

const REORDERABLE_COLLECTIONS = new Set([
  'sections',
  'projects',
  'services',
  'posts',
  'skills',
  'experience',
  'milestones',
  'testimonials'
]);

const MEDIA_EXT_RE = /\.(png|jpe?g|webp|gif|svg|pdf)$/i;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let db = await initDb();
const sessions = new Map();

function pruneSessions() {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) sessions.delete(token);
  }
}

function detectDevice(userAgent = '') {
  const ua = String(userAgent).toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) return 'mobile';
  return 'desktop';
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function getSession(req) {
  pruneSessions();
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(token);
    return null;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  return { token, ...session };
}

function isSecureRequest(req) {
  return process.env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req, res, token) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure}`
  );
}

function clearSessionCookie(req, res) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    ...extraHeaders
  });
  res.end(body);
}

function sendBufferedResponse(req, res, status, contentType, bodyInput, extraHeaders = {}) {
  const raw = Buffer.isBuffer(bodyInput) ? bodyInput : Buffer.from(String(bodyInput ?? ''), 'utf8');
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  const compressible = /^(text\/|application\/(json|xml|rss\+xml|javascript)|image\/svg\+xml)/i.test(contentType);
  const useGzip = acceptEnc.includes('gzip') && raw.length > 1024 && compressible;
  const payload = useGzip ? zlib.gzipSync(raw) : raw;
  const headers = {
    'Content-Type': contentType,
    'Content-Length': payload.length,
    'Vary': 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff',
    ...(useGzip ? { 'Content-Encoding': 'gzip' } : {}),
    ...extraHeaders
  };
  res.writeHead(status, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(payload);
}

function sendText(res, status, text) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(text);
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        reject(Object.assign(new Error('İstek boyutu sınırı aşıldı.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Geçersiz JSON verisi.'), { status: 400 }));
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function serveFile(res, baseDir, relativePath, cacheControl = 'no-cache', extraHeaders = {}, method = 'GET') {
  const resolvedBase = path.resolve(baseDir);
  let decoded;
  try {
    decoded = decodeURIComponent(relativePath);
  } catch {
    sendText(res, 400, 'Geçersiz URL.');
    return;
  }
  const normalized = decoded.replace(/^[/\\]+/, '');
  const target = path.resolve(resolvedBase, normalized);
  if (!target.startsWith(resolvedBase + path.sep) && target !== resolvedBase) {
    sendText(res, 403, 'Erişim reddedildi.');
    return;
  }
  let stat;
  try {
    stat = fs.statSync(target);
    if (!stat.isFile()) {
      sendText(res, 404, 'Dosya bulunamadı.');
      return;
    }
  } catch {
    sendText(res, 404, 'Dosya bulunamadı.');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(target).pipe(res);
}

function requireAuth(req, res) {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Oturum gerekli. Lütfen tekrar giriş yapın.' });
    return null;
  }
  return session;
}

async function listMediaItems() {
  const byName = new Map();

  if (isCloudEnabled()) {
    try {
      const cloudItems = await cloudListMedia();
      for (const item of cloudItems) {
        byName.set(item.name, item);
      }
    } catch (err) {
      console.error('[cloudListMedia error]', err.message);
    }
  }

  if (fs.existsSync(UPLOADS_DIR)) {
    const entries = fs.readdirSync(UPLOADS_DIR);
    for (const name of entries) {
      if (!MEDIA_EXT_RE.test(name) || byName.has(name)) continue;
      const fullPath = path.join(UPLOADS_DIR, name);
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        byName.set(name, {
          name,
          url: `/uploads/${name}`,
          size: stat.size,
          createdAt: stat.mtime.toISOString(),
          builtin: false
        });
      } catch {
        // ignore unreadable file
      }
    }
  }

  const uploaded = [...byName.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const builtin = [];

  if (fs.existsSync(ASSETS_DIR)) {
    const entries = fs.readdirSync(ASSETS_DIR).sort();
    for (const name of entries) {
      if (!MEDIA_EXT_RE.test(name)) continue;
      const fullPath = path.join(ASSETS_DIR, name);
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile()) continue;
        builtin.push({
          name,
          url: `/assets/${name}`,
          size: stat.size,
          createdAt: stat.mtime.toISOString(),
          builtin: true
        });
      } catch {
        // ignore unreadable file
      }
    }
  }
  return [...uploaded, ...builtin];
}

function getPublicSitePayload() {
  const { notifications: _omitNotifications, ...publicSettings } = db.settings || {};
  return {
    settings: publicSettings,
    sections: db.sections.filter((sec) => sec.visible !== false),
    projects: db.projects.filter((p) => p.status === 'published'),
    services: db.services.filter((s) => s.active !== false),
    posts: db.posts.filter((p) => p.status === 'published'),
    skills: db.skills,
    experience: db.experience,
    milestones: db.milestones || [],
    testimonials: db.testimonials,
    guestbook: (db.guestbook || []).filter((g) => g.status === 'approved')
  };
}

function escapeAttr(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getBaseOrigin(req) {
  const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = protoHeader === 'https' || protoHeader === 'http' ? protoHeader : 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim();
  return `${proto}://${host}`;
}

function renderIndexHtmlWithSeo(req, res, { postSlug = null, projectSlug = null } = {}) {
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  let html;
  try {
    html = fs.readFileSync(indexPath, 'utf8');
  } catch {
    return sendText(res, 404, 'Sayfa bulunamadı.');
  }

  const origin = getBaseOrigin(req);
  let post = null;
  let project = null;
  let pageType = 'home';

  if (postSlug) {
    post = db.posts.find((p) => p.status === 'published' && (p.slug === postSlug || p.id === postSlug)) || null;
    if (post) pageType = 'post';
  } else if (projectSlug) {
    project = findProjectBySlugOrId(db.projects, projectSlug);
    if (project) pageType = 'project';
  }

  const metaBlock = buildSeoMetaAndJsonLd({ db, origin, post, project, pageType });
  const ssrMain = renderSsrMainHtml({ db, origin, post, project });

  let rendered = html.includes('<!-- SEO_META -->')
    ? html.replace('<!-- SEO_META -->', metaBlock)
    : html;
  rendered = rendered.includes('<!-- SSR_CONTENT -->')
    ? rendered.replace('<!-- SSR_CONTENT -->', ssrMain)
    : rendered;

  return sendBufferedResponse(req, res, 200, 'text/html; charset=utf-8', rendered, {
    'Cache-Control': 'no-cache'
  });
}

function renderCvHtmlWithSeo(req, res) {
  const cvPath = path.join(PUBLIC_DIR, 'cv.html');
  let html;
  try {
    html = fs.readFileSync(cvPath, 'utf8');
  } catch {
    return sendText(res, 404, 'Sayfa bulunamadı.');
  }

  const origin = getBaseOrigin(req);
  const metaBlock = buildSeoMetaAndJsonLd({ db, origin, pageType: 'cv' });
  const ssrCv = renderSsrCvHtml(db);

  let rendered = html.includes('<!-- SEO_META -->')
    ? html.replace('<!-- SEO_META -->', metaBlock)
    : html;
  rendered = rendered.includes('<!-- SSR_CV -->')
    ? rendered.replace('<!-- SSR_CV -->', ssrCv)
    : rendered;

  return sendBufferedResponse(req, res, 200, 'text/html; charset=utf-8', rendered, {
    'Cache-Control': 'no-cache'
  });
}

function renderNosDemoHtmlWithSeo(req, res) {
  const filePath = path.join(PUBLIC_DIR, 'nos-demo.html');
  let html;
  try {
    html = fs.readFileSync(filePath, 'utf8');
  } catch {
    return sendText(res, 404, 'Sayfa bulunamadı.');
  }
  const origin = getBaseOrigin(req);
  const metaBlock = buildSeoMetaAndJsonLd({ db, origin, pageType: 'tool_nos' });
  const rendered = html.includes('<!-- SEO_META -->')
    ? html.replace('<!-- SEO_META -->', metaBlock)
    : html;
  return sendBufferedResponse(req, res, 200, 'text/html; charset=utf-8', rendered, {
    'Cache-Control': 'no-cache'
  });
}

function detectReferrer(refererHeader, hostHeader) {
  if (!refererHeader || typeof refererHeader !== 'string') return 'Doğrudan';
  try {
    const parsed = new URL(refererHeader);
    const refHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const curHost = String(hostHeader || '').split(':')[0].toLowerCase().replace(/^www\./, '');
    if (!refHost || refHost === curHost) return 'Doğrudan';
    return refHost;
  } catch {
    return 'Doğrudan';
  }
}

function getOrCreateVisitorHash(req, res) {
  const cookies = parseCookies(req);
  let vid = cookies[VISITOR_COOKIE];
  if (!vid || typeof vid !== 'string' || vid.length < 8) {
    vid = crypto.randomBytes(16).toString('hex');
    const secure = isSecureRequest(req) ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${VISITOR_COOKIE}=${encodeURIComponent(vid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${VISITOR_TTL_S}${secure}`
    );
  }
  return crypto.createHash('sha256').update(vid).digest('hex').slice(0, 16);
}

function publicAnalyticsView(analytics) {
  const a = analytics || {};
  return {
    daily: Array.isArray(a.daily) ? a.daily : [],
    projectClicks: a.projectClicks || {},
    postViews: a.postViews || {},
    devices: a.devices || { desktop: 0, mobile: 0, tablet: 0 },
    referrers: a.referrers || {},
    recentEvents: Array.isArray(a.recentEvents) ? a.recentEvents : []
  };
}

async function getBootstrapPayload() {
  return {
    storage: isCloudEnabled() ? 'upstash' : 'local',
    notifyConfigured: getNotifyConfig(db.settings).configured,
    user: {
      username: db.auth.username,
      isDefault: Boolean(db.auth.isDefault),
      updatedAt: db.auth.updatedAt
    },
    settings: db.settings,
    sections: db.sections,
    projects: db.projects,
    services: db.services,
    posts: db.posts,
    skills: db.skills,
    experience: db.experience,
    milestones: db.milestones || [],
    testimonials: db.testimonials,
    guestbook: [...(db.guestbook || [])].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    ),
    bookings: [...db.bookings].sort((a, b) =>
      String(`${a.date} ${a.time}`).localeCompare(String(`${b.date} ${b.time}`))
    ),
    messages: [...db.messages].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    ),
    subscribers: [...(db.subscribers || [])].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    ),
    media: await listMediaItems(),
    analytics: publicAnalyticsView(db.analytics),
    stats: db.stats
  };
}

function notifyIndexNowIfPublished(req, collectionKey, item) {
  if (!item || item.status !== 'published') return;
  if (collectionKey !== 'projects' && collectionKey !== 'posts') return;
  const key = db.settings?.seo?.indexNowKey;
  if (!isValidIndexNowKey(key)) return;
  const origin = getBaseOrigin(req);
  const itemUrl = collectionKey === 'projects'
    ? `${origin}/proje/${encodeURIComponent(projectSlug(item))}`
    : `${origin}/yazi/${encodeURIComponent(item.slug)}`;
  pingIndexNow({ origin, key, urls: [itemUrl, `${origin}/`] }).catch(() => {});
}

function handleCrudRoute({ req, res, pathname, collectionKey, baseRoute, sanitizer }) {
  const method = req.method;

  if (pathname === baseRoute && method === 'POST') {
    return readJsonBody(req, 512 * 1024).then((body) => {
      const result = sanitizer(body, null);
      if (result.error) return sendJson(res, 400, { error: result.error });
      if (collectionKey === 'projects' || collectionKey === 'experience' || collectionKey === 'posts') {
        db[collectionKey].unshift(result.data);
      } else {
        db[collectionKey].push(result.data);
      }
      saveDb(db);
      notifyIndexNowIfPublished(req, collectionKey, result.data);
      return sendJson(res, 201, result.data);
    });
  }

  const prefix = `${baseRoute}/`;
  if (!pathname.startsWith(prefix)) return null;
  const rawId = pathname.slice(prefix.length);
  if (!rawId || rawId.includes('/')) return null;

  let id;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    return sendJson(res, 400, { error: 'Geçersiz kayıt kimliği.' });
  }

  const idx = db[collectionKey].findIndex((item) => item.id === id);
  if (idx === -1) return sendJson(res, 404, { error: 'Kayıt bulunamadı.' });

  if (method === 'PUT') {
    return readJsonBody(req, 512 * 1024).then((body) => {
      const result = sanitizer(body, db[collectionKey][idx]);
      if (result.error) return sendJson(res, 400, { error: result.error });
      db[collectionKey][idx] = result.data;
      saveDb(db);
      notifyIndexNowIfPublished(req, collectionKey, result.data);
      return sendJson(res, 200, result.data);
    });
  }

  if (method === 'DELETE') {
    const [removed] = db[collectionKey].splice(idx, 1);
    saveDb(db);
    return sendJson(res, 200, { deleted: true, id: removed.id });
  }

  return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
}

function getDateAvailability(dateStr) {
  const cfg = db.settings.booking || {};
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  const day = parsed.getUTCDay();
  const isWorkingDay = (cfg.workingDays || [1, 2, 3, 4, 5]).includes(day);
  const taken = new Set(
    db.bookings
      .filter((b) => b.date === dateStr && b.status !== 'cancelled')
      .map((b) => b.time)
  );
  const slots = (cfg.slots || []).map((time) => ({
    time,
    available: isWorkingDay && !taken.has(time)
  }));
  return { date: dateStr, isWorkingDay, slots };
}

const server = http.createServer(async (req, res) => {
  try {
    const hostHeader = req.headers.host || `localhost:${PORT}`;
    const url = new URL(req.url || '/', `http://${hostHeader}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';

    // Health check (for Render / Railway / Docker)
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, {
        ok: true,
        uptime: Math.floor(process.uptime()),
        version: '2.0.0',
        storage: isCloudEnabled() ? 'upstash' : 'local'
      });
    }

    const isGetOrHead = method === 'GET' || method === 'HEAD';

    // Favicon & SEO
    if (pathname === '/favicon.ico' && isGetOrHead) {
      return serveFile(res, ASSETS_DIR, 'favicon.svg', 'public, max-age=86400', {}, method);
    }
    if (pathname === '/robots.txt' && isGetOrHead) {
      const origin = getBaseOrigin(req);
      const body = `User-agent: *\nAllow: /\nDisallow: /portal\nDisallow: /app\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`;
      return sendBufferedResponse(req, res, 200, 'text/plain; charset=utf-8', body, {
        'Cache-Control': 'public, max-age=3600'
      });
    }
    if (pathname === '/sitemap.xml' && isGetOrHead) {
      const origin = getBaseOrigin(req);
      return sendBufferedResponse(req, res, 200, 'application/xml; charset=utf-8', buildSitemapXml(db, origin), {
        'Cache-Control': 'public, max-age=3600'
      });
    }
    if (pathname === '/rss.xml' && isGetOrHead) {
      const origin = getBaseOrigin(req);
      return sendBufferedResponse(req, res, 200, 'application/rss+xml; charset=utf-8', buildRssXml(db, origin), {
        'Cache-Control': 'public, max-age=3600'
      });
    }
    if (pathname === '/llms.txt' && isGetOrHead) {
      const origin = getBaseOrigin(req);
      return sendBufferedResponse(req, res, 200, 'text/plain; charset=utf-8', buildLlmsTxt(db, origin), {
        'Cache-Control': 'public, max-age=3600'
      });
    }
    const indexNowKey = db.settings?.seo?.indexNowKey;
    if (isValidIndexNowKey(indexNowKey) && pathname === `/${indexNowKey}.txt` && isGetOrHead) {
      return sendBufferedResponse(req, res, 200, 'text/plain; charset=utf-8', indexNowKey, {
        'Cache-Control': 'public, max-age=86400'
      });
    }
    if ((pathname === '/araclar/nobet-olusturucu' || pathname === '/araclar/nobet-olusturucu/' || pathname === '/araclar' || pathname === '/araclar/') && isGetOrHead) {
      return renderNosDemoHtmlWithSeo(req, res);
    }

    // iPhone 11 PWA Companion App routes
    if ((pathname === '/app' || pathname === '/app/' || pathname === '/app.html') && isGetOrHead) {
      return serveFile(res, PUBLIC_DIR, 'app.html', 'no-cache', { 'X-Robots-Tag': 'noindex, nofollow' }, method);
    }
    if (pathname === '/manifest-app.json' && method === 'GET') {
      const manifestPath = path.join(PUBLIC_DIR, 'manifest-app.json');
      try {
        const data = fs.readFileSync(manifestPath);
        res.writeHead(200, {
          'Content-Type': 'application/manifest+json; charset=utf-8',
          'Content-Length': data.length,
          'Cache-Control': 'no-cache',
          'X-Content-Type-Options': 'nosniff'
        });
        return res.end(data);
      } catch {
        return sendText(res, 404, 'Manifest bulunamadı.');
      }
    }
    if (pathname === '/sw-app.js' && method === 'GET') {
      const swPath = path.join(PUBLIC_DIR, 'sw-app.js');
      try {
        const data = fs.readFileSync(swPath);
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Content-Length': data.length,
          'Cache-Control': 'no-cache',
          'Service-Worker-Allowed': '/',
          'X-Content-Type-Options': 'nosniff'
        });
        return res.end(data);
      } catch {
        return sendText(res, 404, 'Service worker bulunamadı.');
      }
    }

    // Page routes
    if ((pathname === '/' || pathname === '/index.html') && isGetOrHead) {
      return renderIndexHtmlWithSeo(req, res);
    }
    if ((pathname === '/portal' || pathname === '/portal/' || pathname === '/portal.html') && isGetOrHead) {
      return serveFile(res, PUBLIC_DIR, 'portal.html', 'no-cache', { 'X-Robots-Tag': 'noindex, nofollow' }, method);
    }
    if ((pathname === '/cv' || pathname === '/cv/' || pathname === '/cv.html') && isGetOrHead) {
      return renderCvHtmlWithSeo(req, res);
    }
    if ((pathname.startsWith('/yazi/') || pathname.startsWith('/blog/')) && isGetOrHead) {
      const slug = decodeURIComponent(pathname.replace(/^\/(?:yazi|blog)\//, '').split('/')[0] || '');
      return renderIndexHtmlWithSeo(req, res, { postSlug: slug || null });
    }
    if ((pathname.startsWith('/proje/') || pathname.startsWith('/project/')) && isGetOrHead) {
      const slug = decodeURIComponent(pathname.replace(/^\/(?:proje|project)\//, '').split('/')[0] || '');
      return renderIndexHtmlWithSeo(req, res, { projectSlug: slug || null });
    }

    // Uploaded files (local cache first, Upstash Redis fallback if enabled)
    if (pathname.startsWith('/uploads/') && method === 'GET') {
      const filePart = pathname.slice('/uploads/'.length);
      let decoded;
      try { decoded = decodeURIComponent(filePart); } catch { return sendText(res, 400, 'Geçersiz URL.'); }
      if (!decoded || decoded.includes('/') || decoded.includes('\\') || decoded.includes('..') || !SAFE_FILENAME_RE.test(decoded)) {
        return sendText(res, 400, 'Geçersiz dosya adı.');
      }
      const localPath = path.resolve(UPLOADS_DIR, decoded);
      if (fs.existsSync(localPath)) {
        return serveFile(res, UPLOADS_DIR, decoded, 'public, max-age=3600');
      }
      if (isCloudEnabled()) {
        try {
          const media = await cloudGetMedia(decoded);
          if (media && media.buffer) {
            fs.mkdirSync(UPLOADS_DIR, { recursive: true });
            fs.writeFileSync(localPath, media.buffer);
            res.writeHead(200, {
              'Content-Type': media.contentType,
              'Content-Length': media.buffer.length,
              'Cache-Control': 'public, max-age=3600',
              'X-Content-Type-Options': 'nosniff'
            });
            return res.end(media.buffer);
          }
        } catch (err) {
          console.error('[cloudGetMedia error]', err.message);
        }
      }
      return sendText(res, 404, 'Dosya bulunamadı.');
    }

    // Public API
    if (pathname === '/api/public/site' && method === 'GET') {
      const isPreview = url.searchParams.get('preview') === '1';
      const shouldTrack = url.searchParams.get('track') === '1' && !isPreview;
      if (shouldTrack) {
        const visitorHash = getOrCreateVisitorHash(req, res);
        const referrer = detectReferrer(req.headers.referer, req.headers.host);
        recordAnalyticsEvent(db, {
          type: 'view',
          label: 'Ana sayfa ziyareti',
          device: detectDevice(req.headers['user-agent']),
          visitorHash,
          referrer
        });
        saveDb(db);
      }
      return sendJson(res, 200, getPublicSitePayload());
    }

    if (pathname.startsWith('/api/public/posts/') && method === 'GET') {
      const rawKey = pathname.slice('/api/public/posts/'.length);
      const key = decodeURIComponent(rawKey);
      const post = db.posts.find((p) => p.status === 'published' && (p.slug === key || p.id === key));
      if (!post) return sendJson(res, 404, { error: 'Yazı bulunamadı.' });
      if (url.searchParams.get('preview') !== '1') {
        post.views = (Number(post.views) || 0) + 1;
        recordAnalyticsEvent(db, {
          type: 'post_read',
          id: post.id,
          label: post.title,
          device: detectDevice(req.headers['user-agent'])
        });
        saveDb(db);
      }
      return sendJson(res, 200, post);
    }

    if (pathname === '/api/public/track' && method === 'POST') {
      const body = await readJsonBody(req, 16 * 1024);
      const allowed = new Set(['project_click', 'post_read', 'cv_download']);
      const type = sanitizeString(body.type, 30);
      if (!allowed.has(type)) {
        return sendJson(res, 400, { error: 'Geçersiz olay türü.' });
      }
      recordAnalyticsEvent(db, {
        type,
        id: sanitizeString(body.id, 80),
        label: sanitizeString(body.label, 120),
        device: detectDevice(req.headers['user-agent'])
      });
      saveDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/public/bookings/availability' && method === 'GET') {
      const dateStr = url.searchParams.get('date') || '';
      if (!isValidDateKey(dateStr)) {
        return sendJson(res, 400, { error: 'Geçersiz tarih biçimi (YYYY-AA-GG).' });
      }
      return sendJson(res, 200, getDateAvailability(dateStr));
    }

    if (pathname === '/api/public/bookings' && method === 'POST') {
      if (db.settings.booking?.enabled === false) {
        return sendJson(res, 400, { error: 'Randevu alımı şu an kapalı.' });
      }
      const body = await readJsonBody(req, 32 * 1024);
      const name = sanitizeString(body.name, 100);
      const email = sanitizeString(body.email, 140);
      const meetingType = sanitizeString(body.meetingType, 80, db.settings.booking?.meetingTypes?.[0] || 'Ön Görüşme');
      const dateStr = sanitizeString(body.date, 16);
      const timeStr = sanitizeString(body.time, 10);
      const notes = sanitizeString(body.notes, 1000);

      if (!name || name.length < 2) return sendJson(res, 400, { error: 'Lütfen adınızı girin.' });
      if (!email || !EMAIL_RE.test(email)) return sendJson(res, 400, { error: 'Geçerli bir e-posta adresi girin.' });
      if (!isValidDateKey(dateStr)) return sendJson(res, 400, { error: 'Lütfen geçerli bir gün seçin.' });
      if (!isValidTimeSlot(timeStr)) return sendJson(res, 400, { error: 'Lütfen geçerli bir saat seçin.' });

      const todayStr = new Date().toISOString().slice(0, 10);
      if (dateStr < todayStr) return sendJson(res, 400, { error: 'Geçmiş bir tarih seçilemez.' });

      const avail = getDateAvailability(dateStr);
      if (!avail.isWorkingDay) return sendJson(res, 400, { error: 'Seçilen gün görüşme için uygun değil.' });
      const slotInfo = avail.slots.find((s) => s.time === timeStr);
      if (!slotInfo) return sendJson(res, 400, { error: 'Seçilen saat tanımlı değil.' });
      if (!slotInfo.available) return sendJson(res, 409, { error: 'Bu saat dilimi dolu. Lütfen başka bir saat seçin.' });

      const booking = {
        id: generateId('bkg'),
        name,
        email,
        meetingType,
        date: dateStr,
        time: timeStr,
        notes,
        status: 'pending',
        adminNote: '',
        createdAt: new Date().toISOString()
      };
      db.bookings.unshift(booking);
      recordAnalyticsEvent(db, {
        type: 'booking',
        id: booking.id,
        label: `${name} (${dateStr} ${timeStr})`,
        device: detectDevice(req.headers['user-agent'])
      });
      saveDb(db);
      if (getNotifyConfig(db.settings).onBooking) {
        sendNotification(db.settings, {
          eventType: 'booking',
          title: `Yeni Randevu Talebi — ${name}`,
          body: `Tarih: ${dateStr} · ${timeStr}\nTür: ${meetingType}\nE-posta: ${email}${notes ? `\nNot: ${notes}` : ''}`
        }).catch(() => {});
      }
      return sendJson(res, 201, { ok: true, id: booking.id, date: booking.date, time: booking.time });
    }

    if (pathname === '/api/public/newsletter' && method === 'POST') {
      if (db.settings.newsletter?.enabled === false) {
        return sendJson(res, 400, { error: 'E-bülten aboneliği şu an kapalı.' });
      }
      const body = await readJsonBody(req, 16 * 1024);
      const email = sanitizeString(body.email, 140).toLowerCase();
      const name = sanitizeString(body.name, 80);
      if (!email || !EMAIL_RE.test(email)) {
        return sendJson(res, 400, { error: 'Lütfen geçerli bir e-posta adresi girin.' });
      }
      if (!Array.isArray(db.subscribers)) db.subscribers = [];
      const exists = db.subscribers.some((s) => String(s.email || '').toLowerCase() === email);
      if (exists) {
        return sendJson(res, 200, {
          ok: true,
          alreadySubscribed: true,
          message: 'Bu e-posta adresi zaten bülten listesinde kayıtlı.'
        });
      }
      const source = detectReferrer(req.headers.referer, req.headers.host);
      const sub = {
        id: generateId('sub'),
        email,
        name,
        source,
        createdAt: new Date().toISOString()
      };
      db.subscribers.unshift(sub);
      recordAnalyticsEvent(db, {
        type: 'newsletter',
        id: sub.id,
        label: email,
        device: detectDevice(req.headers['user-agent'])
      });
      saveDb(db);
      if (getNotifyConfig(db.settings).onContact) {
        sendNotification(db.settings, {
          eventType: 'newsletter',
          title: `Yeni Bülten Abonesi — ${email}`,
          body: `${name ? `Ad: ${name}\n` : ''}Kaynak: ${source}`
        }).catch(() => {});
      }
      return sendJson(res, 201, { ok: true, id: sub.id });
    }

    if (pathname === '/api/public/guestbook' && method === 'POST') {
      const body = await readJsonBody(req, 16 * 1024);
      // Silent honeypot protection against bots
      if (body.website && String(body.website).trim()) {
        return sendJson(res, 201, { ok: true, pending: true });
      }
      const name = sanitizeString(body.name, 60);
      const role = sanitizeString(body.role, 60);
      const message = sanitizeString(body.message, 400);
      if (!name || name.length < 2) return sendJson(res, 400, { error: 'Lütfen adınızı girin.' });
      if (!message || message.length < 5) return sendJson(res, 400, { error: 'Notunuz en az 5 karakter olmalıdır.' });
      if (!Array.isArray(db.guestbook)) db.guestbook = [];
      const entry = {
        id: generateId('gst'),
        name,
        role,
        message,
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      db.guestbook.unshift(entry);
      recordAnalyticsEvent(db, {
        type: 'guestbook',
        id: entry.id,
        label: name,
        device: detectDevice(req.headers['user-agent'])
      });
      saveDb(db);
      if (getNotifyConfig(db.settings).onContact) {
        sendNotification(db.settings, {
          eventType: 'guestbook',
          title: `Yeni Ziyaretçi Defteri Notu — ${name}`,
          body: `${role ? `Unvan: ${role}\n` : ''}${message}\n\nOnaylamak için Portal → Stüdyo & Etkileşim`
        }).catch(() => {});
      }
      return sendJson(res, 201, { ok: true, id: entry.id, pending: true });
    }

    if (pathname === '/api/public/contact' && method === 'POST') {
      const body = await readJsonBody(req, 64 * 1024);
      const name = sanitizeString(body.name, 100);
      const email = sanitizeString(body.email, 140);
      const projectType = sanitizeString(body.projectType, 80, 'Genel İletişim');
      const budget = sanitizeString(body.budget, 80, 'Belirtilmedi');
      const message = sanitizeString(body.message, 4000);

      if (!name || name.length < 2) return sendJson(res, 400, { error: 'Lütfen adınızı girin.' });
      if (!email || !EMAIL_RE.test(email)) return sendJson(res, 400, { error: 'Lütfen geçerli bir e-posta adresi girin.' });
      if (!message || message.length < 10) return sendJson(res, 400, { error: 'Mesajınız en az 10 karakter olmalıdır.' });

      const entry = {
        id: generateId('msg'),
        name,
        email,
        projectType,
        budget,
        message,
        status: 'new',
        note: '',
        createdAt: new Date().toISOString()
      };
      db.messages.unshift(entry);
      recordAnalyticsEvent(db, {
        type: 'contact',
        id: entry.id,
        label: `${name} (${projectType})`,
        device: detectDevice(req.headers['user-agent'])
      });
      saveDb(db);
      if (getNotifyConfig(db.settings).onContact) {
        sendNotification(db.settings, {
          eventType: 'contact',
          title: `Yeni İletişim Mesajı — ${name}`,
          body: `Proje: ${projectType}\nBütçe: ${budget}\nE-posta: ${email}\n\n${message.slice(0, 600)}`
        }).catch(() => {});
      }
      return sendJson(res, 201, { ok: true, id: entry.id });
    }

    // Auth API
    if (pathname === '/api/auth/me' && method === 'GET') {
      const session = getSession(req);
      if (!session) {
        return sendJson(res, 200, {
          authenticated: false,
          isDefaultCredentials: Boolean(db.auth.isDefault)
        });
      }
      return sendJson(res, 200, {
        authenticated: true,
        user: {
          username: db.auth.username,
          isDefault: Boolean(db.auth.isDefault),
          updatedAt: db.auth.updatedAt
        }
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req, 16 * 1024);
      const username = sanitizeString(body.username, 64);
      const password = typeof body.password === 'string' ? body.password : '';
      if (username !== db.auth.username || !verifyPassword(password, db.auth.passwordHash)) {
        return sendJson(res, 401, { error: 'Kullanıcı adı veya şifre hatalı.' });
      }
      const token = crypto.randomBytes(32).toString('hex');
      sessions.set(token, {
        username: db.auth.username,
        expiresAt: Date.now() + SESSION_TTL_MS
      });
      setSessionCookie(req, res, token);
      return sendJson(res, 200, {
        ok: true,
        user: {
          username: db.auth.username,
          isDefault: Boolean(db.auth.isDefault),
          updatedAt: db.auth.updatedAt
        }
      });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const session = getSession(req);
      if (session) sessions.delete(session.token);
      clearSessionCookie(req, res);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/auth/credentials' && method === 'PUT') {
      const session = requireAuth(req, res);
      if (!session) return;
      const body = await readJsonBody(req, 16 * 1024);
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newUsername = sanitizeString(body.newUsername, 64, db.auth.username);
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (!verifyPassword(currentPassword, db.auth.passwordHash)) {
        return sendJson(res, 400, { error: 'Mevcut şifre doğrulanamadı.' });
      }
      if (!newUsername || newUsername.length < 3) {
        return sendJson(res, 400, { error: 'Kullanıcı adı en az 3 karakter olmalıdır.' });
      }
      if (newPassword && newPassword.length < 6) {
        return sendJson(res, 400, { error: 'Yeni şifre en az 6 karakter olmalıdır.' });
      }

      db.auth = {
        username: newUsername,
        passwordHash: newPassword ? hashPassword(newPassword) : db.auth.passwordHash,
        isDefault: false,
        updatedAt: new Date().toISOString()
      };
      saveDb(db);
      sessions.set(session.token, {
        username: db.auth.username,
        expiresAt: Date.now() + SESSION_TTL_MS
      });
      return sendJson(res, 200, {
        ok: true,
        user: {
          username: db.auth.username,
          isDefault: false,
          updatedAt: db.auth.updatedAt
        }
      });
    }

    // Protected Admin API
    if (pathname.startsWith('/api/admin/')) {
      const session = requireAuth(req, res);
      if (!session) return;

      if (pathname === '/api/admin/bootstrap' && method === 'GET') {
        return sendJson(res, 200, await getBootstrapPayload());
      }

      if (pathname === '/api/admin/settings' && method === 'PUT') {
        const body = await readJsonBody(req, 512 * 1024);
        db.settings = sanitizeSettings(body, db.settings);
        const aboutSec = db.sections.find((sec) => sec.builtin && sec.type === 'about');
        if (aboutSec && body.about?.heading) aboutSec.title = db.settings.about.heading;
        if (aboutSec && body.en?.about?.heading) aboutSec.titleEn = db.settings.en.about.heading;
        saveDb(db);
        return sendJson(res, 200, db.settings);
      }

      if (pathname === '/api/admin/seo/indexnow' && method === 'POST') {
        const origin = getBaseOrigin(req);
        const key = db.settings?.seo?.indexNowKey;
        const urls = buildAllSiteUrls(db, origin);
        const result = await pingIndexNow({ origin, key, urls });
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/admin/reorder' && method === 'PUT') {
        const body = await readJsonBody(req, 128 * 1024);
        const collection = sanitizeString(body.collection, 40);
        if (!REORDERABLE_COLLECTIONS.has(collection)) {
          return sendJson(res, 400, { error: 'Geçersiz koleksiyon.' });
        }
        if (!Array.isArray(body.ids)) {
          return sendJson(res, 400, { error: 'Sıralama listesi (ids) zorunludur.' });
        }
        db[collection] = reorderCollection(db[collection], body.ids);
        saveDb(db);
        return sendJson(res, 200, { collection, items: db[collection] });
      }

      // Notification test endpoint
      if (pathname === '/api/admin/notifications/test' && method === 'POST') {
        const body = await readJsonBody(req, 32 * 1024);
        const mergedSettings = {
          ...db.settings,
          notifications: {
            ...(db.settings.notifications || {}),
            ...(body.telegramBotToken !== undefined ? { telegramBotToken: sanitizeString(body.telegramBotToken, 160) } : {}),
            ...(body.telegramChatId !== undefined ? { telegramChatId: sanitizeString(body.telegramChatId, 80) } : {}),
            ...(body.webhookUrl !== undefined ? { webhookUrl: sanitizeString(body.webhookUrl, 500) } : {})
          }
        };
        const result = await sendNotification(mergedSettings, {
          eventType: 'test',
          title: 'Test Bildirimi — Emre Aras Portal',
          body: 'iPhone / Telegram anlık bildirim bağlantınız aktif ve çalışıyor.',
          force: true
        });
        return sendJson(res, 200, result);
      }

      // Analytics endpoints
      if (pathname === '/api/admin/analytics' && method === 'GET') {
        return sendJson(res, 200, { analytics: publicAnalyticsView(db.analytics), stats: db.stats });
      }
      if (pathname === '/api/admin/analytics/reset' && method === 'POST') {
        db.analytics = createEmptyAnalytics();
        db.stats = { views: 0, uniqueVisitors: 0 };
        for (const p of db.posts) p.views = 0;
        saveDb(db);
        return sendJson(res, 200, { analytics: publicAnalyticsView(db.analytics), stats: db.stats });
      }

      // Sections management
      if (pathname === '/api/admin/sections' && method === 'POST') {
        const body = await readJsonBody(req, 256 * 1024);
        const result = sanitizeSection({ ...body, builtin: false }, null);
        if (result.error) return sendJson(res, 400, { error: result.error });
        db.sections.push(result.data);
        saveDb(db);
        return sendJson(res, 201, result.data);
      }

      if (pathname.startsWith('/api/admin/sections/')) {
        const rawId = pathname.slice('/api/admin/sections/'.length);
        if (!rawId || rawId.includes('/')) return sendJson(res, 400, { error: 'Geçersiz bölüm kimliği.' });
        let id;
        try { id = decodeURIComponent(rawId); } catch { return sendJson(res, 400, { error: 'Geçersiz bölüm kimliği.' }); }
        const idx = db.sections.findIndex((s) => s.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Bölüm bulunamadı.' });

        if (method === 'PUT') {
          const body = await readJsonBody(req, 256 * 1024);
          const result = sanitizeSection(body, db.sections[idx]);
          if (result.error) return sendJson(res, 400, { error: result.error });
          db.sections[idx] = result.data;
          if (result.data.builtin && result.data.type === 'about' && result.data.title) {
            db.settings.about.heading = result.data.title;
          }
          saveDb(db);
          return sendJson(res, 200, result.data);
        }
        if (method === 'DELETE') {
          if (db.sections[idx].builtin) {
            return sendJson(res, 400, { error: 'Yerleşik bölümler silinemez; bunun yerine gizleyebilirsiniz.' });
          }
          const [removed] = db.sections.splice(idx, 1);
          saveDb(db);
          return sendJson(res, 200, { deleted: true, id: removed.id });
        }
        return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
      }

      // CRUD collections
      const crudConfigs = [
        { collectionKey: 'projects', baseRoute: '/api/admin/projects', sanitizer: sanitizeProject },
        { collectionKey: 'services', baseRoute: '/api/admin/services', sanitizer: sanitizeService },
        { collectionKey: 'posts', baseRoute: '/api/admin/posts', sanitizer: sanitizePost },
        { collectionKey: 'skills', baseRoute: '/api/admin/skills', sanitizer: sanitizeSkill },
        { collectionKey: 'experience', baseRoute: '/api/admin/experience', sanitizer: sanitizeExperience },
        { collectionKey: 'milestones', baseRoute: '/api/admin/milestones', sanitizer: sanitizeMilestone },
        { collectionKey: 'testimonials', baseRoute: '/api/admin/testimonials', sanitizer: sanitizeTestimonial }
      ];
      for (const cfg of crudConfigs) {
        if (pathname === cfg.baseRoute || pathname.startsWith(`${cfg.baseRoute}/`)) {
          const handled = await handleCrudRoute({ req, res, pathname, ...cfg });
          if (handled !== null) return;
        }
      }

      // Bookings management
      if (pathname.startsWith('/api/admin/bookings/')) {
        const rawId = pathname.slice('/api/admin/bookings/'.length);
        const id = decodeURIComponent(rawId);
        const idx = db.bookings.findIndex((b) => b.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Randevu bulunamadı.' });

        if (method === 'PUT') {
          const body = await readJsonBody(req, 32 * 1024);
          if (body.status !== undefined && ALLOWED_BOOKING_STATUS.has(body.status)) {
            db.bookings[idx].status = body.status;
          }
          if (body.adminNote !== undefined) {
            db.bookings[idx].adminNote = sanitizeString(body.adminNote, 1000);
          }
          saveDb(db);
          return sendJson(res, 200, db.bookings[idx]);
        }
        if (method === 'DELETE') {
          const [removed] = db.bookings.splice(idx, 1);
          saveDb(db);
          return sendJson(res, 200, { deleted: true, id: removed.id });
        }
        return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
      }

      // Guestbook moderation
      if (pathname.startsWith('/api/admin/guestbook/')) {
        const rawId = pathname.slice('/api/admin/guestbook/'.length);
        let id;
        try { id = decodeURIComponent(rawId); } catch { return sendJson(res, 400, { error: 'Geçersiz kayıt kimliği.' }); }
        if (!Array.isArray(db.guestbook)) db.guestbook = [];
        const idx = db.guestbook.findIndex((g) => g.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Ziyaretçi notu bulunamadı.' });
        if (method === 'PUT') {
          const body = await readJsonBody(req, 16 * 1024);
          if (body.status !== undefined && ALLOWED_GUESTBOOK_STATUS.has(body.status)) {
            db.guestbook[idx].status = body.status;
          }
          saveDb(db);
          return sendJson(res, 200, db.guestbook[idx]);
        }
        if (method === 'DELETE') {
          const [removed] = db.guestbook.splice(idx, 1);
          saveDb(db);
          return sendJson(res, 200, { deleted: true, id: removed.id });
        }
        return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
      }

      // Subscribers management & CSV export
      if (pathname === '/api/admin/subscribers' && method === 'GET') {
        const items = [...(db.subscribers || [])].sort((a, b) =>
          String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
        );
        return sendJson(res, 200, { items });
      }
      if (pathname === '/api/admin/subscribers/export' && method === 'GET') {
        const csvCell = (val) => {
          let s = String(val ?? '');
          if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
          return `"${s.replaceAll('"', '""')}"`;
        };
        const rows = [['E-posta', 'Ad', 'Kaynak', 'Tarih'].map(csvCell).join(',')];
        for (const sub of db.subscribers || []) {
          rows.push([sub.email, sub.name || '', sub.source || 'Doğrudan', sub.createdAt || ''].map(csvCell).join(','));
        }
        const csvBuf = Buffer.from(`\uFEFF${rows.join('\r\n')}\r\n`, 'utf8');
        const dateStamp = new Date().toISOString().slice(0, 10);
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Length': csvBuf.length,
          'Content-Disposition': `attachment; filename="emre-aras-aboneler-${dateStamp}.csv"`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        });
        return res.end(csvBuf);
      }
      if (pathname.startsWith('/api/admin/subscribers/') && method === 'DELETE') {
        const rawId = pathname.slice('/api/admin/subscribers/'.length);
        let id;
        try { id = decodeURIComponent(rawId); } catch { return sendJson(res, 400, { error: 'Geçersiz abone kimliği.' }); }
        if (!Array.isArray(db.subscribers)) db.subscribers = [];
        const idx = db.subscribers.findIndex((s) => s.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Abone bulunamadı.' });
        const [removed] = db.subscribers.splice(idx, 1);
        saveDb(db);
        return sendJson(res, 200, { deleted: true, id: removed.id });
      }

      // Messages management
      if (pathname.startsWith('/api/admin/messages/')) {
        const rawId = pathname.slice('/api/admin/messages/'.length);
        const id = decodeURIComponent(rawId);
        const idx = db.messages.findIndex((m) => m.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Mesaj bulunamadı.' });

        if (method === 'PUT') {
          const body = await readJsonBody(req, 32 * 1024);
          if (body.status !== undefined && ALLOWED_MESSAGE_STATUS.has(body.status)) {
            db.messages[idx].status = body.status;
          }
          if (body.note !== undefined) {
            db.messages[idx].note = sanitizeString(body.note, 1000);
          }
          saveDb(db);
          return sendJson(res, 200, db.messages[idx]);
        }
        if (method === 'DELETE') {
          const [removed] = db.messages.splice(idx, 1);
          saveDb(db);
          return sendJson(res, 200, { deleted: true, id: removed.id });
        }
        return sendJson(res, 405, { error: 'Desteklenmeyen HTTP metodu.' });
      }

      // Media library
      if (pathname === '/api/admin/media' && method === 'GET') {
        return sendJson(res, 200, { items: await listMediaItems() });
      }
      if (pathname.startsWith('/api/admin/media/') && method === 'DELETE') {
        const rawName = pathname.slice('/api/admin/media/'.length);
        let filename;
        try { filename = decodeURIComponent(rawName); } catch { return sendJson(res, 400, { error: 'Geçersiz dosya adı.' }); }
        if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..') || !SAFE_FILENAME_RE.test(filename)) {
          return sendJson(res, 400, { error: 'Geçersiz dosya adı.' });
        }
        const resolvedUploads = path.resolve(UPLOADS_DIR);
        const target = path.resolve(resolvedUploads, filename);
        if (!target.startsWith(resolvedUploads + path.sep)) return sendJson(res, 403, { error: 'Erişim reddedildi.' });
        let existed = false;
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
          existed = true;
        }
        if (isCloudEnabled()) {
          await cloudDeleteMedia(filename);
          existed = true;
        }
        if (!existed) return sendJson(res, 404, { error: 'Dosya bulunamadı.' });
        return sendJson(res, 200, { deleted: true, name: filename });
      }

      // Image upload
      if (pathname === '/api/admin/upload' && method === 'POST') {
        const body = await readJsonBody(req, 8 * 1024 * 1024);
        const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
        const match = dataUrl.match(/^data:([a-zA-Z0-9+/.-]+);base64,([A-Za-z0-9+/=\s]+)$/);
        if (!match) return sendJson(res, 400, { error: 'Geçersiz görsel verisi.' });
        const mime = match[1].toLowerCase();
        const ext = ALLOWED_IMAGE_MIME.get(mime);
        if (!ext) return sendJson(res, 400, { error: 'Yalnızca PNG, JPG, WebP veya GIF görselleri yüklenebilir.' });
        const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
        if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
          return sendJson(res, 400, { error: 'Görsel boyutu en fazla 5 MB olabilir.' });
        }
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        const fileName = `img-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);
        const contentType = MIME_TYPES[ext] || mime;
        if (isCloudEnabled()) {
          await cloudSaveMedia(fileName, contentType, buffer);
        }
        return sendJson(res, 201, {
          url: `/uploads/${fileName}`,
          name: fileName,
          size: buffer.length,
          createdAt: new Date().toISOString(),
          builtin: false
        });
      }

      // CV PDF upload (checks data URL prefix AND %PDF- magic header)
      if (pathname === '/api/admin/upload-cv' && method === 'POST') {
        const body = await readJsonBody(req, 14 * 1024 * 1024);
        const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
        const match = dataUrl.match(/^data:application\/pdf;base64,([A-Za-z0-9+/=\s]+)$/);
        if (!match) return sendJson(res, 400, { error: 'Yalnızca PDF dosyaları yüklenebilir.' });
        const buffer = Buffer.from(match[1].replace(/\s+/g, ''), 'base64');
        if (!buffer.length || buffer.length > 10 * 1024 * 1024) {
          return sendJson(res, 400, { error: 'PDF boyutu en fazla 10 MB olabilir.' });
        }
        const header = buffer.subarray(0, 5).toString('ascii');
        if (header !== '%PDF-') {
          return sendJson(res, 400, { error: 'Geçersiz PDF dosyası.' });
        }
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        const fileName = `cv-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.pdf`;
        fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buffer);
        if (isCloudEnabled()) {
          await cloudSaveMedia(fileName, 'application/pdf', buffer);
        }
        return sendJson(res, 201, {
          url: `/uploads/${fileName}`,
          name: fileName,
          size: buffer.length,
          createdAt: new Date().toISOString(),
          builtin: false
        });
      }

      // Export / Import / Reset
      if (pathname === '/api/admin/export' && method === 'GET') {
        const payload = exportPublicContent(db);
        const dateStamp = new Date().toISOString().slice(0, 10);
        return sendJson(res, 200, payload, {
          'Content-Disposition': `attachment; filename="emre-aras-yedek-${dateStamp}.json"`
        });
      }
      if (pathname === '/api/admin/import' && method === 'POST') {
        const body = await readJsonBody(req, 8 * 1024 * 1024);
        const result = validateImportPayload(body, db);
        if (result.error) return sendJson(res, 400, { error: result.error });
        db = result.data;
        saveDb(db);
        return sendJson(res, 200, await getBootstrapPayload());
      }
      if (pathname === '/api/admin/reset' && method === 'POST') {
        db = createSeedData(db.auth);
        saveDb(db);
        return sendJson(res, 200, await getBootstrapPayload());
      }

      return sendJson(res, 404, { error: 'Admin endpoint bulunamadı.' });
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint bulunamadı.' });
    }

    if (isGetOrHead) {
      let cc = 'no-cache';
      if (pathname.startsWith('/assets/')) cc = 'public, max-age=604800';
      else if (pathname.startsWith('/css/') || pathname.startsWith('/js/')) cc = 'public, max-age=300, must-revalidate';
      return serveFile(res, PUBLIC_DIR, pathname, cc, {}, method);
    }

    return sendText(res, 405, 'Desteklenmeyen istek.');
  } catch (err) {
    const status = err && Number.isInteger(err.status) ? err.status : 500;
    const message = status >= 500 ? 'Sunucu hatası oluştu.' : err.message;
    if (status >= 500) console.error('[server error]', err);
    if (!res.headersSent) sendJson(res, status, { error: message });
    else res.end();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Emre Aras Portföy & Yönetim Portalı v2.0 hazır:`);
  console.log(`  Site:   http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
  console.log(`  Portal: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/portal`);
  console.log(`  CV:     http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/cv`);
});

async function shutdown() {
  try { await flushCloudWrites(); } catch { /* ignore */ }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
