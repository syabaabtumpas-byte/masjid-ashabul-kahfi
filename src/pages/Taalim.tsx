import { ArrowUpRight, BookOpen, CalendarDays, Clock3, MapPin, Sparkles, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { assetUrl } from '../lib/url';
import { DAY_NAMES, TZ_LABEL } from '../lib/prayerTimes';
import { cn, getUpcomingTaalim } from '../lib/format';
import { EmptyState, TaalimCard } from '../components/Cards';
import { PageHero, SectionHeading } from '../components/Ornaments';

export default function Taalim() {
  const { state } = useApp();
  const now = useNow(30000);
  if (!state) return null;
  const { settings, taalim } = state;
  const tzLabel = TZ_LABEL[settings.timezone] || 'WITA';
  const upcoming = getUpcomingTaalim(taalim, now);
  const active = taalim.filter((t) => t.active);
  const next = upcoming[0];
  const today = now.getDay();
  const hasSchedulePoster = upcoming.some((o) => Boolean(o.item.posterUrl));
  const legacyPoster = !hasSchedulePoster && settings.kajianPosterUrl ? settings.kajianPosterUrl : '';

  return (
    <>
      <PageHero
        eyebrow="Kajian & Ta'lim"
        title={<>Menuntut Ilmu, <em>Menghidupkan Hati</em></>}
        lead="Majelis ilmu adalah taman surga di dunia. Mari hadiri kajian rutin di masjid kita, untuk menambah ilmu, memperbaiki amal, dan mempererat ukhuwah."
      >
        <span className="hero-chip"><BookOpen size={15} /> {active.length} kajian rutin aktif</span>
        <span className="hero-chip"><Sparkles size={15} /> Terbuka untuk umum • Gratis</span>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          <div className="week-strip">
            {DAY_NAMES.map((dayName, idx) => {
              const classes = active.filter((t) => t.day === idx);
              return (
                <div key={dayName} className={cn('week-strip__day', idx === today && 'is-today', classes.length > 0 && 'has-class')}>
                  <span>{dayName}</span>
                  <strong>{classes.length > 0 ? `${classes.length} kajian` : '—'}</strong>
                  <div className="week-strip__items">
                    {classes.map((c) => (
                      <small key={c.id}><Clock3 size={11} /> {c.startTime} {c.title}</small>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {next && (
            <div className="next-class-banner">
              <span className="next-class-banner__icon"><CalendarDays size={22} /></span>
              <div>
                <small>Kajian terdekat</small>
                <strong>{next.item.title}</strong>
                <span>
                  {next.ongoing ? 'Sedang berlangsung sekarang' : `${DAY_NAMES[next.start.getDay()]}, ${next.start.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][next.start.getMonth()]}`}
                  {' '}• {next.item.startTime}–{next.item.endTime} {tzLabel}
                </span>
              </div>
              <div className="next-class-banner__meta">
                <span><UserRound size={15} /> {next.item.ustadz}</span>
                <span><MapPin size={15} /> {next.item.location}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {legacyPoster && (
        <section className="section section--poster">
          <div className="container">
            <div className="poster-feature">
              <a
                className="poster-feature__media"
                href={assetUrl(legacyPoster)}
                target="_blank"
                rel="noreferrer"
                aria-label="Buka pamflet kajian ukuran penuh"
              >
                <img src={assetUrl(legacyPoster)} alt={`Pamflet kajian ${settings.mosqueName}`} loading="lazy" />
              </a>
              <div className="poster-feature__copy">
                <span className="eyebrow">Pamflet Kajian</span>
                <h2>Mari Hadiri <em>Majelis Ilmu</em></h2>
                <p>
                  Lihat pamflet kajian terbaru dari {settings.mosqueName}. Ajak keluarga dan sahabat
                  untuk hadir bersama, menambah ilmu, dan mempererat ukhuwah.
                </p>
                <a
                  className="btn btn--gold btn--sm"
                  href={assetUrl(legacyPoster)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Lihat Pamflet Ukuran Penuh <ArrowUpRight size={15} />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section section--tint section--after-tight section--taalim-list">
        <div className="container">
          <SectionHeading
            eyebrow="Agenda Pekanan"
            title={<>Jadwal Kajian <em>Rutin</em></>}
            lead="Pilih kajian yang sesuai dengan kebutuhan Anda. Jangan lupa ajak keluarga dan sahabat untuk hadir bersama."
          />
          {upcoming.length > 0 ? (
            <div className="taalim-grid">
              {upcoming.map((occ, idx) => (
                <TaalimCard key={`${occ.item.id}-${idx}`} occ={occ} now={now} highlight={idx === 0} />
              ))}
            </div>
          ) : (
            <EmptyState title="Belum ada jadwal kajian" text="Pengurus belum menambahkan jadwal kajian rutin. Silakan periksa kembali nanti." />
          )}
        </div>
      </section>
    </>
  );
}
