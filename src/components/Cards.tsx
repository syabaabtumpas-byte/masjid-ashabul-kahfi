import { CalendarDays, Clock3, Image as ImageIcon, MapPin, UserRound } from 'lucide-react';
import type { Announcement, KhutbahSchedule } from '../types';
import { useApp } from '../context/AppContext';
import { TZ_LABEL } from '../lib/prayerTimes';
import { assetUrl } from '../lib/url';
import {
  cn,
  formatDateID,
  formatDateShort,
  relativeDayLabel,
  taalimDayLabel,
  type TaalimOccurrence,
} from '../lib/format';

export function TaalimCard({
  occ,
  now,
  highlight = false,
}: {
  occ: TaalimOccurrence;
  now: Date;
  highlight?: boolean;
}) {
  const { state } = useApp();
  const tzLabel = TZ_LABEL[state?.settings.timezone || 'Asia/Makassar'] || 'WITA';
  const item = occ.item;
  const posterUrl = item.posterUrl ? assetUrl(item.posterUrl) : '';
  return (
    <article className={cn('taalim-card', highlight && 'taalim-card--next', posterUrl && 'taalim-card--with-poster')}>
      {posterUrl && (
        <a
          className="taalim-card__poster"
          href={posterUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Buka pamflet ${item.title}`}
        >
          <img src={posterUrl} alt={`Pamflet ${item.title}`} loading="lazy" />
          <span className="taalim-card__poster-hint"><ImageIcon size={13} /> Lihat pamflet</span>
        </a>
      )}
      <div className="taalim-card__body">
        <div className="taalim-card__top">
          <span className="taalim-card__when">
            <CalendarDays size={14} /> {taalimDayLabel(occ, now)}
          </span>
          {occ.ongoing ? (
            <span className="badge badge--live">Sedang berlangsung</span>
          ) : highlight ? (
            <span className="badge badge--gold">Kajian berikutnya</span>
          ) : (
            <span className="badge badge--soft">{item.frequency}</span>
          )}
        </div>
        <div className="taalim-card__time">
          <Clock3 size={16} /> {item.startTime} – {item.endTime} {tzLabel}
        </div>
        <h3>{item.title}</h3>
        {item.topic && <p className="taalim-card__topic">{item.topic}</p>}
        {item.description && <p className="taalim-card__desc">{item.description}</p>}
        <div className="taalim-card__meta">
          <span><UserRound size={15} /> {item.ustadz}</span>
          <span><MapPin size={15} /> {item.location}</span>
        </div>
      </div>
    </article>
  );
}

export function KhutbahCard({ item, now }: { item: KhutbahSchedule; now: Date }) {
  const date = formatDateShort(item.date);
  const relative = relativeDayLabel(item.date, now);
  const secondary = relative === date ? 'Khutbah Jumat' : relative;
  return (
    <article className="khutbah-card">
      <div className="khutbah-card__date">
        <CalendarDays size={16} />
        <div>
          <strong>Jumat, {date}</strong>
          <span>{secondary}</span>
        </div>
      </div>
      <h3>{item.theme || 'Tema khutbah belum diisi'}</h3>
      <div className="khutbah-card__people">
        <div>
          <small>Khatib</small>
          <strong><UserRound size={14} /> {item.khatib || '—'}</strong>
        </div>
        <div>
          <small>Imam</small>
          <strong>{item.imam || '—'}</strong>
        </div>
        <div>
          <small>Muadzin</small>
          <strong>{item.muadzin || '—'}</strong>
        </div>
      </div>
    </article>
  );
}

export function AnnouncementCard({
  item,
  now,
  featured = false,
}: {
  item: Announcement;
  now: Date;
  featured?: boolean;
}) {
  return (
    <article className={cn('news-card', featured && 'news-card--featured', item.important && 'news-card--important')}>
      <div className="news-card__top">
        <span className="badge badge--gold">{item.category || 'Informasi'}</span>
        {item.important && <span className="badge badge--important">Penting</span>}
        <span className="news-card__date">{relativeDayLabel(item.date, now)}</span>
      </div>
      <h3>{item.title}</h3>
      <p>{item.body}</p>
      <span className="news-card__foot">
        <CalendarDays size={14} /> {formatDateID(item.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </span>
    </article>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <span className="empty-state__ornament" aria-hidden="true">۞</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
