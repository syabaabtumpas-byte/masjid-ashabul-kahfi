import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BellRing, CalendarDays, ChevronRight, Landmark, MapPin,
  MonitorPlay, ShieldCheck, Sparkles, TrendingDown, TrendingUp, UserRound, Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { assetUrl } from '../lib/url';
import { hijriDate } from '../lib/prayerTimes';
import {
  datePartsForBadge,
  formatDateID,
  formatRupiah,
  formatUpdatedAt,
  getFinanceSummary,
  getUpcomingKhutbah,
  getUpcomingTaalim,
  sortAnnouncements,
} from '../lib/format';
import { GeometricPattern, OrnamentDivider, SectionHeading } from '../components/Ornaments';
import { HeroNextPrayer, PrayerRibbon } from '../components/PrayerWidgets';
import { FinanceChart } from '../components/FinanceChart';
import { AnnouncementCard, EmptyState, TaalimCard } from '../components/Cards';

export default function Home() {
  const { state } = useApp();
  const now = useNow(30000);
  if (!state) return null;

  const { settings, finances, taalim, khutbah, announcements } = state;
  const hijri = hijriDate(now, settings.timezone, settings.hijriOffsetDays || 0);
  const finance = getFinanceSummary(state, now);
  const nextKhutbah = getUpcomingKhutbah(khutbah, now)[0];
  const upcomingTaalim = getUpcomingTaalim(taalim, now).slice(0, 3);
  const news = sortAnnouncements(announcements).slice(0, 3);
  const badge = nextKhutbah ? datePartsForBadge(nextKhutbah.date) : null;
  const heroImage = settings.heroImageUrl || '/images/hero-masjid.jpg?v=2';

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="hero">
        <GeometricPattern className="hero__pattern" />
        <div className="hero__glow hero__glow--one" aria-hidden="true" />
        <div className="hero__glow hero__glow--two" aria-hidden="true" />
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow eyebrow--light">
              <Sparkles size={14} /> Selamat datang di rumah Allah
            </span>
            <p className="hero__arabic" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
            <h1>
              Menghidupkan Masjid,
              <br />
              <em>Menguatkan Umat.</em>
            </h1>
            <p className="hero__lead">
              Pusat ibadah, ilmu, dan kepedulian sosial bagi warga {settings.city}. Temukan jadwal sholat,
              kajian pekanan, khutbah Jumat, dan laporan kas masjid yang amanah.
            </p>
            <div className="hero__actions">
              <Link to="/jadwal-sholat" className="btn btn--gold btn--lg">
                Jadwal Sholat <ArrowRight size={18} />
              </Link>
              <Link to="/keuangan" className="btn btn--ghost-light btn--lg">
                <Wallet size={18} /> Laporan Keuangan
              </Link>
            </div>
            <div className="hero__meta">
              <span><MapPin size={15} /> {settings.city}, {settings.province}</span>
              {hijri && <span><CalendarDays size={15} /> {hijri}</span>}
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__arch-wrap">
              <div className="hero__arch-ring" aria-hidden="true" />
              <div className="hero__arch">
                <div className="hero__arch-inner">
                  <img src={assetUrl(heroImage)} alt={`Ilustrasi ${settings.mosqueName}`} />
                </div>
              </div>
              <div className="hero__float-quote" aria-hidden="true">
                <span lang="ar" dir="rtl">خَيْرُ النَّاسِ أَنْفَعُهُمْ لِلنَّاسِ</span>
                <small>“Sebaik-baik manusia adalah yang paling bermanfaat bagi manusia.”</small>
              </div>
            </div>
            <HeroNextPrayer settings={settings} />
          </div>
        </div>
      </section>

      <div className="container prayer-ribbon-wrap">
        <PrayerRibbon settings={settings} />
      </div>

      {/* ---------- KHUTBAH & KEUANGAN ---------- */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Sekilas Informasi"
            title={<>Khutbah Jumat &amp; <em>Laporan Kas</em></>}
            lead="Jadwal khatib pekan ini dan ringkasan keuangan masjid yang dicatat secara terbuka."
            action={<Link to="/khutbah" className="text-link">Semua jadwal khutbah <ArrowUpRight size={16} /></Link>}
          />

          <div className="home-split">
            <article className="khutbah-spotlight">
              <GeometricPattern className="khutbah-spotlight__pattern" />
              <div className="khutbah-spotlight__head">
                <span className="eyebrow eyebrow--light">Khutbah Jumat Berikutnya</span>
                {badge ? (
                  <div className="date-badge date-badge--light">
                    <span>{badge.weekday}</span>
                    <strong>{badge.day}</strong>
                    <small>{badge.month} {badge.year}</small>
                  </div>
                ) : (
                  <BellRing size={28} />
                )}
              </div>

              {nextKhutbah ? (
                <>
                  <h3>{nextKhutbah.theme}</h3>
                  <div className="khutbah-spotlight__khatib">
                    <span className="khutbah-spotlight__avatar"><UserRound size={22} /></span>
                    <div>
                      <small>Disampaikan oleh</small>
                      <strong>{nextKhutbah.khatib}</strong>
                    </div>
                  </div>
                  <OrnamentDivider className="khutbah-spotlight__divider" />
                  <div className="khutbah-spotlight__foot">
                    <div><small>Imam</small><strong>{nextKhutbah.imam || '—'}</strong></div>
                    <div><small>Muadzin</small><strong>{nextKhutbah.muadzin || '—'}</strong></div>
                    <div><small>Waktu</small><strong>Jumat, {formatDateID(nextKhutbah.date, { day: 'numeric', month: 'short' })}</strong></div>
                  </div>
                  <Link to="/khutbah" className="btn btn--gold btn--sm khutbah-spotlight__btn">
                    Lihat Jadwal Khutbah <ArrowRight size={15} />
                  </Link>
                </>
              ) : (
                <EmptyState
                  title="Jadwal khutbah belum tersedia"
                  text="Pengurus akan segera mempublikasikan jadwal khatib Jumat berikutnya."
                />
              )}
            </article>

            <article className="finance-snapshot">
              <div className="finance-snapshot__head">
                <div>
                  <span className="eyebrow">Kas Masjid Saat Ini</span>
                  <p className="finance-snapshot__balance">{formatRupiah(finance.balance)}</p>
                </div>
                <span className="pill pill--success"><ShieldCheck size={15} /> Transparan</span>
              </div>
              <div className="finance-snapshot__stats">
                <div className="stat stat--income">
                  <span className="stat__icon"><TrendingUp size={18} /></span>
                  <div><small>Total Pemasukan</small><strong>{formatRupiah(finance.totalIncome)}</strong></div>
                </div>
                <div className="stat stat--expense">
                  <span className="stat__icon"><TrendingDown size={18} /></span>
                  <div><small>Total Pengeluaran</small><strong>{formatRupiah(finance.totalExpense)}</strong></div>
                </div>
              </div>
              <div className="finance-snapshot__chart">
                <div className="finance-snapshot__chart-head">
                  <strong>Arus Kas 6 Bulan Terakhir</strong>
                  <span>Diperbarui {formatUpdatedAt(state.updatedAt)}</span>
                </div>
                <FinanceChart monthly={finance.monthly} compact />
              </div>
              <div className="finance-snapshot__foot">
                <span><Landmark size={15} /> Saldo awal {formatRupiah(settings.openingBalance)}</span>
                <Link to="/keuangan" className="btn btn--primary btn--sm">
                  Laporan Lengkap <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- KAJIAN ---------- */}
      <section className="section section--tint">
        <div className="container">
          <SectionHeading
            eyebrow="Jadwal Rutin"
            title={<>Kajian &amp; <em>Ta'lim Pekan Ini</em></>}
            lead="Isi pekan Anda dengan majelis ilmu. Seluruh kajian terbuka untuk jamaah dan tanpa biaya."
            action={<Link to="/taalim" className="text-link">Lihat semua jadwal <ArrowUpRight size={16} /></Link>}
          />
          {upcomingTaalim.length > 0 ? (
            <div className="taalim-grid">
              {upcomingTaalim.map((occ, idx) => (
                <TaalimCard key={occ.item.id} occ={occ} now={now} highlight={idx === 0} />
              ))}
            </div>
          ) : (
            <EmptyState title="Belum ada jadwal kajian" text="Jadwal kajian rutin akan segera diumumkan oleh pengurus masjid." />
          )}
        </div>
      </section>

      {/* ---------- BERITA & TV ---------- */}
      <section className="section">
        <div className="container">
          <div className="home-bottom-grid">
            <div>
              <SectionHeading
                eyebrow="Kabar Masjid"
                title={<>Informasi &amp; <em>Kegiatan Terbaru</em></>}
                action={<Link to="/pengumuman" className="text-link">Semua kabar <ChevronRight size={16} /></Link>}
              />
              {news.length > 0 ? (
                <div className="home-news-list">
                  {news.map((item) => (
                    <AnnouncementCard key={item.id} item={item} now={now} />
                  ))}
                </div>
              ) : (
                <EmptyState title="Belum ada pengumuman" text="Kabar terbaru dari pengurus masjid akan tampil di sini." />
              )}
            </div>

            <aside className="tv-promo">
              <GeometricPattern className="tv-promo__pattern" />
              <span className="eyebrow eyebrow--light"><MonitorPlay size={14} /> Untuk Layar TV Masjid</span>
              <h3>Informasi masjid tampil otomatis di layar TV.</h3>
              <p>
                Cukup sambungkan TV ke halaman Mode TV. Jam, hitung mundur sholat, jadwal khutbah,
                kajian, dan kas masjid diperbarui tanpa perlu menyentuh layar.
              </p>
              <div className="tv-promo__mock" aria-hidden="true">
                <div className="tv-promo__mock-top">
                  <span><i className="live-dot" /> TAYANG</span>
                  <span>{formatDateID(now, { hour: '2-digit', minute: '2-digit', timeZone: settings.timezone })}</span>
                </div>
                <div className="tv-promo__mock-body">
                  <small>Menuju waktu sholat berikutnya</small>
                  <strong>Tenang, tertib,<br />dan tepat waktu.</strong>
                  <span className="tv-promo__mock-badge"><BellRing size={14} /> Layar 16:9 • Fullscreen</span>
                </div>
              </div>
              <Link to="/tv" className="btn btn--gold btn--lg tv-promo__btn">
                Buka Mode TV <ArrowRight size={18} />
              </Link>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
