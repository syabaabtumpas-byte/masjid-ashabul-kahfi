import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DIST_DIR = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) > 0 ? Number(process.env.PORT) : 8787;
const HOST = process.env.HOST || '127.0.0.1';

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
};
const dateInMonth = (offset, day) => {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0).getDate();
  return new Date(now.getFullYear(), now.getMonth() + offset, Math.min(day, last), 12, 0, 0);
};
const uid = (prefix) => `${prefix}-${crypto.randomBytes(4).toString('hex')}`;

function upcomingFridays(count) {
  const out = [];
  let d = new Date();
  d.setHours(12, 0, 0, 0);
  while (d.getDay() !== 5) d = addDays(d, 1);
  for (let i = 0; i < count; i += 1) out.push(iso(addDays(d, i * 7)));
  return out;
}

function buildSeed() {
  const now = new Date();
  const today = iso(now);

  const finances = [];
  let seq = 1;
  const addTx = (dateObj, type, category, description, amount) => {
    if (iso(dateObj) > today) return;
    finances.push({
      id: `f-seed-${seq++}`,
      date: iso(dateObj),
      type,
      category,
      description,
      amount,
      createdAt: new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 0, 1, 0).toISOString(),
    });
  };

  const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  for (let offset = -5; offset <= 0; offset += 1) {
    const idx = ((now.getMonth() + offset) % 12 + 12) % 12;
    const name = monthNames[idx];
    const wave = (offset + 5) % 3;
    addTx(dateInMonth(offset, 4), 'income', 'Infaq Jumat', `Infaq kotak amal Jumat — pekan 1 ${name}`, 1350000 + wave * 110000);
    addTx(dateInMonth(offset, 11), 'income', 'Infaq Jumat', `Infaq kotak amal Jumat — pekan 2 ${name}`, 1420000 + wave * 95000);
    addTx(dateInMonth(offset, 18), 'income', 'Infaq Jumat', `Infaq kotak amal Jumat — pekan 3 ${name}`, 1280000 + wave * 125000);
    addTx(dateInMonth(offset, 25), 'income', 'Infaq Jumat', `Infaq kotak amal Jumat — pekan 4 ${name}`, 1510000 + wave * 80000);
    addTx(dateInMonth(offset, 14), 'income', 'Donasi Pembangunan', `Donasi pembangunan & pemeliharaan masjid — ${name}`, 2500000 + wave * 300000);
    addTx(dateInMonth(offset, 22), 'income', 'Zakat & Sedekah', `Penyaluran zakat, sedekah, dan donasi jamaah — ${name}`, 1750000 + wave * 120000);

    addTx(dateInMonth(offset, 6), 'expense', 'Kebersihan & Operasional', `Operasional, kebersihan, dan perlengkapan masjid — ${name}`, 890000 + wave * 45000);
    addTx(dateInMonth(offset, 12), 'expense', 'Listrik & Air', `Pembayaran listrik dan air — ${name}`, 1280000 + wave * 70000);
    addTx(dateInMonth(offset, 20), 'expense', 'Kegiatan & Konsumsi', `Konsumsi kajian rutin dan kegiatan jamaah — ${name}`, 780000 + wave * 60000);
    addTx(dateInMonth(offset, 26), 'expense', 'Honor & Pendidikan', `Honor marbot, imam, dan guru TPQ — ${name}`, 2400000);
    addTx(dateInMonth(offset, 28), 'expense', 'Sosial & Kemanusiaan', `Santunan dhuafa dan paket sembako — ${name}`, 1250000 + wave * 50000);
  }
  finances.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const taalim = [
    {
      id: 't-seed-1',
      title: "Kajian Tafsir Al-Qur'an",
      ustadz: 'Ust. Ahmad Fauzan, Lc.',
      day: 1,
      startTime: '19:30',
      endTime: '21:00',
      frequency: 'Setiap Senin',
      location: 'Ruang Utama Masjid',
      topic: "Tafsir Surah Al-Fatihah & Al-Baqarah",
      description: 'Menyelami makna dan pelajaran hidup dari ayat-ayat Al-Qur’an. Terbuka untuk seluruh jamaah, ikhwan dan akhwat.',
      active: true,
    },
    {
      id: 't-seed-2',
      title: 'Kajian Fiqih Ibadah',
      ustadz: 'Ust. Muh. Ikram, S.Pd.I.',
      day: 3,
      startTime: '16:00',
      endTime: '17:30',
      frequency: 'Setiap Rabu',
      location: 'Aula Masjid',
      topic: 'Fikih Shalat, Puasa & Muamalah',
      description: 'Memahami tata cara ibadah sesuai tuntunan Nabi shallallahu ‘alaihi wa sallam dengan bahasa yang mudah.',
      active: true,
    },
    {
      id: 't-seed-3',
      title: 'Tahsin & Tahfizh Dewasa',
      ustadz: 'Ustadzah Nur Aisyah, S.Ag.',
      day: 6,
      startTime: '08:00',
      endTime: '10:00',
      frequency: 'Setiap Sabtu',
      location: 'Ruang Belajar TPQ',
      topic: 'Perbaikan Bacaan & Hafalan Juz 30',
      description: 'Kelas kecil untuk memperbaiki makhraj, tajwid, dan menjaga hafalan. Pendaftaran melalui sekretariat masjid.',
      active: true,
    },
    {
      id: 't-seed-4',
      title: 'Kajian Ahad Pagi',
      ustadz: 'KH. Muhammad Syakir, Lc.',
      day: 0,
      startTime: '06:30',
      endTime: '08:00',
      frequency: 'Setiap Ahad',
      location: 'Ruang Utama Masjid',
      topic: 'Tazkiyatun Nafs & Akhlak',
      description: 'Kajian umum untuk keluarga: menata hati, memperbaiki akhlak, dan mempererat ukhuwah antarjamaah.',
      active: true,
    },
    {
      id: 't-seed-5',
      title: 'Kajian Muslimah',
      ustadz: 'Ustadzah Nur Aisyah, S.Ag.',
      day: 0,
      startTime: '09:30',
      endTime: '11:00',
      frequency: 'Setiap Ahad',
      location: 'Aula Masjid',
      topic: 'Fikih Wanita & Parenting Islami',
      description: 'Ruang belajar khusus muslimah bersama anak. Dilengkapi area bermain anak selama kajian berlangsung.',
      active: true,
    },
  ];

  const khutbahNames = [
    { khatib: 'Ust. Ahmad Fauzan, Lc.', theme: 'Takwa: Jalan Keluar dari Setiap Kesulitan', imam: 'Ust. Ahmad Fauzan, Lc.', muadzin: 'Sdr. Fajar Ramadhan' },
    { khatib: 'KH. Muhammad Syakir, Lc.', theme: 'Menjaga Persaudaraan di Tengah Perbedaan', imam: 'Ust. Muh. Ikram, S.Pd.I.', muadzin: 'Sdr. Rizky Pratama' },
    { khatib: 'Ust. Dr. Hasan Basri, M.A.', theme: 'Keutamaan Menuntut Ilmu dalam Islam', imam: 'Ust. Ahmad Fauzan, Lc.', muadzin: 'Sdr. Fajar Ramadhan' },
    { khatib: 'Ust. Abdul Rahman, S.Pd.I.', theme: 'Membangun Keluarga Sakinah', imam: 'Ust. Abdul Rahman, S.Pd.I.', muadzin: 'Sdr. Rizky Pratama' },
    { khatib: 'Ust. Muh. Ikram, S.Pd.I.', theme: 'Sedekah dan Kepedulian Sosial', imam: 'Ust. Muh. Ikram, S.Pd.I.', muadzin: 'Sdr. Fajar Ramadhan' },
  ];
  const khutbah = upcomingFridays(khutbahNames.length).map((date, i) => ({
    id: `k-seed-${i + 1}`,
    date,
    ...khutbahNames[i],
  }));

  const announcements = [
    {
      id: 'a-seed-1',
      title: 'Pendaftaran Santri TPQ Semester Baru Dibuka',
      body: 'Pendaftaran santri baru Taman Pendidikan Al-Qur’an dibuka untuk anak usia 5–12 tahun. Kelas tersedia setiap Senin–Kamis pukul 16.00–17.30 WITA. Formulir dapat diambil di sekretariat masjid. Kuota terbatas, segera daftarkan putra-putri Anda.',
      date: iso(addDays(now, -1)),
      category: 'Pendidikan',
      important: true,
    },
    {
      id: 'a-seed-2',
      title: 'Kerja Bakti Bersih Masjid Akhir Pekan Ini',
      body: 'Mari bersama membersihkan ruang utama, karpet, dan halaman masjid pada hari Sabtu pukul 07.00 WITA. Peralatan kebersihan disediakan pengurus. Konsumsi ringan disiapkan bagi seluruh relawan.',
      date: iso(addDays(now, -3)),
      category: 'Kegiatan',
      important: false,
    },
    {
      id: 'a-seed-3',
      title: 'Laporan Keuangan Bulanan Telah Dipublikasikan',
      body: 'Laporan penerimaan dan pengeluaran kas masjid bulan ini telah diperbarui dan dapat dilihat melalui halaman Laporan Keuangan. Transparansi dan amanah adalah komitmen pengurus dalam mengelola titipan jamaah.',
      date: iso(addDays(now, -5)),
      category: 'Pengumuman',
      important: false,
    },
    {
      id: 'a-seed-4',
      title: 'Bakti Sosial untuk Dhuafa & Anak Yatim',
      body: 'Pengurus masjid akan menyalurkan paket sembako dan santunan pendidikan kepada keluarga dhuafa di sekitar masjid. Calon penerima dapat mengajukan data melalui sekretariat atau menghubungi nomor WhatsApp resmi masjid.',
      date: iso(addDays(now, -8)),
      category: 'Sosial',
      important: false,
    },
  ];

  return {
    settings: {
      mosqueName: 'Masjid Ashabul Kahfi',
      shortName: 'Ashabul Kahfi',
      tagline: 'Makmur dalam Iman, Guyub dalam Kebaikan',
      city: 'Kota Kendari',
      province: 'Sulawesi Tenggara',
      address: 'Jl. Masjid Raya No. 10, Kota Kendari',
      phone: '(0401) 123-456',
      whatsapp: '0812-3456-7890',
      latitude: -3.945,
      longitude: 122.4989,
      timezone: 'Asia/Makassar',
      prayerOffsets: { subuh: 2, dzuhur: 2, ashar: 2, maghrib: 2, isya: 2 },
      hijriOffsetDays: 0,
      runningText:
        'Selamat datang di Masjid Ashabul Kahfi  •  Mari lengkapi shalat berjamaah di masjid  •  Salurkan infaq terbaik Anda melalui kotak amal atau rekening resmi masjid  •  Ikuti kajian rutin pekanan yang terbuka untuk seluruh jamaah',
      logoUrl: '/images/logo-masjid.png?v=1',
      heroImageUrl: '/images/hero-masjid.jpg?v=2',
      kajianPosterUrl: '',
      qrisImageUrl: '',
      theme: 'navy',
      openingBalance: 15500000,
      bankAccounts: [
        { bank: 'Bank Syariah Indonesia', number: '7123 4567 8901', holder: 'Masjid Ashabul Kahfi' },
        { bank: 'Bank Mandiri', number: '123 000 4567 8901', holder: 'Masjid Ashabul Kahfi' },
      ],
    },
    finances,
    taalim,
    khutbah,
    announcements,
    updatedAt: now.toISOString(),
  };
}

