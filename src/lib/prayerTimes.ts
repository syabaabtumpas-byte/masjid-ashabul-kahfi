import type { PrayerName, Settings } from '../types';

export const PRAYER_ORDER: PrayerName[] = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];

export const PRAYER_LABEL: Record<PrayerName, string> = {
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
};

export const DAY_NAMES = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const RAD = Math.PI / 180;

export const TZ_UTC_OFFSET: Record<string, number> = {
  'Asia/Jakarta': 7,
  'Asia/Makassar': 8,
  'Asia/Jayapura': 9,
};

export const TZ_LABEL: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

export interface DateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface ScheduleItem {
  name: PrayerName;
  label: string;
  minutes: number;
  time: string;
  timestamp: number;
}

export interface NextPrayerResult {
  today: ScheduleItem[];
  next: ScheduleItem & { isTomorrow: boolean };
  current: ScheduleItem | null;
  parts: DateParts;
  nextDateParts: DateParts;
}

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string) {
  let fmt = partsFormatterCache.get(tz);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    partsFormatterCache.set(tz, fmt);
  }
  return fmt;
}

export function datePartsInTz(date: Date, tz: string): DateParts {
  const map: Record<string, string> = {};
  for (const part of partsFormatter(tz).formatToParts(date)) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

export function weekdayOf(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function addDaysToParts(parts: DateParts, delta: number): DateParts {
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + delta, 12));
  return {
    ...parts,
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: 0,
    minute: 0,
    second: 0,
  };
}

export function partsToISO(parts: DateParts) {
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function tzOffsetMs(date: Date, tz: string) {
  const p = datePartsInTz(date, tz);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUTC - Math.floor(date.getTime() / 1000) * 1000;
}

export function zonedToUtc(year: number, month: number, day: number, hour: number, minute: number, tz: string) {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  let ts = guess - tzOffsetMs(new Date(guess), tz);
  ts = guess - tzOffsetMs(new Date(ts), tz);
  return ts;
}

function mod(value: number, base: number) {
  return ((value % base) + base) % base;
}

function julianDay(year: number, month: number, day: number) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

function sunData(year: number, month: number, day: number, longitude: number) {
  const jd = julianDay(year, month, day) - longitude / 360;
  const t = (jd - 2451545) / 36525;
  const l0 = mod(280.46646 + t * (36000.76983 + 0.0003032 * t), 360);
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m * RAD) * 0.000289;
  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
  const declination = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)) / RAD;
  const y = Math.tan((eps / 2) * RAD) ** 2;
  const eqTime =
    4 *
    (180 / Math.PI) *
    (y * Math.sin(2 * l0 * RAD) -
      2 * e * Math.sin(m * RAD) +
      4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) -
      0.5 * y * y * Math.sin(4 * l0 * RAD) -
      1.25 * e * e * Math.sin(2 * m * RAD));
  return { declination, eqTime };
}

function hourAngle(altitude: number, latitude: number, declination: number) {
  const cosH =
    (Math.sin(altitude * RAD) - Math.sin(latitude * RAD) * Math.sin(declination * RAD)) /
    (Math.cos(latitude * RAD) * Math.cos(declination * RAD));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return Math.acos(clamped) / RAD / 15;
}

export function minutesToTime(totalMinutes: number) {
  const rounded = Math.round(totalMinutes);
  const minutesInDay = mod(rounded, 1440);
  const h = Math.floor(minutesInDay / 60);
  const m = minutesInDay % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Hisab waktu sholat (metode Kemenag: Subuh -20°, Isya -18°, Ashar madzhab Syafi'i). */
export function getPrayerMinutes(settings: Settings, parts: Pick<DateParts, 'year' | 'month' | 'day'>) {
  const { year, month, day } = parts;
  const lat = Number(settings.latitude);
  const lng = Number(settings.longitude);
  const tzHours = TZ_UTC_OFFSET[settings.timezone] ?? 8;
  const { declination, eqTime } = sunData(year, month, day, lng);

  const dhuhr = 12 + tzHours - lng / 15 - eqTime / 60;
  const asrAltitude =
    Math.atan(1 / (1 + Math.tan(Math.abs(lat - declination) * RAD))) / RAD;
  const fajrAngle = hourAngle(-20, lat, declination);
  const sunriseAngle = hourAngle(-0.833, lat, declination);
  const asrAngle = hourAngle(asrAltitude, lat, declination);
  const ishaAngle = hourAngle(-18, lat, declination);

  const offsets = settings.prayerOffsets || { subuh: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 };
  // Nilai dihitung dalam jam, koreksi dalam menit, lalu dikembalikan dalam menit.
  return {
    subuh: (dhuhr - fajrAngle + (Number(offsets.subuh) || 0) / 60) * 60,
    syuruq: (dhuhr - sunriseAngle) * 60,
    dzuhur: (dhuhr + (Number(offsets.dzuhur) || 0) / 60) * 60,
    ashar: (dhuhr + asrAngle + (Number(offsets.ashar) || 0) / 60) * 60,
    maghrib: (dhuhr + sunriseAngle + (Number(offsets.maghrib) || 0) / 60) * 60,
    isya: (dhuhr + ishaAngle + (Number(offsets.isya) || 0) / 60) * 60,
  };
}

export function scheduleForDay(settings: Settings, parts: Pick<DateParts, 'year' | 'month' | 'day'>): ScheduleItem[] {
  const minutes = getPrayerMinutes(settings, parts);
  const weekday = weekdayOf(parts.year, parts.month, parts.day);
  const dayStart = zonedToUtc(parts.year, parts.month, parts.day, 0, 0, settings.timezone);
  return PRAYER_ORDER.map((name) => ({
    name,
    label: name === 'dzuhur' && weekday === 5 ? 'Jumat' : PRAYER_LABEL[name],
    minutes: Math.round(minutes[name]),
    time: minutesToTime(minutes[name]),
    timestamp: dayStart + Math.round(minutes[name]) * 60000,
  }));
}

export function getNextPrayer(settings: Settings, now: Date): NextPrayerResult {
  const tz = settings.timezone;
  const parts = datePartsInTz(now, tz);
  const today = scheduleForDay(settings, parts);
  let next = today.find((item) => item.timestamp > now.getTime());
  let isTomorrow = false;
  let nextDateParts = { ...parts, hour: 0, minute: 0, second: 0 };

  if (!next) {
    isTomorrow = true;
    nextDateParts = addDaysToParts(parts, 1);
    next = scheduleForDay(settings, nextDateParts)[0];
  }
  const current = [...today].reverse().find((item) => item.timestamp <= now.getTime()) ?? null;
  return {
    today,
    next: { ...next, isTomorrow },
    current,
    parts,
    nextDateParts,
  };
}

export function getSyuruqTime(settings: Settings, parts: Pick<DateParts, 'year' | 'month' | 'day'>) {
  return minutesToTime(getPrayerMinutes(settings, parts).syuruq);
}

export function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    text: hours > 0 ? `${hours} jam ${minutes} menit` : `${minutes} menit ${seconds} detik`,
  };
}

