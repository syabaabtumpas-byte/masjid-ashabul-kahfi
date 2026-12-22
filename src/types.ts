export type PrayerName = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

export type ThemeName = 'emerald' | 'navy' | 'maroon' | 'teal';

export interface BankAccount {
  bank: string;
  number: string;
  holder: string;
}

export interface Settings {
  mosqueName: string;
  shortName: string;
  tagline: string;
  city: string;
  province: string;
  address: string;
  phone: string;
  whatsapp: string;
  latitude: number;
  longitude: number;
  timezone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
  prayerOffsets: Record<PrayerName, number>;
  hijriOffsetDays: number;
  runningText: string;
  logoUrl: string;
  heroImageUrl: string;
  kajianPosterUrl?: string;
  qrisImageUrl?: string;
  theme: ThemeName;
  openingBalance: number;
  bankAccounts: BankAccount[];
}

export interface FinanceTx {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  createdAt: string;
}

export interface TaalimClass {
  id: string;
  title: string;
  ustadz: string;
  day: number;
  startTime: string;
  endTime: string;
  frequency: string;
  location: string;
  topic: string;
  description: string;
  posterUrl?: string;
  active: boolean;
}

export interface KhutbahSchedule {
  id: string;
  date: string;
  khatib: string;
  imam: string;
  muadzin: string;
  theme: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
  category: string;
  important: boolean;
}

export interface AppState {
  settings: Settings;
  finances: FinanceTx[];
  taalim: TaalimClass[];
  khutbah: KhutbahSchedule[];
  announcements: Announcement[];
  updatedAt: string;
}
