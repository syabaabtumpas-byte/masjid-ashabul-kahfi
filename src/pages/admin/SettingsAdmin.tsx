import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Building2, Check, Clock3, Image as ImageIcon, Info, KeyRound, Landmark, LoaderCircle, MapPin,
  Megaphone, Palette, Plus, RotateCcw, Save, ShieldCheck, Trash2, Upload,
} from 'lucide-react';
import type { PrayerName, Settings } from '../../types';
import {
  LOCATION_PRESETS, PRAYER_LABEL, PRAYER_ORDER, TZ_LABEL, datePartsInTz, getSyuruqTime, scheduleForDay, weekdayOf,
} from '../../lib/prayerTimes';
import { cn, formatDateID, formatRupiah } from '../../lib/format';
import { useNow } from '../../lib/hooks';
import { changeAdminPin } from '../../lib/api';
import { assetUrl } from '../../lib/url';
import { BrandMark } from '../../components/Brand';
import { AdminPageHead, Field, type AdminTabProps } from '../../components/admin';

/* ------------------------------------------------------------------ */
/*  Utilitas gambar                                                    */
/* ------------------------------------------------------------------ */

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak dapat diproses. Coba berkas lain.'));
    img.src = src;
  });
}

async function processImage(
  file: File,
  options: { maxLength: number; maxDim: number; preserveAlpha: boolean },
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format gambar harus PNG, JPG, atau WEBP.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran berkas maksimal 12 MB.');
  }
  const original = await readFileAsDataUrl(file);
  if (original.length <= options.maxLength) return original;

  const img = await loadImage(original);
  const scale = Math.min(1, options.maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  if (!options.preserveAlpha) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  let result = options.preserveAlpha
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', 0.86);

  if (result.length > options.maxLength && options.preserveAlpha) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    result = canvas.toDataURL('image/jpeg', 0.86);
  }
  if (result.length > options.maxLength) result = canvas.toDataURL('image/jpeg', 0.76);
  if (result.length > options.maxLength) result = canvas.toDataURL('image/jpeg', 0.64);
  if (result.length > options.maxLength) {
    throw new Error('Gambar terlalu besar setelah dikompresi. Gunakan gambar lain yang lebih sederhana.');
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Identitas & Tampilan                                               */
/* ------------------------------------------------------------------ */

const THEME_OPTIONS: Array<{ id: Settings['theme']; name: string; desc: string; colors: [string, string, string] }> = [
  { id: 'navy', name: 'Biru Royal', desc: 'Biru logo & emas', colors: ['#0b318f', '#d99a16', '#fdfbf6'] },
  { id: 'emerald', name: 'Zamrud', desc: 'Hijau tua & emas', colors: ['#0b3b35', '#c39a4f', '#f7f2e8'] },
  { id: 'maroon', name: 'Marun', desc: 'Merah tua & krem', colors: ['#551c25', '#d4ad63', '#f8f1e7'] },
  { id: 'teal', name: 'Toska', desc: 'Toska & kuning muda', colors: ['#0c4a4a', '#e0b45f', '#f3f4ec'] },
];

export function IdentitySettings({ state, commit, saving, notify }: AdminTabProps) {
  const [form, setForm] = useState<Settings>(state.settings);
  const [logoBusy, setLogoBusy] = useState(false);
  const [heroBusy, setHeroBusy] = useState(false);

  useEffect(() => {
    setForm(state.settings);
  }, [state.settings]);

  const dirty = JSON.stringify(form) !== JSON.stringify(state.settings);

  const handleLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setLogoBusy(true);
    try {
      const dataUrl = await processImage(file, { maxLength: 800_000, maxDim: 640, preserveAlpha: true });
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Logo gagal diunggah.');
    } finally {
      setLogoBusy(false);
    }
  };

  const handleHero = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setHeroBusy(true);
    try {
      const dataUrl = await processImage(file, { maxLength: 1_800_000, maxDim: 1600, preserveAlpha: false });
      setForm((prev) => ({ ...prev, heroImageUrl: dataUrl }));
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gambar utama gagal diunggah.');
    } finally {
      setHeroBusy(false);
    }
  };

  const updateBank = (index: number, key: 'bank' | 'number' | 'holder', value: string) => {
    setForm((prev) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.map((b, i) => (i === index ? { ...b, [key]: value } : b)),
    }));
  };

  const addBank = () => {
    setForm((prev) => ({
      ...prev,
      bankAccounts: [...prev.bankAccounts, { bank: '', number: '', holder: '' }],
    }));
  };

  const removeBank = (index: number) => {
    setForm((prev) => ({ ...prev, bankAccounts: prev.bankAccounts.filter((_, i) => i !== index) }));
  };

  const save = async () => {
    if (form.mosqueName.trim().length < 2) {
      notify('error', 'Nama masjid minimal 2 karakter.');
      return;
    }
    if (!form.city.trim()) {
      notify('error', 'Nama kota wajib diisi.');
      return;
    }
    const banks = form.bankAccounts
      .filter((b) => b.bank.trim() || b.number.trim() || b.holder.trim())
      .map((b) => ({ bank: b.bank.trim(), number: b.number.trim(), holder: b.holder.trim() }));
    if (banks.some((b) => !b.bank || !b.number)) {
      notify('error', 'Lengkapi nama bank dan nomor rekening, atau hapus baris yang kosong.');
      return;
    }

    const nextSettings: Settings = {
      ...form,
      mosqueName: form.mosqueName.trim(),
      shortName: form.shortName.trim() || form.mosqueName.trim(),
      tagline: form.tagline.trim(),
      city: form.city.trim(),
      province: form.province.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim(),
      runningText: form.runningText.trim(),
      openingBalance: Math.max(0, Number(form.openingBalance) || 0),
      bankAccounts: banks,
    };

    const ok = await commit((draft) => ({ ...draft, settings: nextSettings }), 'Identitas masjid berhasil disimpan.');
    if (ok) setForm(nextSettings);
  };

  return (
    <>
      <AdminPageHead
        title="Identitas & Tampilan Masjid"
        desc="Atur nama, logo, gambar utama, warna, kontak, rekening infaq, dan teks berjalan."
      />

      <div className="settings-layout">
        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><Building2 size={20} /></span>
            <div>
              <h2>Profil Masjid</h2>
              <p>Informasi ini tampil di header, footer, halaman publik, dan layar TV.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Nama Masjid" required>
              <input type="text" value={form.mosqueName} onChange={(e) => setForm({ ...form, mosqueName: e.target.value })} placeholder="Contoh: Masjid Ashabul Kahfi" />
            </Field>
            <Field label="Nama Singkat" hint="Dipakai di sidebar panel pengurus.">
              <input type="text" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder="Ashabul Kahfi" />
            </Field>
            <Field label="Slogan / Tagline" className="field--full">
              <input type="text" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Makmur dalam Iman, Guyub dalam Kebaikan" />
            </Field>
            <Field label="Kota / Kabupaten" required>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Kota Kendari" />
            </Field>
            <Field label="Provinsi">
              <input type="text" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} placeholder="Sulawesi Tenggara" />
            </Field>
            <Field label="Alamat Lengkap" className="field--full">
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Jl. Masjid Raya No. 10" />
            </Field>
            <Field label="Nomor Telepon">
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(0401) 123-456" />
            </Field>
            <Field label="Nomor WhatsApp">
              <input type="text" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="0812-3456-7890" />
            </Field>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><ImageIcon size={20} /></span>
            <div>
              <h2>Logo &amp; Gambar Utama</h2>
              <p>Gunakan logo resmi masjid beresolusi baik. Gambar akan dikompresi otomatis agar portal tetap cepat.</p>
            </div>
          </div>
          <div className="image-upload-grid">
            <div className="image-upload-card">
              <div className="image-upload-card__preview image-upload-card__preview--logo">
                <BrandMark settings={{ logoUrl: form.logoUrl, mosqueName: form.mosqueName }} size="xl" />
              </div>
              <div className="image-upload-card__body">
                <strong>Logo Masjid</strong>
                <p>Format PNG (disarankan transparan), JPG, atau WEBP. Maksimal 12 MB sebelum dikompresi.</p>
                <div className="image-upload-card__actions">
                  <label className="btn btn--outline btn--sm">
                    {logoBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                    {logoBusy ? 'Memproses…' : form.logoUrl ? 'Ganti Logo' : 'Unggah Logo'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void handleLogo(e)} hidden disabled={logoBusy} />
                  </label>
                  {form.logoUrl && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => setForm({ ...form, logoUrl: '' })}>
                      <Trash2 size={15} /> Hapus Logo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="image-upload-card image-upload-card--hero">
              <div className="image-upload-card__preview image-upload-card__preview--hero">
                <img src={assetUrl(form.heroImageUrl || '/images/hero-masjid.jpg?v=2')} alt="Pratinjau gambar utama" />
              </div>
              <div className="image-upload-card__body">
                <strong>Gambar Utama Beranda</strong>
                <p>Tampil dalam bingkai lengkung di bagian atas beranda. Disarankan gambar potret atau persegi.</p>
                <div className="image-upload-card__actions">
                  <label className="btn btn--outline btn--sm">
                    {heroBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                    {heroBusy ? 'Memproses…' : 'Unggah Gambar'}
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => void handleHero(e)} hidden disabled={heroBusy} />
                  </label>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => setForm({ ...form, heroImageUrl: '/images/hero-masjid.jpg?v=2' })}>
                    <RotateCcw size={15} /> Ilustrasi Bawaan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><Palette size={20} /></span>
            <div>
              <h2>Warna Tampilan</h2>
              <p>Pilih palet yang paling dekat dengan warna logo masjid. Perubahan tampil setelah disimpan.</p>
            </div>
          </div>
          <div className="theme-options">
            {THEME_OPTIONS.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={cn('theme-option', form.theme === theme.id && 'is-active')}
                onClick={() => setForm({ ...form, theme: theme.id })}
                aria-pressed={form.theme === theme.id}
              >
                <span className="theme-option__swatches">
                  {theme.colors.map((color) => <i key={color} style={{ background: color }} />)}
                </span>
                <span className="theme-option__text">
                  <strong>{theme.name}</strong>
                  <small>{theme.desc}</small>
                </span>
                {form.theme === theme.id && <span className="theme-option__check"><Check size={14} /></span>}
              </button>
            ))}
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><Megaphone size={20} /></span>
            <div>
              <h2>Teks Berjalan &amp; Rekening Infaq</h2>
              <p>Teks berjalan tampil di bagian atas portal dan bawah layar TV.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Teks Berjalan (Running Text)" className="field--full" hint="Pisahkan setiap pesan dengan tanda • agar mudah dibaca.">
              <textarea rows={3} value={form.runningText} onChange={(e) => setForm({ ...form, runningText: e.target.value })} placeholder="Selamat datang di masjid kami • Mari sholat berjamaah • Salurkan infaq Anda" />
            </Field>
            <Field label="Saldo Awal Kas Masjid" className="field--full" hint={`Saldo sebelum transaksi pada buku kas dicatat. Saldo saat ini: ${formatRupiah((Number(state.settings.openingBalance) || 0) + state.finances.reduce((sum, tx) => sum + (tx.type === 'income' ? tx.amount : -tx.amount), 0))}`}>
              <div className="input-prefix">
                <span>Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.openingBalance ? new Intl.NumberFormat('id-ID').format(form.openingBalance) : '0'}
                  onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })}
                />
              </div>
            </Field>
          </div>

          <div className="bank-editor">
            <div className="bank-editor__head">
              <div>
                <strong><Landmark size={16} /> Rekening Resmi Infaq</strong>
                <small>Tampil di footer portal. Kosongkan daftar jika belum ada rekening resmi.</small>
              </div>
              <button type="button" className="btn btn--outline btn--sm" onClick={addBank}>
                <Plus size={15} /> Tambah Rekening
              </button>
            </div>
            {form.bankAccounts.length === 0 && (
              <p className="muted-text">Belum ada rekening. Klik “Tambah Rekening” untuk menambahkan.</p>
            )}
            {form.bankAccounts.map((bank, idx) => (
              <div className="bank-row" key={idx}>
                <input type="text" value={bank.bank} onChange={(e) => updateBank(idx, 'bank', e.target.value)} placeholder="Nama bank" aria-label={`Nama bank ${idx + 1}`} />
                <input type="text" value={bank.number} onChange={(e) => updateBank(idx, 'number', e.target.value)} placeholder="Nomor rekening" aria-label={`Nomor rekening ${idx + 1}`} />
                <input type="text" value={bank.holder} onChange={(e) => updateBank(idx, 'holder', e.target.value)} placeholder="Atas nama" aria-label={`Atas nama rekening ${idx + 1}`} />
                <button type="button" className="icon-btn icon-btn--danger" onClick={() => removeBank(idx)} aria-label={`Hapus rekening ${idx + 1}`} title="Hapus rekening">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="settings-savebar">
        <span>{dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan sudah tersimpan.'}</span>
        <div>
          <button type="button" className="btn btn--outline" disabled={!dirty || saving} onClick={() => setForm(state.settings)}>
            Batalkan
          </button>
          <button type="button" className="btn btn--primary" disabled={!dirty || saving || logoBusy || heroBusy} onClick={() => void save()}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} Simpan Perubahan
          </button>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Jadwal Sholat & Lokasi                                             */
/* ------------------------------------------------------------------ */

interface PrayerForm {
  city: string;
  province: string;
  latitude: number;
  longitude: number;
  timezone: Settings['timezone'];
  prayerOffsets: Record<PrayerName, number>;
  hijriOffsetDays: number;
}

const pickPrayerForm = (s: Settings): PrayerForm => ({
  city: s.city,
  province: s.province,
  latitude: s.latitude,
  longitude: s.longitude,
  timezone: s.timezone,
  prayerOffsets: { ...s.prayerOffsets },
  hijriOffsetDays: s.hijriOffsetDays || 0,
});

export function PrayerSettings({ state, commit, saving, notify }: AdminTabProps) {
  const [form, setForm] = useState<PrayerForm>(() => pickPrayerForm(state.settings));
  const [presetIndex, setPresetIndex] = useState('');
  const now = useNow(60000);

  useEffect(() => {
    setForm(pickPrayerForm(state.settings));
    setPresetIndex('');
  }, [state.settings]);

  const dirty = JSON.stringify(form) !== JSON.stringify(pickPrayerForm(state.settings));

  const previewSettings: Settings = {
    ...state.settings,
    ...form,
    latitude: Number(form.latitude),
    longitude: Number(form.longitude),
    prayerOffsets: form.prayerOffsets,
    hijriOffsetDays: Number(form.hijriOffsetDays) || 0,
  };

  const coordsValid =
    Number.isFinite(previewSettings.latitude) &&
    Number.isFinite(previewSettings.longitude) &&
    Math.abs(previewSettings.latitude) <= 90 &&
    Math.abs(previewSettings.longitude) <= 180;

  const parts = datePartsInTz(now, form.timezone);
  const schedule = coordsValid ? scheduleForDay(previewSettings, parts) : null;
  const syuruq = coordsValid ? getSyuruqTime(previewSettings, parts) : '--:--';
  const weekday = weekdayOf(parts.year, parts.month, parts.day);
  const tzLabel = TZ_LABEL[form.timezone] || 'WITA';

  const applyPreset = (value: string) => {
    setPresetIndex(value);
    if (value === '') return;
    const preset = LOCATION_PRESETS[Number(value)];
    if (!preset) return;
    setForm((prev) => ({
      ...prev,
      city: preset.city,
      province: preset.province,
      latitude: preset.latitude,
      longitude: preset.longitude,
      timezone: preset.timezone,
    }));
  };

  const setOffset = (name: PrayerName, value: string) => {
    const num = value === '' ? 0 : Number(value);
    setForm((prev) => ({
      ...prev,
      prayerOffsets: { ...prev.prayerOffsets, [name]: Number.isFinite(num) ? num : 0 },
    }));
  };

  const save = async () => {
    if (!form.city.trim() || !form.province.trim()) {
      notify('error', 'Nama kota dan provinsi wajib diisi.');
      return;
    }
    if (!Number.isFinite(Number(form.latitude)) || Math.abs(Number(form.latitude)) > 90) {
      notify('error', 'Lintang (latitude) harus berada antara -90 sampai 90.');
      return;
    }
    if (!Number.isFinite(Number(form.longitude)) || Math.abs(Number(form.longitude)) > 180) {
      notify('error', 'Bujur (longitude) harus berada antara -180 sampai 180.');
      return;
    }
    for (const name of PRAYER_ORDER) {
      const v = Number(form.prayerOffsets[name]);
      if (!Number.isFinite(v) || v < -10 || v > 15) {
        notify('error', `Koreksi ${PRAYER_LABEL[name]} harus antara -10 sampai +15 menit.`);
        return;
      }
    }
    const hijri = Number(form.hijriOffsetDays);
    if (!Number.isFinite(hijri) || hijri < -2 || hijri > 2) {
      notify('error', 'Koreksi tanggal Hijriah harus antara -2 sampai +2 hari.');
      return;
    }

    const next: PrayerForm = {
      city: form.city.trim(),
      province: form.province.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      timezone: form.timezone,
      prayerOffsets: { ...form.prayerOffsets },
      hijriOffsetDays: Math.round(hijri),
    };

    const ok = await commit(
      (draft) => ({ ...draft, settings: { ...draft.settings, ...next } }),
      'Lokasi dan jadwal sholat berhasil disimpan.',
    );
    if (ok) setForm(next);
  };

  return (
    <>
      <AdminPageHead
        title="Lokasi & Jadwal Sholat"
        desc="Atur kota, koordinat, zona waktu, dan koreksi menit. Jadwal dihitung otomatis setiap hari."
      />

      <div className="settings-layout">
        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><MapPin size={20} /></span>
            <div>
              <h2>Lokasi Masjid</h2>
              <p>Pilih kota dari daftar untuk mengisi otomatis, atau isi koordinat secara manual.</p>
            </div>
          </div>

          <div className="form-grid">
            <Field label="Isi Cepat dari Daftar Kota" className="field--full" hint="Daftar berisi kota-kota besar di Indonesia. Untuk kota lain, isi koordinat secara manual.">
              <select value={presetIndex} onChange={(e) => applyPreset(e.target.value)}>
                <option value="">— Pilih kota (opsional) —</option>
                {LOCATION_PRESETS.map((p, idx) => (
                  <option key={`${p.city}-${idx}`} value={idx}>{p.city}, {p.province} ({TZ_LABEL[p.timezone]})</option>
                ))}
              </select>
            </Field>

            <Field label="Kota / Kabupaten" required>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Kota Kendari" />
            </Field>
            <Field label="Provinsi" required>
              <input type="text" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} placeholder="Sulawesi Tenggara" />
            </Field>
            <Field label="Lintang / Latitude" required hint="Contoh Kendari: -3.945 (gunakan tanda minus untuk selatan ekuator).">
              <input
                type="number"
                step="0.0001"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value === '' ? 0 : Number(e.target.value) })}
              />
            </Field>
            <Field label="Bujur / Longitude" required hint="Contoh Kendari: 122.4989.">
              <input
                type="number"
                step="0.0001"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value === '' ? 0 : Number(e.target.value) })}
              />
            </Field>

            <Field label="Zona Waktu" required>
              <select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value as Settings['timezone'] })}>
                <option value="Asia/Jakarta">WIB — Waktu Indonesia Barat (UTC+7)</option>
                <option value="Asia/Makassar">WITA — Waktu Indonesia Tengah (UTC+8)</option>
                <option value="Asia/Jayapura">WIT — Waktu Indonesia Timur (UTC+9)</option>
              </select>
            </Field>
            <Field label="Koreksi Tanggal Hijriah (hari)" hint="Nilai -2 sampai +2. Gunakan bila tanggal Hijriah perlu disesuaikan.">
              <input
                type="number"
                min={-2}
                max={2}
                step={1}
                value={form.hijriOffsetDays}
                onChange={(e) => setForm({ ...form, hijriOffsetDays: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><Clock3 size={20} /></span>
            <div>
              <h2>Koreksi Menit Waktu Sholat</h2>
              <p>Nilai positif membuat jadwal lebih lambat, nilai negatif lebih cepat. Rentang wajar −5 sampai +10 menit.</p>
            </div>
          </div>

          <div className="offset-grid">
            {PRAYER_ORDER.map((name) => (
              <label key={name} className="offset-field">
                <span>{name === 'dzuhur' && weekday === 5 ? 'Jumat / Dzuhur' : PRAYER_LABEL[name]}</span>
                <div>
                  <input
                    type="number"
                    min={-10}
                    max={15}
                    step={1}
                    value={form.prayerOffsets[name]}
                    onChange={(e) => setOffset(name, e.target.value)}
                  />
                  <small>menit</small>
                </div>
              </label>
            ))}
          </div>
          <div className="settings-inline-actions">
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setForm({ ...form, prayerOffsets: { subuh: 2, dzuhur: 2, ashar: 2, maghrib: 2, isya: 2 } })}
            >
              <RotateCcw size={15} /> Kembalikan ke +2 menit
            </button>
          </div>

          <div className="info-box">
            <Info size={18} />
            <p>
              Jadwal dihitung secara astronomis dengan acuan Kemenag: Subuh −20°, Isya −18°, dan Ashar madzhab Syafi’i.
              Silakan cocokkan dengan jadwal takmir atau Kemenag setempat, lalu gunakan koreksi menit bila perlu.
            </p>
          </div>
        </section>

        <section className="card settings-card settings-card--preview">
          <div className="settings-card__head">
            <span className="settings-card__icon"><Clock3 size={20} /></span>
            <div>
              <h2>Pratinjau Jadwal Hari Ini</h2>
              <p>
                {formatDateID(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: form.timezone })}
                {' '}• {form.city || 'Lokasi belum diisi'} • {tzLabel}
              </p>
            </div>
          </div>
          {schedule ? (
            <div className="preview-times">
              {schedule.map((item) => (
                <div key={item.name} className="preview-time">
                  <span>{item.label}</span>
                  <strong>{item.time}</strong>
                </div>
              ))}
              <div className="preview-time preview-time--muted">
                <span>Syuruq</span>
                <strong>{syuruq}</strong>
              </div>
            </div>
          ) : (
            <p className="muted-text">Koordinat belum valid. Perbaiki lintang dan bujur untuk melihat pratinjau.</p>
          )}
        </section>
      </div>

      <div className="settings-savebar">
        <span>{dirty ? 'Ada perubahan yang belum disimpan.' : 'Semua perubahan sudah tersimpan.'}</span>
        <div>
          <button type="button" className="btn btn--outline" disabled={!dirty || saving} onClick={() => { setForm(pickPrayerForm(state.settings)); setPresetIndex(''); }}>
            Batalkan
          </button>
          <button type="button" className="btn btn--primary" disabled={!dirty || saving} onClick={() => void save()}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} Simpan Perubahan
          </button>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Keamanan                                                           */
