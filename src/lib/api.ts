import type { AppState } from '../types';
import { apiUrl } from './url';

const TOKEN_KEY = 'masjid_pengurus_token';

export const tokenStore = {
  get() {
    try {
      return sessionStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  },
  set(token: string) {
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* abaikan */
    }
  },
};

async function parse<T>(res: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* respons bukan JSON */
  }
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error || 'Terjadi kesalahan saat menghubungi server.';
    throw new Error(message);
  }
  return data as T;
}

export async function fetchState(): Promise<AppState> {
  const res = await fetch(apiUrl('/api/state'), { cache: 'no-store' });
  const data = await parse<{ state: AppState }>(res);
  return data.state;
}

export async function loginAdmin(pin: string): Promise<string> {
  const res = await fetch(apiUrl('/api/admin/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  const data = await parse<{ token: string }>(res);
  return data.token;
}

export async function saveState(token: string, state: AppState): Promise<AppState> {
  const res = await fetch(apiUrl('/api/state'), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(state),
  });
  const data = await parse<{ state: AppState }>(res);
  return data.state;
}

export async function uploadImage(token: string, dataUrl: string): Promise<string> {
  const res = await fetch(apiUrl('/api/uploads'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ dataUrl }),
  });
  const data = await parse<{ url: string }>(res);
  return data.url;
}

export async function changeAdminPin(token: string, currentPin: string, newPin: string): Promise<void> {
  const res = await fetch(apiUrl('/api/admin/pin'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ currentPin, newPin }),
  });
  await parse<{ ok: boolean }>(res);
}
