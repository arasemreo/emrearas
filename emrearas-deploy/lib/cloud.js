const CHUNK_SIZE = 360000;

let writeQueue = Promise.resolve();

function getConfig() {
  const url = String(process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  const prefix = String(process.env.UPSTASH_KEY_PREFIX || 'emrearas').trim() || 'emrearas';
  return { url, token, prefix };
}

export function isCloudEnabled() {
  const { url, token } = getConfig();
  return Boolean(url && token);
}

async function redisCommand(commandArray) {
  const { url, token } = getConfig();
  if (!url || !token) {
    throw new Error('Upstash Redis yapılandırılmamış.');
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commandArray)
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Upstash REST hatası (${res.status}): ${text.slice(0, 200)}`);
  }
  const data = JSON.parse(text);
  if (data && data.error) {
    throw new Error(`Upstash komutu başarısız: ${data.error}`);
  }
  return data.result;
}

export async function cloudGetDb() {
  const { prefix } = getConfig();
  const raw = await redisCommand(['GET', `${prefix}:db`]);
  if (!raw || typeof raw !== 'string') return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function cloudSaveDb(db) {
  const { prefix } = getConfig();
  const serialized = JSON.stringify(db);
  writeQueue = writeQueue
    .then(() => redisCommand(['SET', `${prefix}:db`, serialized]))
    .catch((err) => {
      console.error('[cloud saveDb error]', err.message);
    });
  return writeQueue;
}

export async function flushCloudWrites() {
  await writeQueue;
}

async function getMediaIndex() {
  const { prefix } = getConfig();
  const raw = await redisCommand(['GET', `${prefix}:media_index`]);
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function setMediaIndex(index) {
  const { prefix } = getConfig();
  await redisCommand(['SET', `${prefix}:media_index`, JSON.stringify(index)]);
}

export async function cloudSaveMedia(name, contentType, buffer) {
  const { prefix } = getConfig();
  const b64 = buffer.toString('base64');
  const chunks = Math.max(1, Math.ceil(b64.length / CHUNK_SIZE));
  for (let i = 0; i < chunks; i++) {
    const slice = b64.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    await redisCommand(['SET', `${prefix}:media:${name}:c${i}`, slice]);
  }
  const createdAt = new Date().toISOString();
  const meta = { name, contentType, size: buffer.length, chunks, createdAt };
  await redisCommand(['SET', `${prefix}:media:${name}:meta`, JSON.stringify(meta)]);

  const index = await getMediaIndex();
  const next = index.filter((item) => item.name !== name);
  next.unshift({ name, url: `/uploads/${name}`, size: buffer.length, createdAt, builtin: false });
  await setMediaIndex(next);
  return meta;
}

export async function cloudGetMedia(name) {
  const { prefix } = getConfig();
  const rawMeta = await redisCommand(['GET', `${prefix}:media:${name}:meta`]);
  if (!rawMeta || typeof rawMeta !== 'string') return null;
  let meta;
  try {
    meta = JSON.parse(rawMeta);
  } catch {
    return null;
  }
  const chunkCount = Math.max(1, Number(meta.chunks) || 1);
  let b64 = '';
  for (let i = 0; i < chunkCount; i++) {
    const part = await redisCommand(['GET', `${prefix}:media:${name}:c${i}`]);
    if (typeof part !== 'string') return null;
    b64 += part;
  }
  return {
    buffer: Buffer.from(b64, 'base64'),
    contentType: meta.contentType || 'application/octet-stream',
    size: meta.size || 0,
    createdAt: meta.createdAt || new Date().toISOString()
  };
}

export async function cloudListMedia() {
  const index = await getMediaIndex();
  return index.map((item) => ({
    name: item.name,
    url: `/uploads/${item.name}`,
    size: Number(item.size) || 0,
    createdAt: item.createdAt || new Date().toISOString(),
    builtin: false
  }));
}

export async function cloudDeleteMedia(name) {
  const { prefix } = getConfig();
  const rawMeta = await redisCommand(['GET', `${prefix}:media:${name}:meta`]);
  if (rawMeta && typeof rawMeta === 'string') {
    try {
      const meta = JSON.parse(rawMeta);
      const chunkCount = Math.max(1, Number(meta.chunks) || 1);
      for (let i = 0; i < chunkCount; i++) {
        await redisCommand(['DEL', `${prefix}:media:${name}:c${i}`]);
      }
    } catch {
      // ignore corrupt meta
    }
  }
  await redisCommand(['DEL', `${prefix}:media:${name}:meta`]);
  const index = await getMediaIndex();
  const next = index.filter((item) => item.name !== name);
  await setMediaIndex(next);
}
