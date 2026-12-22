import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing, BookOpen, CloudSun, Home, Image as ImageIcon, MapPin, Maximize2, Megaphone, Moon, QrCode,
  Sun, Sunrise, Sunset, TrendingDown, TrendingUp, UserRound, Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { assetUrl } from '../lib/url';
import {
  TZ_LABEL, formatCountdown, getNextPrayer, hijriDate,
} from '../lib/prayerTimes';
import {
  cn, formatCompactRupiah, formatDateID, formatDateShort, formatRupiah, getFinanceSummary,
  getUpcomingKhutbah, getUpcomingTaalim, relativeDayLabel, sortAnnouncements, taalimDayLabel,
} from '../lib/format';
import { BrandMark } from '../components/Brand';
import { GeometricPattern } from '../components/Ornaments';
import { FinanceChart } from '../components/FinanceChart';

const PRAYER_ICONS = { subuh: Sunrise, dzuhur: Sun, ashar: CloudSun, maghrib: Sunset, isya: Moon };

export default function TvDisplay() {
  const { state, error, refresh, loading } = useApp();
  const now = useNow(1000);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    document.title = state ? `${state.settings.mosqueName} — Layar TV Masjid` : 'Layar TV Masjid';
    return () => { document.title = 'Portal Masjid'; };
  }, [state]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'f' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading && !state) {
    return (
      <div className="tv-state">
        <div className="screen-state__spinner" />
        <p>Menyiapkan layar informasi masjid…</p>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="tv-state">
        <Megaphone size={34} />
        <h1>Layar TV belum dapat dimuat</h1>
        <p>{error || 'Periksa koneksi ke server aplikasi.'}</p>
        <button className="btn btn--gold" onClick={() => void refresh()}>Coba Lagi</button>
      </div>
    );
  }

  const { settings, finances, taalim, khutbah, announcements } = state;
  const tz = settings.timezone;
  const tzLabel = TZ_LABEL[tz] || 'WITA';
  const data = getNextPrayer(settings, now);
  const countdown = formatCountdown(data.next.timestamp - now.getTime());
  const nextKey = data.next.isTomorrow ? '' : data.next.name;
  const hijri = hijriDate(now, tz, settings.hijriOffsetDays || 0);
  const finance = getFinanceSummary(state, now);
  const nextKhutbah = getUpcomingKhutbah(khutbah, now)[0];
  const upcomingTaalim = getUpcomingTaalim(taalim, now);
  const nextTaalim = upcomingTaalim[0];
  const posterOccurrence = upcomingTaalim.find((occ) => Boolean(occ.item.posterUrl)) || null;
  const news = sortAnnouncements(announcements).slice(0, 3);
  const clock = formatDateID(now, { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: tz });
  const runningText = settings.runningText || `Selamat datang di ${settings.mosqueName}`;
  const featuredTaalim = posterOccurrence || nextTaalim;
  const posterSource = posterOccurrence?.item.posterUrl || settings.kajianPosterUrl;
  const posterUrl = posterSource ? assetUrl(posterSource) : '';
  const qrisUrl = settings.qrisImageUrl ? assetUrl(settings.qrisImageUrl) : '';
  const hasPoster = Boolean(posterUrl);
  const hasQris = Boolean(qrisUrl);

  return (
    <div className="tv">
      <GeometricPattern className="tv__pattern" />
      <div className="tv__glow" aria-hidden="true" />

      <header className="tv__header">
        <div className="tv__brand">
          <BrandMark settings={settings} size="lg" />
          <div>
            <strong>{settings.mosqueName}</strong>
            <span><MapPin size={13} /> {settings.city} • {settings.province}</span>
          </div>
        </div>
        <div className="tv__date">
          <strong>{formatDateID(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })}</strong>
          {hijri && <span>{hijri}</span>}
        </div>
        <div className="tv__clock">
          <strong>{clock}</strong>
          <span><i className="live-dot" /> TAYANG LANGSUNG</span>
        </div>
      </header>

      <main className={cn('tv__body', hasPoster && 'tv__body--poster')}>
        <section className={cn('tv__left', hasQris && 'tv__left--media')}>
          <div className="tv-next">
            <GeometricPattern className="tv-next__pattern" />
            <div className="tv-next__copy">
              <span className="tv-next__eyebrow">
                <BellRing size={16} /> {data.next.isTomorrow ? 'BESOK, WAKTU BERIKUTNYA' : 'MENUJU WAKTU SHOLAT'}
              </span>
              <h1>{data.next.label}</h1>
              <p>
                {formatDateID(new Date(data.next.timestamp), { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}
              </p>
            </div>
            <div className="tv-next__count" aria-label={`${countdown.hours} jam ${countdown.minutes} menit ${countdown.seconds} detik`}>
              <div><strong>{countdown.hours}</strong><span>Jam</span></div>
              <i>:</i>
              <div><strong>{countdown.minutes}</strong><span>Menit</span></div>
              <i>:</i>
              <div><strong>{countdown.seconds}</strong><span>Detik</span></div>
            </div>
            <div className="tv-next__time">
              <small>Pukul</small>
              <strong>{data.next.time}</strong>
              <span>{tzLabel}</span>
            </div>
          </div>

          <div className="tv-prayers">
            {data.today.map((item) => {
              const Icon = PRAYER_ICONS[item.name];
              return (
                <div key={item.name} className={cn('tv-prayer', item.name === nextKey && 'is-next', data.current?.name === item.name && item.name !== nextKey && 'is-current')}>
                  <Icon size={22} />
                  <span>{item.label}</span>
                  <strong>{item.time}</strong>
                </div>
              );
            })}
          </div>

          <div className={cn('tv-bottom', hasQris && 'tv-bottom--qris')}>
            <article className="tv-card tv-card--jumat">
              <span className="tv-card__label"><UserRound size={15} /> KHUTBAH JUMAT MENDATANG</span>
              {nextKhutbah ? (
                <>
                  <div className="tv-jumat__row">
                    <strong>{nextKhutbah.khatib}</strong>
                    <span>{relativeDayLabel(nextKhutbah.date, now)} • {formatDateShort(nextKhutbah.date)}</span>
                  </div>
                  <p>“{nextKhutbah.theme}”</p>
                  <div className="tv-jumat__details">
                    <div><small>Imam</small><strong>{nextKhutbah.imam || '—'}</strong></div>
                    <div><small>Muadzin</small><strong>{nextKhutbah.muadzin || '—'}</strong></div>
                  </div>
                </>
              ) : (
                <p>Jadwal khutbah Jumat akan segera diumumkan.</p>
              )}
            </article>

            <article className="tv-card tv-news">
              <span className="tv-card__label"><Megaphone size={15} /> KABAR MASJID</span>
              {news.length > 0 ? (
                <ul>
                  {news.map((item) => (
                    <li key={item.id}>
                      <div>
                        <span className="tv-news__cat">{item.category || 'Informasi'}</span>
                        {item.important && <span className="tv-news__important">PENTING</span>}
                        <small>{formatDateShort(item.date)}</small>
                      </div>
                      <strong>{item.title}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Belum ada kabar terbaru dari pengurus masjid.</p>
              )}
            </article>

            {hasQris && (
              <article className="tv-card tv-qris">
                <span className="tv-card__label"><QrCode size={15} /> QRIS MASJID</span>
                <div className="tv-media__frame tv-media__frame--qris">
                  <img src={qrisUrl} alt={`QRIS ${settings.mosqueName}`} />
                </div>
                <span className="tv-qris__caption">Scan untuk berdonasi</span>
              </article>
            )}
          </div>
        </section>

        <aside className={cn('tv__right', hasPoster && 'tv__right--poster')}>
          <article className="tv-card tv-finance">
            <div className="tv-card__label tv-card__label--between">
              <span><Wallet size={15} /> KAS MASJID</span>
              <small>Diperbarui {formatDateID(state.updatedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</small>
            </div>
            <strong className="tv-finance__balance">{formatRupiah(finance.balance)}</strong>
            <div className="tv-finance__stats">
              <div>
                <span><TrendingUp size={14} /> Pemasukan</span>
                <strong>{formatCompactRupiah(finance.totalIncome)}</strong>
              </div>
              <div>
                <span><TrendingDown size={14} /> Pengeluaran</span>
                <strong>{formatCompactRupiah(finance.totalExpense)}</strong>
              </div>
            </div>
            <FinanceChart monthly={finance.monthly.slice(-2)} compact />
          </article>

          <article className={cn('tv-card', hasPoster && 'tv-kajian--poster')}>
            <span className="tv-card__label"><BookOpen size={15} /> KAJIAN TERDEKAT</span>
            <div className="tv-kajian">
              <div className="tv-kajian__body">
                {featuredTaalim ? (
                  <>
                    <div className="tv-jumat__row">
                      <strong>{featuredTaalim.item.title}</strong>
                      <span>{taalimDayLabel(featuredTaalim, now)} • {featuredTaalim.item.startTime} {tzLabel}</span>
                    </div>
                    <p>{featuredTaalim.item.topic || featuredTaalim.item.description}</p>
                    <small>
                      <span><UserRound size={12} /> {featuredTaalim.item.ustadz}</span>
                      <span><MapPin size={12} /> {featuredTaalim.item.location}</span>
                    </small>
                  </>
                ) : (
                  <p>Belum ada jadwal kajian rutin.</p>
                )}
              </div>
              {posterUrl && (
                <figure className="tv-kajian__poster">
                  <div className="tv-media__frame">
                    <img src={posterUrl} alt={`Pamflet kajian ${featuredTaalim?.item.title || settings.mosqueName}`} />
                  </div>
                  <figcaption title="Pamflet kajian">
                    <ImageIcon size={12} />
                    <span className="tv-media__caption-text">Pamflet kajian</span>
                  </figcaption>
                </figure>
              )}
            </div>
          </article>
        </aside>
      </main>

      <footer className="tv__ticker">
        <span className="tv__ticker-label"><Megaphone size={16} /> INFO MASJID</span>
        <div className="tv__ticker-viewport">
          <div className="tv__ticker-track">
            <span>{runningText}</span>
            <span aria-hidden="true">{runningText}</span>
          </div>
        </div>
        <div className="tv__actions">
          <button type="button" onClick={toggleFullscreen} title="Layar penuh (F)">
            <Maximize2 size={15} /> Layar Penuh
          </button>
          <Link to="/" title="Kembali ke portal"><Home size={15} /></Link>
        </div>
      </footer>
    </div>
  );
}
