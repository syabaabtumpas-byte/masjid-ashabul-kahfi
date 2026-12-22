const rawBase = import.meta.env.BASE_URL || '/';
const SITE_BASE = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/** Alamat API backend. Di lokal kosong (same-origin); di GitHub Pages memakai backend online. */
export function apiUrl(path: string): string {
  if (!path.startsWith('/api/')) return path;
  return `${API_BASE}${path}`;
}

/** Alamat aset: gambar bawaan mengikuti base GitHub Pages, unggahan mengikuti alamat backend. */
export function assetUrl(url?: string): string {
  if (!url) return '';
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/api/')) return apiUrl(url);
  if (url.startsWith('/')) return `${SITE_BASE}${url.slice(1)}`;
  return url;
}

/** Base router React (tanpa garis miring di akhir). */
export const routerBase = rawBase === '/' ? '/' : rawBase.replace(/\/+$/, '');
