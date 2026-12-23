import { Link } from 'react-router-dom';
import {
  ArrowRight, BellRing, CalendarDays, Clock3, CloudSun, Info, MapPin, Moon, Sun, Sunrise, Sunset, UserRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import {
  DAY_NAMES, MONTH_NAMES, TZ_LABEL, addDaysToParts, datePartsInTz, formatCountdown, getNextPrayer,
  getSyuruqTime, hijriDate, scheduleForDay, weekdayOf,
} from '../lib/prayerTimes';
import { cn, datePartsForBadge, formatDateID, formatDateShort, getUpcomingKhutbah } from '../lib/format';
import { PageHero, SectionHeading } from '../components/Ornaments';

const PRAYER_ICONS = { subuh: Sunrise, dzuhur: Sun, ashar: CloudSun, maghrib: Sunset, isya: Moon };

export default function PrayerSchedule() {
  const { state } = useApp();
  const now = useNow(1000);
  if (!state) return null;
  const { settings, khutbah } = state;
  const tz = settings.timezone;
  const tzLabel = TZ_LABEL[tz] || 'WITA';

  const data = getNextPrayer(settings, now);
  const countdown = formatCountdown(data.next.timestamp - now.getTime());
  const nextKey = data.next.isTomorrow ? '' : data.next.name;
  const todayParts = datePartsInTz(now, tz);
  const syuruq = getSyuruqTime(settings, todayParts);
  const hijri = hijriDate(now, tz, settings.hijriOffsetDays || 0);
  const nextKhutbah = getUpcomingKhutbah(khutbah, now)[0];
  const khutbahBadge = nextKhutbah ? datePartsForBadge(nextKhutbah.date) : null;
  const activeKey = data.current?.name || 'isya';
  const mobileTiles = [
    ...data.today.slice(0, 1).map((item) => ({ key: item.name, label: item.label, time: item.time })),
    { key: 'duha', label: 'Duha', time: syuruq },
    ...data.today.slice(1).map((item) => ({ key: item.name, label: item.label, time: item.time })),
  ];

  const week = Array.from({ length: 7 }, (_, i) => {
    const p = addDaysToParts(todayParts, i);
    const weekday = weekdayOf(p.year, p.month, p.day);
    return {
      iso: `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`,
      dateLabel: `${DAY_NAMES[weekday]}, ${p.day} ${MONTH_NAMES[p.month - 1].slice(0, 3)}`,
      weekday,
      prayers: scheduleForDay(settings, p),
      syuruq: getSyuruqTime(settings, p),
    };
  });

  return (
    <div className="prayer-page">
      <section className="prayer-mobile" aria-label="Jadwal Waktu Salat">
        <div className="prayer-mobile__head">
          <span className="prayer-mobile__pill">Jadwal Waktu Salat</span>
          <h1 className="prayer-mobile__city">{settings.city}</h1>
          <p className="prayer-mobile__meta">
            {formatDateID(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })} M
            {hijri && <> • {hijri}</>} • {settings.province}
          </p>
          <div className="prayer-mobile__count">
            <span>Menuju {data.next.label}</span>
            <strong>{countdown.hours}:{countdown.minutes}:{countdown.seconds}</strong>
          </div>
        </div>
        <div className="prayer-mobile__sheet">
          <div className="prayer-mobile__grid">
            {mobileTiles.map((item) => (
              <div key={item.key} className={cn('prayer-mobile__tile', item.key === activeKey && 'is-active')}>
                <span>{item.label}</span>
                <strong>{item.time}</strong>
              </div>
            ))}
          </div>
          <div className="prayer-mobile__info">
            <Sun size={15} /> Syuruq (terbit matahari): <strong>{syuruq} {tzLabel}</strong>
          </div>
        </div>
      </section>

      <PageHero
        eyebrow="Jadwal Sholat"
        title={<>Waktu Ibadah, <em>Tenang Jiwa</em></>}
        lead={`Jadwal sholat untuk ${settings.city} dan sekitarnya. Pantau hitung mundur waktu sholat berikutnya, lalu segeralah menuju masjid.`}
      >
        <span className="hero-chip"><MapPin size={15} /> {settings.city} • {settings.latitude.toFixed(4)}°, {settings.longitude.toFixed(4)}°</span>
        <span className="hero-chip"><CalendarDays size={15} /> {formatDateID(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })}</span>
        {hijri && <span className="hero-chip hero-chip--gold">{hijri}</span>}
      </PageHero>

      <section className="section section--tight prayer-top-section">
        <div className="container">
          <div className="prayer-now-card">
            <div className="prayer-now-card__copy">
              <span className="eyebrow eyebrow--light"><BellRing size={14} /> {data.next.isTomorrow ? 'Besok, waktu berikutnya' : 'Waktu sholat berikutnya'}</span>
              <h2>{data.next.label}</h2>
              <p>
                Pukul <strong>{data.next.time}</strong> {tzLabel}
                {data.next.isTomorrow
                  ? ` • ${formatDateID(new Date(data.next.timestamp), { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}`
                  : ` • ${formatDateID(now, { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz })}`}
              </p>
            </div>
            <div className="prayer-now-card__count">
              <div><strong>{countdown.hours}</strong><span>Jam</span></div>
              <i>:</i>
              <div><strong>{countdown.minutes}</strong><span>Menit</span></div>
              <i>:</i>
              <div><strong>{countdown.seconds}</strong><span>Detik</span></div>
            </div>
          </div>

          <div className="prayer-tiles">
            {data.today.map((item) => {
              const Icon = PRAYER_ICONS[item.name];
              return (
                <div
                  key={item.name}
                  className={cn(
                    'prayer-tile',
                    item.name === nextKey && 'is-next',
                    data.current?.name === item.name && item.name !== nextKey && 'is-current',
                  )}
                >
                  <span className="prayer-tile__icon"><Icon size={22} /></span>
                  <div>
                    <span className="prayer-tile__name">{item.label}</span>
                    <strong>{item.time}</strong>
                    <small>{item.name === nextKey ? 'Waktu berikutnya' : data.current?.name === item.name ? 'Sedang berlangsung' : tzLabel}</small>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="prayer-info-bar">
            <span><Sun size={16} /> Syuruq (terbit matahari): <strong>{syuruq} {tzLabel}</strong></span>
            <span><Info size={16} /> Waktu Syuruq menandai berakhirnya waktu Subuh.</span>
          </div>
        </div>
      </section>

      <section className="section section--tint section--after-tight">
        <div className="container">
          <SectionHeading
            eyebrow="Tujuh Hari ke Depan"
            title={<>Jadwal Sholat <em>Mingguan</em></>}
            lead="Salin atau simpan jadwal ini agar ibadah Anda tetap terjaga sepanjang pekan."
          />
          <div className="prayer-page-grid">
            <div className="table-card">
              <div className="table-scroll">
                <table className="schedule-table">
                  <thead>
                    <tr>
                      <th>Hari &amp; Tanggal</th>
                      <th>Subuh</th>
                      <th>Syuruq</th>
                      <th>Dzuhur / Jumat</th>
                      <th>Ashar</th>
                      <th>Maghrib</th>
                      <th>Isya</th>
                    </tr>
                  </thead>
                  <tbody>
                    {week.map((row, idx) => (
                      <tr key={row.iso} className={cn(idx === 0 && 'is-today', row.weekday === 5 && 'is-friday')}>
                        <td>
                          <strong>{row.dateLabel}</strong>
                          {idx === 0 && <span className="tag-today">Hari ini</span>}
                          {row.weekday === 5 && <span className="tag-friday">Jumat</span>}
                        </td>
                        <td>{row.prayers.find((p) => p.name === 'subuh')?.time}</td>
                        <td className="muted-cell">{row.syuruq}</td>
                        <td>{row.prayers.find((p) => p.name === 'dzuhur')?.time}</td>
                        <td>{row.prayers.find((p) => p.name === 'ashar')?.time}</td>
                        <td>{row.prayers.find((p) => p.name === 'maghrib')?.time}</td>
                        <td>{row.prayers.find((p) => p.name === 'isya')?.time}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <aside className="prayer-aside">
              {nextKhutbah && khutbahBadge ? (
                <div className="aside-card aside-card--jumat">
                  <span className="eyebrow eyebrow--light">Jumat Terdekat</span>
                  <div className="aside-jumat__date">
                    <div className="date-badge date-badge--light">
                      <span>{khutbahBadge.weekday}</span>
                      <strong>{khutbahBadge.day}</strong>
                      <small>{khutbahBadge.month} {khutbahBadge.year}</small>
                    </div>
                    <div>
                      <small>Khatib Jumat</small>
                      <strong>{nextKhutbah.khatib}</strong>
                    </div>
                  </div>
                  <p className="aside-jumat__theme">{nextKhutbah.theme}</p>
                  <div className="aside-jumat__meta">
                    <span><UserRound size={14} /> Imam: {nextKhutbah.imam || '—'}</span>
                    <span><Clock3 size={14} /> {formatDateShort(nextKhutbah.date)} • {data.today.find((p) => p.name === 'dzuhur')?.time} {tzLabel}</span>
                  </div>
                  <Link to="/khutbah" className="btn btn--gold btn--sm">Jadwal Khutbah <ArrowRight size={15} /></Link>
                </div>
              ) : (
                <div className="aside-card">
                  <span className="eyebrow">Jumat Terdekat</span>
                  <p>Jadwal khutbah Jumat belum dipublikasikan.</p>
                </div>
              )}
              <div className="aside-card aside-card--note">
                <span className="eyebrow">Catatan Jadwal</span>
                <p>
                  Jadwal dihitung dengan metode hisab Kemenag (Subuh −20°, Isya −18°, Ashar madzhab Syafi’i)
                  serta koreksi menit dari pengurus. Perbedaan 1–2 menit dengan jadwal resmi adalah hal wajar.
                  Utamakan adzan dari masjid.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
