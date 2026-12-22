import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppState } from '../types';
import { fetchState } from '../lib/api';

interface AppContextValue {
  state: AppState | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  applyState: (next: AppState) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STATE_CHANNEL = 'masjid-state-sync';
const STATE_SIGNAL_KEY = 'masjid_state_updated';
const REFRESH_INTERVAL_MS = 10000;

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const next = await fetchState();
      setState((prev) => (prev && prev.updatedAt === next.updatedAt ? prev : next));
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data masjid.');
    } finally {
      setLoading(false);
    }
  }, []);

  const applyState = useCallback((next: AppState) => {
    setState(next);
    // Beri tahu tab lain di browser yang sama agar saldo dan laporan langsung ikut berubah.
    try {
      if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel(STATE_CHANNEL);
        channel.postMessage({ updatedAt: next.updatedAt });
        channel.close();
      }
    } catch {
      /* abaikan bila browser tidak mendukung */
    }
    try {
      window.localStorage.setItem(STATE_SIGNAL_KEY, `${next.updatedAt}:${Date.now()}`);
    } catch {
      /* abaikan bila penyimpanan tidak tersedia */
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(STATE_CHANNEL);
        channel.onmessage = () => {
          void refresh();
        };
      }
    } catch {
      channel = null;
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STATE_SIGNAL_KEY) void refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  useEffect(() => {
    if (!state) return;
    document.documentElement.dataset.theme = state.settings.theme || 'navy';
    const baseTitle = state.settings.mosqueName || 'Portal Masjid';
    if (!window.location.pathname.endsWith('/tv')) {
      document.title = `${baseTitle} — Portal Jamaah`;
    }
  }, [state]);

  return (
    <AppContext.Provider value={{ state, loading, error, refresh, applyState }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus dipakai di dalam AppProvider');
  return ctx;
}