function hashPin(pin, salt) {
  return crypto.scryptSync(String(pin), salt, 32).toString('hex');
}

function createDb() {
  const salt = crypto.randomBytes(16).toString('hex');
  const defaultPin = process.env.ADMIN_PIN || '123456';
  return {
    auth: { pinSalt: salt, pinHash: hashPin(defaultPin, salt) },
    secret: crypto.randomBytes(32).toString('hex'),
    state: buildSeed(),
  };
}

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      if (parsed && parsed.state && parsed.state.settings) return parsed;
    }
  } catch (error) {
    console.error('Gagal membaca database, membuat data baru:', error.message);
  }
  return createDb();
}

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
let db = loadDb();

function persist() {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}
if (!fs.existsSync(DB_FILE)) persist();

function signToken() {
  const payload = Buffer.from(JSON.stringify({ role: 'pengurus', exp: Date.now() + 12 * 60 * 60 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', db.secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', db.secret).update(payload).digest('base64url');
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.role === 'pengurus' && data.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!verifyToken(token)) return res.status(401).json({ error: 'Sesi berakhir. Silakan masuk kembali.' });
  return next();
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '12mb' }));

const loginAttempts = new Map();
app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'local';
  const entry = loginAttempts.get(ip);
  if (entry && entry.count >= 6 && Date.now() < entry.resetAt) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi dalam satu menit.' });
  }
  const pin = String(req.body?.pin || '').trim();
  const candidate = hashPin(pin, db.auth.pinSalt);
  const expected = db.auth.pinHash;
  const ok = candidate.length === expected.length && crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(expected));
  if (!ok) {
    const next = entry && Date.now() < entry.resetAt ? { ...entry, count: entry.count + 1 } : { count: 1, resetAt: Date.now() + 60000 };
    loginAttempts.set(ip, next);
    return res.status(401).json({ error: 'PIN pengurus tidak sesuai.' });
  }
  loginAttempts.delete(ip);
  return res.json({ token: signToken() });
});

