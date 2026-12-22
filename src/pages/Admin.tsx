import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, ArrowRight, BookOpen, Building2, CheckCircle2, Clock3, ExternalLink, Eye, EyeOff,
  Image as ImageIcon, LayoutDashboard, LockKeyhole, LogIn, LogOut, Megaphone, Mic2, ShieldCheck, Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { changeAdminPin, loginAdmin, saveState, tokenStore } from '../lib/api';
import { cn, formatDateShort, formatRupiah, getFinanceSummary, getUpcomingKhutbah, getUpcomingTaalim, sortFinances } from '../lib/format';
import { BrandMark } from '../components/Brand';
import { GeometricPattern } from '../components/Ornaments';
import { SavingOverlay, type AdminTabId, type Commit, type Notify } from '../components/admin';
import FinanceAdmin from './admin/FinanceAdmin';
import TaalimAdmin from './admin/TaalimAdmin';
import KhutbahAdmin from './admin/KhutbahAdmin';
import AnnouncementsAdmin from './admin/AnnouncementsAdmin';
import MediaAdmin from './admin/MediaAdmin';
import { IdentitySettings, PrayerSettings, SecuritySettings } from './admin/SettingsAdmin';

const TABS: Array<{ id: AdminTabId; label: string; icon: typeof Wallet; group: string }> = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutDashboard, group: 'Utama' },
  { id: 'keuangan', label: 'Keuangan', icon: Wallet, group: 'Konten Masjid' },
  { id: 'taalim', label: "Ta'lim & Kajian", icon: BookOpen, group: 'Konten Masjid' },
  { id: 'khutbah', label: 'Khutbah Jumat', icon: Mic2, group: 'Konten Masjid' },
  { id: 'pengumuman', label: 'Pengumuman', icon: Megaphone, group: 'Konten Masjid' },
  { id: 'media', label: 'Pamflet & QRIS', icon: ImageIcon, group: 'Konten Masjid' },
  { id: 'identitas', label: 'Identitas Masjid', icon: Building2, group: 'Pengaturan' },
  { id: 'jadwal', label: 'Jadwal Sholat', icon: Clock3, group: 'Pengaturan' },
  { id: 'keamanan', label: 'Keamanan', icon: ShieldCheck, group: 'Pengaturan' },
];

function LoginScreen({ onLogin }: { onLogin: (pin: string) => Promise<void> }) {
  const { state } = useApp();
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const settings = state?.settings || { logoUrl: '', mosqueName: 'Portal Masjid' };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{4,10}$/.test(pin)) {
      setError('PIN terdiri dari 4–10 angka.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onLogin(pin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tidak dapat masuk. Coba lagi.');
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login">
      <GeometricPattern className="admin-login__pattern" />
      <div className="admin-login__glow" aria-hidden="true" />
      <div className="admin-login__wrap">
        <Link to="/" className="admin-login__back"><ArrowLeft size={16} /> Kembali ke portal jamaah</Link>
        <div className="admin-login__grid">
          <div className="admin-login__intro">
            <BrandMark settings={settings} size="xl" />
            <span className="eyebrow eyebrow--light">Panel Pengurus</span>
            <h1>{state?.settings.mosqueName || 'Portal Masjid'}</h1>
            <p>
              Kelola jadwal sholat, kajian, khutbah, pengumuman, dan laporan keuangan masjid
              dari satu tempat.
            </p>
            <ul>
              <li><CheckCircle2 size={17} /> Perubahan langsung tampil di portal dan layar TV</li>
              <li><CheckCircle2 size={17} /> Laporan keuangan tersusun otomatis</li>
              <li><CheckCircle2 size={17} /> Data tersimpan aman di server masjid</li>
            </ul>
          </div>

          <form className="admin-login__card" onSubmit={submit} noValidate>
            <span className="admin-login__lock"><LockKeyhole size={24} /></span>
            <h2>Masuk Pengurus</h2>
            <p>Masukkan PIN pengurus untuk melanjutkan.</p>
            <label className="field">
              <span className="field__label">PIN Pengurus</span>
              <div className="pin-input">
                <LockKeyhole size={18} />
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="current-password"
                  maxLength={10}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="••••••"
                  aria-label="PIN pengurus"
                  autoFocus
                />
                <button type="button" onClick={() => setShowPin((v) => !v)} aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}>
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            {error && <div className="form-error" role="alert"><AlertCircle size={16} /> {error}</div>}
            <button type="submit" className="btn btn--gold btn--lg admin-login__submit" disabled={busy}>
              <LogIn size={18} /> {busy ? 'Memeriksa PIN…' : 'Masuk ke Panel'}
            </button>
            <small className="admin-login__hint">Lupa PIN? Hubungi pengurus yang mengelola server aplikasi masjid.</small>
          </form>
        </div>
      </div>
    </div>
  );
}

