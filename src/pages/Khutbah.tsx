import { CalendarDays, Clock3, Mic2, UserRound, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { TZ_LABEL, getNextPrayer } from '../lib/prayerTimes';
import { datePartsForBadge, formatDateFullWithDay, getPastKhutbah, getUpcomingKhutbah, relativeDayLabel } from '../lib/format';
import { EmptyState, KhutbahCard } from '../components/Cards';
import { GeometricPattern, OrnamentDivider, PageHero, SectionHeading } from '../components/Ornaments';

export default function Khutbah() {
  const { state } = useApp();
  const now = useNow(30000);
  if (!state) return null;
  const { settings, khutbah } = state;
  const upcoming = getUpcomingKhutbah(khutbah, now);
  const past = getPastKhutbah(khutbah, now);
  const featured = upcoming[0];
  const rest = upcoming.slice(1);
  const badge = featured ? datePartsForBadge(featured.date) : null;
  const prayer = getNextPrayer(settings, now);
  const jumatTime = prayer.today.find((p) => p.name === 'dzuhur')?.time || '11:30';
  const tzLabel = TZ_LABEL[settings.timezone] || 'WITA';

  return (
    <>
      <PageHero
        eyebrow="Jadwal Khutbah Jumat"
        title={<>Berkah Jumat, <em>Petunjuk Ilahi</em></>}
        lead="Ketahui jadwal khatib, imam, dan muadzin Jumat mendatang agar Anda dapat mempersiapkan diri menyimak ilmu yang disampaikan."
      />

      <section className="section section--tight">
        <div className="container">
          {featured && badge ? (
            <>
              <article className="khutbah-feature">
                <GeometricPattern className="khutbah-feature__pattern" />
                <div className="khutbah-feature__main">
                  <span className="eyebrow eyebrow--light">Khutbah Jumat Mendatang</span>
                  <div className="khutbah-feature__date">
                    <div className="date-badge date-badge--light date-badge--lg">
                      <span>{badge.weekday}</span>
                      <strong>{badge.day}</strong>
                      <small>{badge.month} {badge.year}</small>
                    </div>
                    <div>
                      <strong>{formatDateFullWithDay(featured.date)}</strong>
                      <span><Clock3 size={14} /> Khutbah dimulai sekitar pukul {jumatTime} {tzLabel}</span>
                    </div>
                  </div>
                  <h2>“{featured.theme || 'Tema khutbah belum diisi'}”</h2>
                  <OrnamentDivider className="khutbah-feature__divider" />
                  <div className="khutbah-feature__people">
                    <div>
                      <span className="khutbah-feature__icon"><Mic2 size={20} /></span>
                      <small>Khatib</small>
                      <strong>{featured.khatib || '—'}</strong>
                    </div>
                    <div>
                      <span className="khutbah-feature__icon"><UserRound size={20} /></span>
                      <small>Imam</small>
                      <strong>{featured.imam || '—'}</strong>
                    </div>
                    <div>
                      <span className="khutbah-feature__icon"><Users size={20} /></span>
                      <small>Muadzin</small>
                      <strong>{featured.muadzin || '—'}</strong>
                    </div>
                  </div>
                </div>
                <div className="khutbah-feature__side">
                  <span className="khutbah-feature__side-arabic" lang="ar" dir="rtl">يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ</span>
                  <p>“Wahai orang-orang yang beriman! Apabila telah diseru untuk melaksanakan salat pada hari Jumat, maka segeralah kamu mengingat Allah…”</p>
                  <small>QS. Al-Jumu’ah: 9</small>
                </div>
              </article>

              {rest.length > 0 && (
                <div className="khutbah-upcoming">
                  <SectionHeading
                    eyebrow="Jumat Berikutnya"
                    title={<>Jadwal Khutbah <em>Mendatang</em></>}
                  />
                  <div className="khutbah-list">
                    {rest.map((item) => <KhutbahCard key={item.id} item={item} now={now} />)}
                  </div>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="Jadwal khutbah belum tersedia"
              text="Pengurus belum mempublikasikan jadwal khatib Jumat mendatang. Silakan periksa kembali beberapa saat lagi."
            />
          )}

          {past.length > 0 && (
            <div className="khutbah-past">
              <SectionHeading
                eyebrow="Arsip"
                title={<>Khutbah yang Telah <em>Berlangsung</em></>}
                lead={`Daftar ${past.length} khutbah Jumat yang telah dilaksanakan.`}
              />
              <div className="khutbah-list khutbah-list--past">
                {past.slice(0, 12).map((item) => (
                  <div key={item.id} className="khutbah-card khutbah-card--past">
                    <div className="khutbah-card__date">
                      <CalendarDays size={16} />
                      <div>
                        <strong>Jumat, {formatDateFullWithDay(item.date).replace('Jumat, ', '')}</strong>
                        <span>{relativeDayLabel(item.date, now)}</span>
                      </div>
                    </div>
                    <h3>{item.theme}</h3>
                    <div className="khutbah-card__people">
                      <div><small>Khatib</small><strong>{item.khatib}</strong></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
