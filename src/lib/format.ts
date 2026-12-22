import { DAY_NAMES, MONTH_NAMES, partsToISO, datePartsInTz } from './prayerTimes';
import type { AppState, FinanceTx, KhutbahSchedule, TaalimClass } from '../types';

export function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

export function uid(prefix: string) {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

export function todayISO(now = new Date(), tz?: string) {
  if (tz) return partsToISO(datePartsInTz(now, tz));
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function parseISODate(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function formatDateID(
  input: string | Date,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' },
) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [y, m, d] = input.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12));
    return new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' }).format(date);
  }
  const date = typeof input === 'string' ? new Date(input) : input;
  return new Intl.DateTimeFormat('id-ID', options).format(date);
}

export function formatDateShort(isoDate: string) {
  return formatDateID(isoDate, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateFullWithDay(isoDate: string) {
  return formatDateID(isoDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function dayNameFromISO(isoDate: string) {
  return DAY_NAMES[parseISODate(isoDate).getDay()];
}

export function datePartsForBadge(isoDate: string) {
  const d = parseISODate(isoDate);
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: MONTH_NAMES[d.getMonth()].slice(0, 3),
    year: d.getFullYear(),
    weekday: DAY_NAMES[d.getDay()],
  };
}

export function relativeDayLabel(isoDate: string, now = new Date()) {
  const target = parseISODate(isoDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  if (diff > 1 && diff < 7) return `${diff} hari lagi`;
  if (diff < 0) return `${Math.abs(diff)} hari lalu`;
  return formatDateShort(isoDate);
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('id-ID').format(Number.isFinite(value) ? value : 0);
}

export function formatCompactRupiah(value: number) {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${formatNumber(Number((abs / 1_000_000_000).toFixed(1)))} M`;
  if (abs >= 1_000_000) {
    const num = abs / 1_000_000;
    const formatted = num >= 100 ? formatNumber(Math.round(num)) : formatNumber(Number(num.toFixed(1)));
    return `${sign}Rp ${formatted} jt`;
  }
  if (abs >= 1_000) return `${sign}Rp ${formatNumber(Math.round(abs / 1_000))} rb`;
  return `${sign}Rp ${formatNumber(abs)}`;
}

export function formatUpdatedAt(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(d);
}

/* ---------- Keuangan ---------- */

export interface MonthlyFinance {
  key: string;
  label: string;
  year: number;
  income: number;
  expense: number;
  net: number;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  monthly: MonthlyFinance[];
  expenseByCategory: Array<{ category: string; amount: number; share: number }>;
  incomeByCategory: Array<{ category: string; amount: number; share: number }>;
  thisMonthIncome: number;
  thisMonthExpense: number;
  currentMonthLabel: string;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function sortFinances(list: FinanceTx[]) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export function getFinanceSummary(state: AppState, now = new Date()): FinanceSummary {
  const txs = state.finances;
  let totalIncome = 0;
  let totalExpense = 0;
  const incomeCats = new Map<string, number>();
  const expenseCats = new Map<string, number>();
  for (const tx of txs) {
    const amount = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalIncome += amount;
      incomeCats.set(tx.category || 'Lainnya', (incomeCats.get(tx.category || 'Lainnya') || 0) + amount);
    } else {
      totalExpense += amount;
      expenseCats.set(tx.category || 'Lainnya', (expenseCats.get(tx.category || 'Lainnya') || 0) + amount);
    }
  }

  const monthly: MonthlyFinance[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const key = `${year}-${String(month + 1).padStart(2, '0')}`;
    let income = 0;
    let expense = 0;
    for (const tx of txs) {
      if (!tx.date || !tx.date.startsWith(key)) continue;
      if (tx.type === 'income') income += Number(tx.amount) || 0;
      else expense += Number(tx.amount) || 0;
    }
    monthly.push({ key, label: SHORT_MONTHS[month], year, income, expense, net: income - expense });
  }

  const mapToArray = (map: Map<string, number>, total: number) =>
    [...map.entries()]
      .map(([category, amount]) => ({ category, amount, share: total > 0 ? (amount / total) * 100 : 0 }))
      .sort((a, b) => b.amount - a.amount);

  const current = monthly[monthly.length - 1];
  return {
    totalIncome,
    totalExpense,
    balance: (Number(state.settings.openingBalance) || 0) + totalIncome - totalExpense,
    monthly,
    expenseByCategory: mapToArray(expenseCats, totalExpense),
    incomeByCategory: mapToArray(incomeCats, totalIncome),
    thisMonthIncome: current?.income || 0,
    thisMonthExpense: current?.expense || 0,
    currentMonthLabel: `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`,
  };
}

/* ---------- Ta'lim ---------- */

export interface TaalimOccurrence {
  item: TaalimClass;
  start: Date;
  end: Date;
  ongoing: boolean;
}

function timeOnDate(base: Date, hhmm: string) {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  const d = new Date(base);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

export function getUpcomingTaalim(list: TaalimClass[], now = new Date()): TaalimOccurrence[] {
  const result: TaalimOccurrence[] = [];
  for (const item of list) {
    if (item.active === false) continue;
    const day = ((Number(item.day) % 7) + 7) % 7;
    const startToday = timeOnDate(now, item.startTime);
    const endToday = timeOnDate(now, item.endTime || item.startTime);
    let diff = (day - now.getDay() + 7) % 7;
    if (diff === 0) {
      if (endToday > now) {
        if (startToday <= now) {
          result.push({ item, start: startToday, end: endToday, ongoing: true });
          continue;
        }
      } else {
        diff = 7;
      }
    }
    const start = new Date(now);
    start.setDate(now.getDate() + diff);
    const end = new Date(start);
    const [eh, em] = (item.endTime || item.startTime || '00:00').split(':').map(Number);
    end.setHours(eh || 0, em || 0, 0, 0);
    result.push({ item, start, end, ongoing: false });
  }
  return result.sort((a, b) => a.start.getTime() - b.start.getTime() || a.item.title.localeCompare(b.item.title));
}

export function taalimDayLabel(occ: TaalimOccurrence, now = new Date()) {
  if (occ.ongoing) return 'Sedang berlangsung';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(occ.start.getFullYear(), occ.start.getMonth(), occ.start.getDate());
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  return `${DAY_NAMES[occ.start.getDay()]}, ${formatDateID(occ.start, { day: 'numeric', month: 'short' })}`;
}

/* ---------- Khutbah ---------- */

export function getUpcomingKhutbah(list: KhutbahSchedule[], now = new Date()): KhutbahSchedule[] {
  const today = todayISO(now);
  return [...list].filter((k) => k.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

export function getPastKhutbah(list: KhutbahSchedule[], now = new Date()): KhutbahSchedule[] {
  const today = todayISO(now);
  return [...list].filter((k) => k.date < today).sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- Pengumuman ---------- */

export function sortAnnouncements<T extends { date: string; important?: boolean }>(list: T[]) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return Number(Boolean(b.important)) - Number(Boolean(a.important));
  });
}