function OverviewTab({
  state,
  onNavigate,
}: {
  state: import('../types').AppState;
  onNavigate: (tab: AdminTabId) => void;
}) {
  const now = new Date();
  const finance = getFinanceSummary(state, now);
  const upcomingKhutbah = getUpcomingKhutbah(state.khutbah, now).slice(0, 2);
  const upcomingTaalim = getUpcomingTaalim(state.taalim, now);
  const latestTx = sortFinances(state.finances).slice(0, 5);
  const activeTaalim = state.taalim.filter((t) => t.active !== false).length;

  const quickActions: Array<{ label: string; desc: string; tab: AdminTabId; icon: typeof Wallet }> = [
    { label: 'Catat transaksi', desc: 'Pemasukan atau pengeluaran kas', tab: 'keuangan', icon: Wallet },
    { label: 'Tambah jadwal kajian', desc: 'Kajian rutin pekanan', tab: 'taalim', icon: BookOpen },
    { label: 'Atur khutbah Jumat', desc: 'Khatib, imam, dan tema', tab: 'khutbah', icon: Mic2 },
    { label: 'Tulis pengumuman', desc: 'Kabar dan kegiatan masjid', tab: 'pengumuman', icon: Megaphone },
  ];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Assalamu’alaikum, Pengurus</h1>
          <p>Berikut ringkasan kondisi {state.settings.mosqueName} hari ini.</p>
        </div>
        <div className="admin-page-head__action">
          <Link to="/tv" target="_blank" rel="noreferrer" className="btn btn--primary">
            <ExternalLink size={16} /> Buka Layar TV
          </Link>
        </div>
      </div>

      <div className="admin-stats admin-stats--4">
        <button type="button" className="admin-stat admin-stat--primary admin-stat--clickable" onClick={() => onNavigate('keuangan')}>
          <span className="admin-stat__icon"><Wallet size={20} /></span>
          <small>Saldo Kas Masjid</small>
          <strong>{formatRupiah(finance.balance)}</strong>
          <span className="admin-stat__link">Kelola keuangan <ArrowRight size={13} /></span>
        </button>
        <button type="button" className="admin-stat admin-stat--clickable" onClick={() => onNavigate('taalim')}>
          <span className="admin-stat__icon admin-stat__icon--gold"><BookOpen size={20} /></span>
          <small>Kajian Rutin Aktif</small>
          <strong>{activeTaalim} kajian</strong>
          <span className="admin-stat__link">{upcomingTaalim[0] ? `Terdekat: ${upcomingTaalim[0].item.title}` : 'Belum ada jadwal'}</span>
        </button>
        <button type="button" className="admin-stat admin-stat--clickable" onClick={() => onNavigate('khutbah')}>
          <span className="admin-stat__icon admin-stat__icon--gold"><Mic2 size={20} /></span>
          <small>Khutbah Mendatang</small>
          <strong>{getUpcomingKhutbah(state.khutbah, now).length} jadwal</strong>
          <span className="admin-stat__link">{upcomingKhutbah[0] ? `Jumat, ${formatDateShort(upcomingKhutbah[0].date)}` : 'Belum ada jadwal'}</span>
        </button>
        <button type="button" className="admin-stat admin-stat--clickable" onClick={() => onNavigate('pengumuman')}>
          <span className="admin-stat__icon admin-stat__icon--gold"><Megaphone size={20} /></span>
          <small>Pengumuman</small>
          <strong>{state.announcements.length} kabar</strong>
          <span className="admin-stat__link">{state.announcements.filter((a) => a.important).length} ditandai penting</span>
        </button>
      </div>

      <div className="admin-quick">
        {quickActions.map((action) => (
          <button key={action.tab} type="button" className="admin-quick__btn" onClick={() => onNavigate(action.tab)}>
            <span><action.icon size={18} /></span>
            <div>
              <strong>{action.label}</strong>
              <small>{action.desc}</small>
            </div>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>

      <div className="admin-overview-grid">
        <section className="card admin-panel">
          <div className="admin-panel__head">
            <div>
              <span className="eyebrow">Jumat Mendatang</span>
              <h3>Jadwal Khutbah</h3>
            </div>
            <button type="button" className="text-btn" onClick={() => onNavigate('khutbah')}>Kelola</button>
          </div>
          {upcomingKhutbah.length > 0 ? (
            <ul className="admin-mini-list">
              {upcomingKhutbah.map((k) => (
                <li key={k.id}>
                  <span className="admin-mini-list__date">
                    <strong>{formatDateShort(k.date)}</strong>
                    <small>Jumat</small>
                  </span>
                  <div>
                    <strong>{k.theme}</strong>
                    <small>Khatib: {k.khatib}</small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">Belum ada jadwal khutbah mendatang.</p>
          )}
        </section>

        <section className="card admin-panel">
          <div className="admin-panel__head">
            <div>
              <span className="eyebrow">Buku Kas</span>
              <h3>Transaksi Terbaru</h3>
            </div>
            <button type="button" className="text-btn" onClick={() => onNavigate('keuangan')}>Kelola</button>
          </div>
          {latestTx.length > 0 ? (
            <ul className="admin-mini-list admin-mini-list--tx">
              {latestTx.map((tx) => (
                <li key={tx.id}>
                  <span className="admin-mini-list__date">
                    <strong>{formatDateShort(tx.date)}</strong>
                    <small>{tx.category}</small>
                  </span>
                  <div>
                    <strong>{tx.description}</strong>
                    <small className={tx.type === 'income' ? 'is-income' : 'is-expense'}>
                      {tx.type === 'income' ? '+' : '−'} {formatRupiah(tx.amount)}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">Belum ada transaksi tercatat.</p>
          )}
        </section>

        <section className="card admin-panel admin-panel--guide">
          <div className="admin-panel__head">
            <div>
              <span className="eyebrow">Panduan Singkat</span>
              <h3>Langkah Penting Pengurus</h3>
            </div>
          </div>
          <ol className="admin-guide">
            <li><span>1</span><div><strong>Lengkapi identitas &amp; logo</strong><small>Unggah logo masjid dan atur warna melalui menu Identitas Masjid.</small></div></li>
            <li><span>2</span><div><strong>Sesuaikan jadwal sholat</strong><small>Pilih kota atau isi koordinat, lalu cek koreksi menit di menu Jadwal Sholat.</small></div></li>
            <li><span>3</span><div><strong>Ganti PIN bawaan</strong><small>PIN awal adalah 123456. Ganti dengan PIN rahasia melalui menu Keamanan.</small></div></li>
            <li><span>4</span><div><strong>Pasang di TV masjid</strong><small>Buka alamat aplikasi + /tv di browser TV atau komputer yang tersambung ke TV, lalu tekan F untuk layar penuh.</small></div></li>
          </ol>
        </section>
      </div>
    </>
  );
}

export default function Admin() {
  const { state, loading, applyState } = useApp();
  const [token, setToken] = useState(() => tokenStore.get());
  const [tab, setTab] = useState<AdminTabId>('ringkasan');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.title = token ? 'Panel Pengurus — Portal Masjid' : 'Masuk Pengurus — Portal Masjid';
    return () => { document.title = 'Portal Masjid'; };
  }, [token]);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const notify: Notify = useCallback((type, message) => {
    setToast({ type, message });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const handleLogin = async (pin: string) => {
    const newToken = await loginAdmin(pin);
    tokenStore.set(newToken);
    setToken(newToken);
    setTab('ringkasan');
  };

  const logout = () => {
    tokenStore.set('');
    setToken('');
    setToast(null);
  };

  const commit: Commit = async (updater, message) => {
    if (!state || !token) return false;
    setSaving(true);
    try {
      const next = await saveState(token, updater(state));
      applyState(next);
      notify('success', message);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan perubahan.';
      if (/Sesi berakhir/i.test(msg)) {
        tokenStore.set('');
        setToken('');
      }
      notify('error', msg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  if (loading && !state) {
    return (
      <div className="screen-state">
        <div className="screen-state__spinner" />
        <p>Menyiapkan panel pengurus…</p>
      </div>
    );
  }

  if (!token) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (!state) {
    return (
      <div className="screen-state">
        <div className="screen-state__icon"><AlertCircle size={28} /></div>
        <h1>Data masjid belum dapat dimuat</h1>
        <p>Periksa koneksi ke server aplikasi, lalu muat ulang halaman.</p>
        <button className="btn btn--primary" onClick={() => window.location.reload()}>Muat Ulang</button>
      </div>
    );
  }

  const meta = TABS.find((t) => t.id === tab) || TABS[0];
  const groups = Array.from(new Set(TABS.map((t) => t.group)));

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <BrandMark settings={state.settings} size="md" />
          <div>
            <strong>{state.settings.shortName || state.settings.mosqueName}</strong>
            <span>Panel Pengurus</span>
          </div>
        </div>

        <nav className="admin-sidebar__nav" aria-label="Menu panel pengurus">
          {groups.map((group) => (
            <div className="admin-sidebar__group" key={group}>
              <span className="admin-sidebar__group-label">{group}</span>
              {TABS.filter((t) => t.group === group).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn('admin-sidebar__link', tab === item.id && 'is-active')}
                  onClick={() => setTab(item.id)}
                  aria-current={tab === item.id ? 'page' : undefined}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar__foot">
          <Link to="/" target="_blank" rel="noreferrer" className="admin-sidebar__link">
            <ExternalLink size={18} /> <span>Lihat Portal</span>
          </Link>
          <Link to="/tv" target="_blank" rel="noreferrer" className="admin-sidebar__link">
            <Clock3 size={18} /> <span>Mode Layar TV</span>
          </Link>
          <button type="button" className="admin-sidebar__link admin-sidebar__link--logout" onClick={logout}>
            <LogOut size={18} /> <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-main__topbar">
          <span><meta.icon size={16} /> {meta.label}</span>
          <Link to="/" target="_blank" rel="noreferrer"><ExternalLink size={15} /> Lihat portal</Link>
        </div>
        <div className="admin-content">
          {tab === 'ringkasan' && <OverviewTab state={state} onNavigate={setTab} />}
          {tab === 'keuangan' && <FinanceAdmin state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'taalim' && <TaalimAdmin state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'khutbah' && <KhutbahAdmin state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'pengumuman' && <AnnouncementsAdmin state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'media' && <MediaAdmin state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'identitas' && <IdentitySettings state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'jadwal' && <PrayerSettings state={state} token={token} commit={commit} saving={saving} notify={notify} />}
          {tab === 'keamanan' && <SecuritySettings state={state} token={token} commit={commit} saving={saving} notify={notify} />}
        </div>
        <footer className="admin-footer">
          <span>{state.settings.mosqueName} • Panel Pengurus</span>
          <span>Terakhir diperbarui: {new Date(state.updatedAt).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
        </footer>
      </main>

      <SavingOverlay show={saving} />
      {toast && (
        <div className={cn('toast', toast.type === 'success' ? 'toast--success' : 'toast--error')} role="status">
          {toast.type === 'success' ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