export function hijriDate(now: Date, tz: string, offsetDays = 0) {
  try {
    const shifted = new Date(now.getTime() + offsetDays * 86400000);
    const fmt = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', {
      timeZone: tz,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const parts: Record<string, string> = {};
    for (const part of fmt.formatToParts(shifted)) {
      if (part.type !== 'literal') parts[part.type] = part.value;
    }
    const year = (parts.year || '').replace(/[^0-9]/g, '');
    return `${parts.day} ${parts.month} ${year} H`;
  } catch {
    return '';
  }
}

export interface LocationPreset {
  city: string;
  province: string;
  latitude: number;
  longitude: number;
  timezone: Settings['timezone'];
}

export const LOCATION_PRESETS: LocationPreset[] = [
  { city: 'Kota Kendari', province: 'Sulawesi Tenggara', latitude: -3.945, longitude: 122.4989, timezone: 'Asia/Makassar' },
  { city: 'Kota Makassar', province: 'Sulawesi Selatan', latitude: -5.1477, longitude: 119.4327, timezone: 'Asia/Makassar' },
  { city: 'Kota Palu', province: 'Sulawesi Tengah', latitude: -0.8917, longitude: 119.8707, timezone: 'Asia/Makassar' },
  { city: 'Kota Manado', province: 'Sulawesi Utara', latitude: 1.4748, longitude: 124.8421, timezone: 'Asia/Makassar' },
  { city: 'Kota Denpasar', province: 'Bali', latitude: -8.65, longitude: 115.2167, timezone: 'Asia/Makassar' },
  { city: 'DKI Jakarta', province: 'DKI Jakarta', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta' },
  { city: 'Kota Bandung', province: 'Jawa Barat', latitude: -6.9175, longitude: 107.6191, timezone: 'Asia/Jakarta' },
  { city: 'Kota Semarang', province: 'Jawa Tengah', latitude: -6.9667, longitude: 110.4167, timezone: 'Asia/Jakarta' },
  { city: 'Kota Yogyakarta', province: 'DI Yogyakarta', latitude: -7.7956, longitude: 110.3695, timezone: 'Asia/Jakarta' },
  { city: 'Kota Surabaya', province: 'Jawa Timur', latitude: -7.2575, longitude: 112.7521, timezone: 'Asia/Jakarta' },
  { city: 'Kota Medan', province: 'Sumatera Utara', latitude: 3.5952, longitude: 98.6722, timezone: 'Asia/Jakarta' },
  { city: 'Kota Padang', province: 'Sumatera Barat', latitude: -0.9471, longitude: 100.4172, timezone: 'Asia/Jakarta' },
  { city: 'Kota Palembang', province: 'Sumatera Selatan', latitude: -2.9761, longitude: 104.7754, timezone: 'Asia/Jakarta' },
  { city: 'Kota Banjarmasin', province: 'Kalimantan Selatan', latitude: -3.3186, longitude: 114.5944, timezone: 'Asia/Makassar' },
  { city: 'Kota Pontianak', province: 'Kalimantan Barat', latitude: -0.0263, longitude: 109.3425, timezone: 'Asia/Jakarta' },
  { city: 'Kota Balikpapan', province: 'Kalimantan Timur', latitude: -1.2379, longitude: 116.8529, timezone: 'Asia/Makassar' },
  { city: 'Kota Jayapura', province: 'Papua', latitude: -2.5337, longitude: 140.7181, timezone: 'Asia/Jayapura' },
  { city: 'Kota Ambon', province: 'Maluku', latitude: -3.6954, longitude: 128.1814, timezone: 'Asia/Jayapura' },
];
