import { seedState } from './seed-state.js';

const DEFAULT_PIN = '123456';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 750 * 1024;

const ALLOWED_ORIGINS = new Set(['https://syabaabtumpas-byte.github.io']);

const loginAttempts = new Map();
let initPromise = null;

const encoder = new TextEncoder();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPin(pin, saltHex) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(saltHex), iterations: 100000, hash: 'SHA-256' },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

async function hmacHex(secretHex, text) {
  const key = await crypto.subtle.importKey('raw', hexToBytes(secretHex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(text));
  return bytesToBase64Url(new Uint8Array(sig));
}

async function initDb(env) {
  const db = env.DB;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, updated_at TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS app_auth (id INTEGER PRIMARY KEY CHECK (id = 1), pin_salt TEXT NOT NULL, pin_hash TEXT NOT NULL, secret TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS app_uploads (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL)'),
  ]);
  const auth = await db.prepare('SELECT pin_salt FROM app_auth WHERE id = 1').first();
  if (!auth) {
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const secret = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const hash = await hashPin(DEFAULT_PIN, salt);
    await db.prepare('INSERT OR IGNORE INTO app_auth (id, pin_salt, pin_hash, secret) VALUES (1, ?, ?, ?)').bind(salt, hash, secret).run();
  }
  const stateRow = await db.prepare('SELECT id FROM app_state WHERE id = 1').first();
  if (!stateRow) {
    const now = new Date().toISOString();
    const initial = JSON.stringify({ ...seedState, updatedAt: now });
    await db.prepare('INSERT OR IGNORE INTO app_state (id, data, updated_at) VALUES (1, ?, ?)').bind(initial, now).run();
  }
}

function ensureReady(env) {
  if (!initPromise) {
    initPromise = initDb(env).catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

async function getAuth(env) {
  return env.DB.prepare('SELECT pin_salt, pin_hash, secret FROM app_auth WHERE id = 1').first();
}

async function readState(env) {
  const row = await env.DB.prepare('SELECT data FROM app_state WHERE id = 1').first();
  return row ? JSON.parse(row.data) : null;
}

async function writeState(env, state) {
  await env.DB.prepare(
    'INSERT INTO app_state (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
  ).bind(JSON.stringify(state), state.updatedAt).run();
}

async function signToken(secret) {
  const payload = bytesToBase64Url(encoder.encode(JSON.stringify({ role: 'pengurus', exp: Date.now() + TOKEN_TTL_MS })));
  const sig = await hmacHex(secret, payload);
  return `${payload}.${sig}`;
}

async function verifyToken(request, env) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const auth = await getAuth(env);
  if (!auth) return false;
  const expected = await hmacHex(auth.secret, payload);
  if (!safeEqual(sig || '', expected)) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload)));
    return data.role === 'pengurus' && Number(data.exp) > Date.now();
  } catch {
    return false;
  }
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

async function readJson(request) {
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > MAX_BODY_BYTES) return { tooLarge: true };
  try {
    return { body: await request.json() };
  } catch {
    return { body: null };
  }
}

