import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { sortAnnouncements } from '../lib/format';
import { AnnouncementCard, EmptyState } from '../components/Cards';
import { PageHero } from '../components/Ornaments';

export default function Announcements() {
  const { state } = useApp();
  const now = useNow(60000);
  if (!state) return null;
  const items = sortAnnouncements(state.announcements);

  return (
    <>
      <PageHero
        eyebrow="Kabar & Pengumuman"
        title={<>Informasi &amp; <em>Kegiatan Masjid</em></>}
        lead="Ikuti kabar terbaru seputar kegiatan, pendidikan, sosial, dan pengumuman resmi dari pengurus masjid."
      >
        <span className="hero-chip">{items.length} kabar dipublikasikan</span>
      </PageHero>

      <section className="section section--tight">
        <div className="container">
          {items.length > 0 ? (
            <div className="news-grid">
              {items.map((item, idx) => (
                <AnnouncementCard key={item.id} item={item} now={now} featured={idx === 0} />
              ))}
            </div>
          ) : (
            <EmptyState title="Belum ada kabar terbaru" text="Pengumuman dan kegiatan masjid akan tampil di halaman ini." />
          )}
        </div>
      </section>
    </>
  );
}