app.post('/api/admin/pin', requireAuth, (req, res) => {
  const currentPin = String(req.body?.currentPin || '');
  const newPin = String(req.body?.newPin || '');
  if (!/^\d{4,10}$/.test(newPin)) return res.status(400).json({ error: 'PIN baru harus berupa 4–10 angka.' });
  const candidate = hashPin(currentPin, db.auth.pinSalt);
  const ok = candidate.length === db.auth.pinHash.length && crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(db.auth.pinHash));
  if (!ok) return res.status(400).json({ error: 'PIN saat ini tidak sesuai.' });
  const salt = crypto.randomBytes(16).toString('hex');
  db.auth = { pinSalt: salt, pinHash: hashPin(newPin, salt) };
  persist();
  return res.json({ ok: true });
});

const IMAGE_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const MAX_UPLOAD_BYTES = 750 * 1024;

app.post('/api/uploads', requireAuth, (req, res) => {
  const raw = String(req.body?.dataUrl || '');
  const match = raw.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return res.status(400).json({ error: 'Format gambar harus PNG, JPG, atau WEBP.' });
  const mime = match[1];
  const ext = IMAGE_TYPES[mime];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return res.status(400).json({ error: 'Berkas gambar kosong.' });
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return res.status(413).json({ error: 'Ukuran gambar terlalu besar. Gunakan gambar yang lebih kecil.' });
  }
  const isPng = mime === 'image/png' && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpg = mime === 'image/jpeg' && buffer[0] === 0xff && buffer[1] === 0xd8;
  const isWebp = mime === 'image/webp' && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  if (!isPng && !isJpg && !isWebp) return res.status(400).json({ error: 'Isi berkas bukan gambar yang valid.' });
  const filename = `${crypto.randomBytes(8).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return res.json({ url: `/api/uploads/${filename}` });
});

app.get('/api/uploads/:file', (req, res) => {
  const file = req.params.file;
  if (!/^[a-f0-9]{16}\.(png|jpg|webp)$/.test(file)) {
    return res.status(404).json({ error: 'Gambar tidak ditemukan.' });
  }
  const filePath = path.join(UPLOADS_DIR, file);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Gambar tidak ditemukan.' });
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  return res.sendFile(filePath);
});

app.get('/api/state', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ state: db.state });
});

app.put('/api/state', requireAuth, (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || !body.settings || typeof body.settings !== 'object') {
    return res.status(400).json({ error: 'Data tidak lengkap.' });
  }
  const current = db.state;
  const settings = { ...current.settings, ...body.settings };
  if (!settings.mosqueName || String(settings.mosqueName).trim().length < 2) {
    return res.status(400).json({ error: 'Nama masjid wajib diisi.' });
  }
  if (!Array.isArray(body.finances) || !Array.isArray(body.taalim) || !Array.isArray(body.khutbah) || !Array.isArray(body.announcements)) {
    return res.status(400).json({ error: 'Struktur data tidak sesuai.' });
  }
  if (body.finances.length > 5000 || body.taalim.length > 500 || body.khutbah.length > 1000 || body.announcements.length > 500) {
    return res.status(400).json({ error: 'Jumlah data melebihi batas.' });
  }
  const clean = (arr) => arr.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
  db.state = {
    settings,
    finances: clean(body.finances),
    taalim: clean(body.taalim),
    khutbah: clean(body.khutbah),
    announcements: clean(body.announcements),
    updatedAt: new Date().toISOString(),
  };
  persist();
  return res.json({ state: db.state });
});

app.get('/api/health', (_req, res) => res.json({ ok: true, waktu: new Date().toISOString() }));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Ukuran data terlalu besar. Gunakan gambar yang lebih kecil.' });
  return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

app.listen(PORT, HOST, () => {
  const shownHost = HOST === '0.0.0.0' || HOST === '::' ? '127.0.0.1' : HOST;
  console.log(`Server aplikasi masjid berjalan di http://${shownHost}:${PORT} (host: ${HOST})`);
});
