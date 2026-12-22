import { BellRing, CalendarDays, Clock3, Moon, Sun, Sunrise, Sunset, CloudSun } from 'lucide-react';
import type { PrayerName, Settings } from '../types';
import { useNow } from '../lib/hooks';
import {
  TZ_LABEL,
  formatCountdown,
  getNextPrayer,
  hijriDate,
} from '../lib/prayerTimes';
import { formatDateID } from '../lib/format';

const PRAYER_ICONS: Record<PrayerName, typeof Sun> = {
  subuh: Sunrise,
  dzuhur: Sun,
  ashar: CloudSun,
  maghrib: Sunset,
  isya: Moon,
};

export function HeroNextPrayer({ settings }: { settings: Settings }) {
  const now = useNow(1000);
  const data = getNextPrayer(settings, now);
  const countdown = formatCountdown(data.next.timestamp - now.getTime());
  const nextDate = new Date(data.next.timestamp);
  const tzLabel = TZ_LABEL[settings.timezone] || 'WITA';

  return (
    <div className="next-prayer-card">
      <div className="next-prayer-card__head">
        <span className="next-prayer-card__label">
          <BellRing size={14} /> {data.next.isTomorrow ? 'Besok, berikutnya' : 'Menuju waktu'}
        </span>
        <span className="next-prayer-card__name">{data.next.label}</span>
      </div>
      <div className="next-prayer-card__count" aria-label={`${countdown.hours} jam ${countdown.minutes} menit ${countdown.seconds} detik lagi`}>
        <div><strong>{countdown.hours}</strong><span>Jam</span></div>
        <i>:</i>
        <div><strong>{countdown.minutes}</strong><span>Menit</span></div>
        <i>:</i>
        <div><strong>{countdown.seconds}</strong><span>Detik</span></div>
      </div>
      <div className="next-prayer-card__foot">
        <Clock3 size={15} />
        <span>
          Pukul <strong>{data.next.time}</strong> {tzLabel}
        </span>
        <span className="dot">•</span>
        <span>
          {data.next.isTomorrow
            ? formatDateID(nextDate, { weekday: 'long', day: 'numeric', month: 'short', timeZone: settings.timezone })
            : 'Hari ini'}
        </span>
      </div>
    </div>
  );
}

export function PrayerRibbon({ settings, className = '' }: { settings: Settings; className?: string }) {
  const now = useNow(1000);
  const data = getNextPrayer(settings, now);
  const gregorian = formatDateID(now, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: settings.timezone,
  });
  const hijri = hijriDate(now, settings.timezone, settings.hijriOffsetDays || 0);
  const nextKey = data.next.isTomorrow ? '' : data.next.name;

  return (
    <div className={`prayer-ribbon ${className}`}>
      <div className="prayer-ribbon__date">
        <span className="prayer-ribbon__date-icon"><CalendarDays size={20} /></span>
        <div>
          <strong>{gregorian}</strong>
          {hijri && <span>{hijri}</span>}
        </div>
      </div>
      <div className="prayer-ribbon__times">
        {data.today.map((item) => {
          const Icon = PRAYER_ICONS[item.name];
          return (
            <div
              key={item.name}
              className={[
                'prayer-ribbon__item',
                item.name === nextKey ? 'is-next' : '',
                data.current?.name === item.name && item.name !== nextKey ? 'is-current' : '',
              ].join(' ')}
            >
              <span className="prayer-ribbon__icon"><Icon size={18} /></span>
              <div>
                <span className="prayer-ribbon__name">{item.label}</span>
                <strong>{item.time}</strong>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
