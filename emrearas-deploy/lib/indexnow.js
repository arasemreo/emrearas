import crypto from 'node:crypto';
import { projectSlug } from './seo.js';

const HEX_KEY_RE = /^[a-f0-9]{16,64}$/i;

export function isValidIndexNowKey(key) {
  return typeof key === 'string' && HEX_KEY_RE.test(key.trim());
}

export function generateIndexNowKey() {
  return crypto.randomBytes(16).toString('hex');
}

export function buildAllSiteUrls(db, origin) {
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const urls = new Set([
    `${cleanOrigin}/`,
    `${cleanOrigin}/cv`,
    `${cleanOrigin}/araclar/nobet-olusturucu`
  ]);
  for (const p of db?.projects || []) {
    if (p.status === 'published') {
      urls.add(`${cleanOrigin}/proje/${encodeURIComponent(projectSlug(p))}`);
    }
  }
  for (const p of db?.posts || []) {
    if (p.status === 'published' && p.slug) {
      urls.add(`${cleanOrigin}/yazi/${encodeURIComponent(p.slug)}`);
    }
  }
  return [...urls];
}

export async function pingIndexNow({ origin, key, urls }) {
  const cleanKey = String(key || '').trim();
  const list = Array.isArray(urls) ? [...new Set(urls.filter(Boolean))].slice(0, 100) : [];
  if (!isValidIndexNowKey(cleanKey) || !list.length) {
    return {
      ok: false,
      skippedLocal: false,
      status: 0,
      submittedCount: 0,
      message: 'Geçersiz IndexNow anahtarı veya boş URL listesi.'
    };
  }

  let host = '';
  try {
    host = new URL(origin).hostname.toLowerCase();
  } catch {
    return {
      ok: false,
      skippedLocal: false,
      status: 0,
      submittedCount: 0,
      message: 'Geçersiz site adresi.'
    };
  }

  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') {
    return {
      ok: true,
      skippedLocal: true,
      status: 0,
      submittedCount: 0,
      message: 'Yerel ortamda dış IndexNow çağrısı atlandı.'
    };
  }

  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const payload = {
    host,
    key: cleanKey,
    keyLocation: `${cleanOrigin}/${cleanKey}.txt`,
    urlList: list
  };

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6000)
    });
    const ok = res.ok || res.status === 202;
    return {
      ok,
      skippedLocal: false,
      status: res.status,
      submittedCount: list.length,
      message: ok
        ? `${list.length} sayfa Bing / Yandex / DuckDuckGo (IndexNow) ağına bildirildi.`
        : `IndexNow yanıt kodu: HTTP ${res.status}`
    };
  } catch (err) {
    return {
      ok: false,
      skippedLocal: false,
      status: 0,
      submittedCount: 0,
      message: err?.message || 'IndexNow bağlantı hatası.'
    };
  }
}
