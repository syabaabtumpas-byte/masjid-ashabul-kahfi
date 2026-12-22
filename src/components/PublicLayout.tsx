import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowUpRight, Clock3, Facebook, Instagram, Landmark, Mail, MapPin, Megaphone, Menu, Phone, Tv, X, Youtube,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark } from './Brand';
import { GeometricPattern, OrnamentDivider } from './Ornaments';
import { cn } from '../lib/format';
import { assetUrl } from '../lib/url';

const NAV_ITEMS = [
  { label: 'Beranda', to: '/' },
  { label: 'Jadwal Sholat', to: '/jadwal-sholat' },
  { label: 'Keuangan', to: '/keuangan' },
  { label: "Ta'lim", to: '/taalim' },
  { label: 'Khutbah', to: '/khutbah' },
  { label: 'Pengumuman', to: '/pengumuman' },
];

function Ticker({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <div className="ticker" aria-label="Informasi masjid">
      <span className="ticker__label"><Megaphone size={14} /> Info Masjid</span>
      <div className="ticker__viewport">
        <div className="ticker__track">
          <span>{text}</span>
          <span aria-hidden="true">{text}</span>
        </div>
      </div>
    </div>
  );
}

function SiteFooter() {
  const { state } = useApp();
  if (!state) return null;
  const { settings } = state;
  return (
    <footer className="site-footer">
      <GeometricPattern className="site-footer__pattern" opacity={0.045} />
      <div className="container site-footer__grid">
        <div className="site-footer__brand">
          <div className="site-footer__logo">
            <BrandMark settings={settings} size="lg" />
            <div>
              <strong>{settings.mosqueName}</strong>
              <span>{settings.city}</span>
            </div>
          </div>
          <p>{settings.tagline}</p>
          <div className="site-footer__social" aria-hidden="true">
            <span><Instagram size={17} /></span>
            <span><Facebook size={17} /></span>
            <span><Youtube size={17} /></span>
          </div>
        </div>

        <div className="site-footer__col">
          <h4>Navigasi</h4>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
            <li><Link to="/tv">Mode Layar TV</Link></li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4>Hubungi Kami</h4>
          <ul className="site-footer__contact">
            <li><MapPin size={17} /><span>{settings.address}, {settings.city}, {settings.province}</span></li>
            <li><Phone size={17} /><span>{settings.phone}</span></li>
            <li><Mail size={17} /><span>WhatsApp: {settings.whatsapp}</span></li>
            <li><Clock3 size={17} /><span>Layanan sekretariat: 08.00–16.00 {settings.timezone === 'Asia/Jakarta' ? 'WIB' : settings.timezone === 'Asia/Jayapura' ? 'WIT' : 'WITA'}</span></li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h4>Rekening Infaq</h4>
          <div className="site-footer__banks">
            {settings.qrisImageUrl && (
              <a className="footer-qris" href={assetUrl(settings.qrisImageUrl)} target="_blank" rel="noreferrer">
                <img src={assetUrl(settings.qrisImageUrl)} alt={`QRIS ${settings.mosqueName}`} loading="lazy" />
                <span>
                  <strong>QRIS Masjid</strong>
                  <small>Tekan untuk membuka kode QRIS</small>
                </span>
              </a>
            )}
            {settings.bankAccounts.map((bank, idx) => (
              <div className="bank-mini" key={`${bank.bank}-${idx}`}>
                <span><Landmark size={14} /> {bank.bank}</span>
                <strong>{bank.number}</strong>
                <small>a.n. {bank.holder}</small>
              </div>
            ))}
            {settings.bankAccounts.length === 0 && <p className="site-footer__muted">Belum ada rekening resmi yang dicantumkan.</p>}
          </div>
        </div>
      </div>

      <div className="container">
        <OrnamentDivider className="site-footer__divider" />
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} {settings.mosqueName}. Dikelola oleh Pengurus Masjid.</span>
          <span className="site-footer__bottom-links">
            <span>Transparan • Amanah • Melayani</span>
            <Link to="/admin">Panel Pengurus <ArrowUpRight size={13} /></Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  const { state, loading, error, refresh } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (loading && !state) {
    return (
      <div className="screen-state">
        <div className="screen-state__spinner" />
        <p>Menyiapkan portal masjid…</p>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="screen-state">
        <div className="screen-state__icon"><Megaphone size={28} /></div>
        <h1>Portal belum dapat dimuat</h1>
        <p>{error || 'Periksa koneksi ke server aplikasi, lalu coba lagi.'}</p>
        <button className="btn btn--primary" onClick={() => void refresh()}>Coba Lagi</button>
      </div>
    );
  }

  const { settings } = state;

  return (
    <div className="site">
      <Ticker text={settings.runningText} />
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="site-header__brand" aria-label={`Beranda ${settings.mosqueName}`}>
            <BrandMark settings={settings} size="md" />
            <span className="site-header__brand-text">
              <strong>{settings.mosqueName}</strong>
              <small>{settings.city} • {settings.province}</small>
            </span>
          </Link>

          <nav className={cn('site-nav', menuOpen && 'is-open')} aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => cn('site-nav__link', isActive && 'is-active')}
              >
                {item.label}
              </NavLink>
            ))}
            <Link to="/tv" className="btn btn--primary btn--sm site-nav__tv">
              <Tv size={16} /> Layar TV
            </Link>
          </nav>

          <div className="site-header__actions">
            <Link to="/tv" className="btn btn--primary btn--sm site-header__tv" aria-label="Buka Mode Layar TV" title="Buka Mode Layar TV">
              <Tv size={16} /> Layar TV
            </Link>
            <button
              className="site-header__menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <main className="site-main">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