/* ------------------------------------------------------------------ */

export function SecuritySettings({ token, notify }: AdminTabProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{4,10}$/.test(currentPin)) {
      notify('error', 'PIN saat ini terdiri dari 4–10 angka.');
      return;
    }
    if (!/^\d{4,10}$/.test(newPin)) {
      notify('error', 'PIN baru harus terdiri dari 4–10 angka.');
      return;
    }
    if (newPin !== confirmPin) {
      notify('error', 'Ulangi PIN baru dengan benar.');
      return;
    }
    if (newPin === currentPin) {
      notify('error', 'PIN baru harus berbeda dari PIN saat ini.');
      return;
    }
    setBusy(true);
    try {
      await changeAdminPin(token, currentPin, newPin);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      notify('success', 'PIN pengurus berhasil diubah.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'PIN gagal diubah.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AdminPageHead
        title="Keamanan Panel"
        desc="Ubah PIN pengurus secara berkala dan pahami cara data aplikasi disimpan."
      />

      <div className="security-grid">
        <section className="card settings-card">
          <div className="settings-card__head">
            <span className="settings-card__icon"><KeyRound size={20} /></span>
            <div>
              <h2>Ubah PIN Pengurus</h2>
              <p>Gunakan 6–10 angka yang mudah Anda ingat, tetapi sulit ditebak orang lain.</p>
            </div>
          </div>
          <form className="form-grid security-form" onSubmit={(e) => void submit(e)} noValidate>
            <Field label="PIN Saat Ini" required className="field--full">
              <input type="password" inputMode="numeric" autoComplete="current-password" maxLength={10} value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Masukkan PIN saat ini" />
            </Field>
            <Field label="PIN Baru" required hint="4–10 angka.">
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={10} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ''))} placeholder="PIN baru" />
            </Field>
            <Field label="Ulangi PIN Baru" required>
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={10} value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Ulangi PIN baru" />
            </Field>
            <div className="field--full">
              <button type="submit" className="btn btn--primary" disabled={busy || !currentPin || !newPin || !confirmPin}>
                {busy ? <LoaderCircle size={16} className="spin" /> : <ShieldCheck size={16} />} Simpan PIN Baru
              </button>
            </div>
          </form>
        </section>

        <aside className="card settings-card security-note">
          <div className="settings-card__head">
            <span className="settings-card__icon"><ShieldCheck size={20} /></span>
            <div>
              <h2>Informasi Keamanan</h2>
              <p>Hal penting yang perlu diketahui pengurus.</p>
            </div>
          </div>
          <ul className="security-list">
            <li>
              <strong>PIN awal adalah 123456.</strong>
              <span>Jika Anda belum pernah mengubahnya, segera ganti dengan PIN baru melalui formulir di samping.</span>
            </li>
            <li>
              <strong>Sesi berlaku 12 jam.</strong>
              <span>Setelah itu Anda perlu masuk kembali. Tombol “Keluar” langsung mengakhiri sesi di perangkat ini.</span>
            </li>
            <li>
              <strong>Batasi percobaan masuk.</strong>
              <span>Enam percobaan PIN salah berturut-turut akan dikunci sementara selama satu menit.</span>
            </li>
            <li>
              <strong>Cadangkan data secara berkala.</strong>
              <span>Semua data tersimpan di berkas <code>data/db.json</code> pada folder aplikasi. Salin berkas tersebut untuk pencadangan.</span>
            </li>
            <li>
              <strong>Akses dari internet butuh HTTPS.</strong>
              <span>Bila portal dipasang di internet, gunakan hosting dengan HTTPS agar PIN dan data tidak dikirim tanpa enkripsi.</span>
            </li>
          </ul>
        </aside>
      </div>
    </>
  );
}