async function handleApi(request, env) {
  await ensureReady(env);
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  if (path === '/api/health' && method === 'GET') {
    return json({ ok: true, waktu: new Date().toISOString() });
  }

  if (path === '/api/state' && method === 'GET') {
    const state = await readState(env);
    return json({ state });
  }

  const uploadMatch = path.match(/^\/api\/uploads\/([a-f0-9]{16})$/);
  if (uploadMatch && method === 'GET') {
    const row = await env.DB.prepare('SELECT mime, data FROM app_uploads WHERE id = ?').bind(uploadMatch[1]).first();
    if (!row) return json({ error: 'Gambar tidak ditemukan.' }, 404);
    let bytes;
    try {
      bytes = Uint8Array.from(atob(row.data), (ch) => ch.charCodeAt(0));
    } catch {
      return json({ error: 'Gambar tidak valid.' }, 500);
    }
    return new Response(bytes, {
      headers: {
        'Content-Type': row.mime,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (path === '/api/admin/login' && method === 'POST') {
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const entry = loginAttempts.get(ip);
    if (entry && entry.count >= 6 && Date.now() < entry.resetAt) {
      return json({ error: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.' }, 429);
    }
    const { body, tooLarge } = await readJson(request);
    if (tooLarge) return json({ error: 'Ukuran data terlalu besar.' }, 413);
    const pin = String(body?.pin || '').trim();
    const auth = await getAuth(env);
    const candidate = await hashPin(pin, auth.pin_salt);
    if (!safeEqual(candidate, auth.pin_hash)) {
      const next = entry && Date.now() < entry.resetAt
        ? { ...entry, count: entry.count + 1 }
        : { count: 1, resetAt: Date.now() + 60000 };
      loginAttempts.set(ip, next);
      return json({ error: 'PIN pengurus tidak sesuai.' }, 401);
    }
    loginAttempts.delete(ip);
    return json({ token: await signToken(auth.secret) });
  }

  const authed = await verifyToken(request, env);
  if (!authed) return json({ error: 'Sesi berakhir. Silakan masuk kembali.' }, 401);

  if (path === '/api/uploads' && method === 'POST') {
    const { body, tooLarge } = await readJson(request);
    if (tooLarge) return json({ error: 'Ukuran data terlalu besar. Gunakan gambar yang lebih kecil.' }, 413);
    const raw = String(body?.dataUrl || '');
    const match = raw.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) return json({ error: 'Format gambar harus PNG, JPG, atau WEBP.' }, 400);
    const mime = match[1];
    const base64 = match[2];
    let bytes;
    try {
      bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
    } catch {
      return json({ error: 'Berkas gambar tidak valid.' }, 400);
    }
    if (bytes.length === 0) return json({ error: 'Berkas gambar kosong.' }, 400);
    if (bytes.length > MAX_UPLOAD_BYTES) {
      return json({ error: 'Ukuran gambar terlalu besar. Gunakan gambar yang lebih kecil.' }, 413);
    }
    const isPng = mime === 'image/png' && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpg = mime === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8;
    const isWebp = mime === 'image/webp'
      && String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF'
      && String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP';
    if (!isPng && !isJpg && !isWebp) return json({ error: 'Isi berkas bukan gambar yang valid.' }, 400);
    const id = bytesToHex(crypto.getRandomValues(new Uint8Array(8)));
    await env.DB.prepare('INSERT INTO app_uploads (id, mime, data, created_at) VALUES (?, ?, ?, ?)').bind(id, mime, base64, new Date().toISOString()).run();
    return json({ url: `/api/uploads/${id}` });
  }

  if (path === '/api/admin/pin' && method === 'POST') {
    const { body, tooLarge } = await readJson(request);
    if (tooLarge) return json({ error: 'Ukuran data terlalu besar.' }, 413);
    const currentPin = String(body?.currentPin || '');
    const newPin = String(body?.newPin || '');
    if (!/^\d{4,10}$/.test(newPin)) return json({ error: 'PIN baru harus berupa 4–10 angka.' }, 400);
    const auth = await getAuth(env);
    const candidate = await hashPin(currentPin, auth.pin_salt);
    if (!safeEqual(candidate, auth.pin_hash)) return json({ error: 'PIN saat ini tidak sesuai.' }, 400);
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPin(newPin, salt);
    await env.DB.prepare('UPDATE app_auth SET pin_salt = ?, pin_hash = ? WHERE id = 1').bind(salt, hash).run();
    return json({ ok: true });
  }

  if (path === '/api/state' && method === 'PUT') {
    const { body, tooLarge } = await readJson(request);
    if (tooLarge) return json({ error: 'Ukuran data terlalu besar. Gunakan gambar yang lebih kecil.' }, 413);
    if (!body || typeof body !== 'object' || !body.settings || typeof body.settings !== 'object') {
      return json({ error: 'Data tidak lengkap.' }, 400);
    }
    const current = await readState(env);
    const settings = { ...current.settings, ...body.settings };
    if (!settings.mosqueName || String(settings.mosqueName).trim().length < 2) {
      return json({ error: 'Nama masjid wajib diisi.' }, 400);
    }
    if (!Array.isArray(body.finances) || !Array.isArray(body.taalim) || !Array.isArray(body.khutbah) || !Array.isArray(body.announcements)) {
      return json({ error: 'Struktur data tidak sesuai.' }, 400);
    }
    if (body.finances.length > 5000 || body.taalim.length > 500 || body.khutbah.length > 1000 || body.announcements.length > 500) {
      return json({ error: 'Jumlah data melebihi batas.' }, 400);
    }
    const clean = (arr) => arr.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
    const state = {
      settings,
      finances: clean(body.finances),
      taalim: clean(body.taalim),
      khutbah: clean(body.khutbah),
      announcements: clean(body.announcements),
      updatedAt: new Date().toISOString(),
    };
    await writeState(env, state);
    return json({ state });
  }

  return json({ error: 'Endpoint tidak ditemukan.' }, 404);
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function withCors(response, request) {
  const extra = corsHeaders(request);
  if (!extra['Access-Control-Allow-Origin']) return response;
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function withFrameHeaders(response) {
  const out = new Response(response.body, { status: response.status, statusText: response.statusText, headers: new Headers(response.headers) });
  // Google Sites menyematkan aplikasi di dalam iframe bersarang; jangan batasi frame-ancestors.
  out.headers.delete('X-Frame-Options');
  out.headers.delete('Content-Security-Policy');
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) {
        if (request.method === 'OPTIONS') {
          return new Response(null, { status: 204, headers: corsHeaders(request) });
        }
        const response = await handleApi(request, env);
        return withCors(response, request);
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return withFrameHeaders(new Response('Metode tidak diizinkan.', { status: 405 }));
      }
      let response = await env.ASSETS.fetch(request);
      if (response.status === 404 && !url.pathname.split('/').pop().includes('.')) {
        const fallbackUrl = new URL('/', url);
        response = await env.ASSETS.fetch(new Request(fallbackUrl.toString(), { method: 'GET', headers: request.headers }));
      }
      return withFrameHeaders(response);
    } catch (error) {
      console.error('Worker error:', error);
      if (url.pathname.startsWith('/api/')) {
        return withCors(json({ error: 'Terjadi kesalahan pada server.' }, 500), request);
      }
      return withFrameHeaders(new Response('Terjadi kesalahan pada server.', { status: 500 }));
    }
  },
};
