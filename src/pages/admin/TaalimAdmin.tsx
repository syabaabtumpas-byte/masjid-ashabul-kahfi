import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CalendarDays, Clock3, Image as ImageIcon, LoaderCircle, MapPin, Pencil, Plus, Trash2, Upload, UserRound,
} from 'lucide-react';
import type { TaalimClass } from '../../types';
import { DAY_NAMES, TZ_LABEL } from '../../lib/prayerTimes';
import { cn, uid } from '../../lib/format';
import { processImage } from '../../lib/image';
import { assetUrl } from '../../lib/url';
import { uploadImage } from '../../lib/api';
import {
  AdminPageHead, ConfirmDialog, Field, Modal, type AdminTabProps,
} from '../../components/admin';

interface TaalimForm {
  title: string;
  ustadz: string;
  day: string;
  startTime: string;
  endTime: string;
  frequency: string;
  location: string;
  topic: string;
  description: string;
  posterUrl: string;
  active: boolean;
}

const emptyForm = (): TaalimForm => ({
  title: '',
  ustadz: '',
  day: '1',
  startTime: '19:30',
  endTime: '21:00',
  frequency: '',
  location: 'Ruang Utama Masjid',
  topic: '',
  description: '',
  posterUrl: '',
  active: true,
});

export default function TaalimAdmin({ state, token, commit, saving, notify }: AdminTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaalimClass | null>(null);
  const [form, setForm] = useState<TaalimForm>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<TaalimClass | null>(null);
  const [posterBusy, setPosterBusy] = useState(false);
  const tzLabel = TZ_LABEL[state.settings.timezone] || 'WITA';

  const sorted = [...state.taalim].sort((a, b) => a.day - b.day || a.startTime.localeCompare(b.startTime));

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: TaalimClass) => {
    setEditing(item);
    setForm({
      title: item.title,
      ustadz: item.ustadz,
      day: String(item.day),
      startTime: item.startTime,
      endTime: item.endTime,
      frequency: item.frequency,
      location: item.location,
      topic: item.topic,
      description: item.description,
      posterUrl: item.posterUrl || '',
      active: item.active !== false,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handlePosterUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPosterBusy(true);
    try {
      const dataUrl = await processImage(
        file,
        { maxLength: 900_000, maxDim: 1400, preserveAlpha: false, quality: 0.86 },
      );
      const url = await uploadImage(token, dataUrl);
      setForm((prev) => ({ ...prev, posterUrl: url }));
      notify('success', 'Pamflet kajian terunggah. Klik Simpan untuk menyimpan jadwal.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Pamflet gagal diunggah.');
    } finally {
      setPosterBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = 'Nama kajian wajib diisi.';
    if (!form.ustadz.trim()) nextErrors.ustadz = 'Nama pengisi wajib diisi.';
    if (!form.startTime) nextErrors.startTime = 'Waktu mulai wajib diisi.';
    if (!form.endTime) nextErrors.endTime = 'Waktu selesai wajib diisi.';
    if (form.startTime && form.endTime && form.endTime <= form.startTime) nextErrors.endTime = 'Waktu selesai harus setelah waktu mulai.';
    if (!form.location.trim()) nextErrors.location = 'Lokasi wajib diisi.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const day = Number(form.day);
    const payload: TaalimClass = {
      id: editing?.id || uid('t'),
      title: form.title.trim(),
      ustadz: form.ustadz.trim(),
      day,
      startTime: form.startTime,
      endTime: form.endTime,
      frequency: form.frequency.trim() || `Setiap ${DAY_NAMES[day]}`,
      location: form.location.trim(),
      topic: form.topic.trim(),
      description: form.description.trim(),
      posterUrl: form.posterUrl.trim() || undefined,
      active: form.active,
    };

    const ok = await commit((draft) => ({
      ...draft,
      taalim: editing ? draft.taalim.map((t) => (t.id === editing.id ? payload : t)) : [...draft.taalim, payload],
    }), editing ? 'Jadwal kajian berhasil diperbarui.' : 'Jadwal kajian baru berhasil ditambahkan.');
    if (ok) setModalOpen(false);
  };

  const toggleActive = async (item: TaalimClass) => {
    await commit((draft) => ({
      ...draft,
      taalim: draft.taalim.map((t) => (t.id === item.id ? { ...t, active: t.active === false } : t)),
    }), item.active === false ? 'Kajian diaktifkan kembali.' : 'Kajian ditandai tidak aktif.');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await commit((draft) => ({
      ...draft,
      taalim: draft.taalim.filter((t) => t.id !== deleteTarget.id),
    }), 'Jadwal kajian berhasil dihapus.');
    if (ok) setDeleteTarget(null);
  };

  return (
    <>
      <AdminPageHead
        title="Jadwal Ta'lim & Kajian"
        desc="Atur kajian rutin pekanan yang tampil di portal dan layar TV masjid."
        action={
          <button type="button" className="btn btn--primary" onClick={openAdd}>
            <Plus size={17} /> Tambah Kajian
          </button>
        }
      />

      <div className="admin-list">
        {sorted.map((item) => (
          <article key={item.id} className={cn('admin-item', item.active === false && 'is-inactive')}>
            <div className="admin-item__date">
              <span>{DAY_NAMES[item.day]}</span>
              <strong>{item.startTime}</strong>
              <small>{item.endTime} {tzLabel}</small>
            </div>
            <div className="admin-item__body">
              <div className="admin-item__title-row">
                <h3>{item.title}</h3>
                <span className={cn('badge', item.active === false ? 'badge--muted' : 'badge--live-soft')}>
                  {item.active === false ? 'Tidak aktif' : 'Aktif'}
                </span>
                {item.posterUrl && (
                  <span className="badge badge--gold"><ImageIcon size={12} /> Ada pamflet</span>
                )}
              </div>
              <p className="admin-item__topic">{item.topic || item.description || 'Belum ada topik.'}</p>
              <div className="admin-item__meta">
                <span><UserRound size={14} /> {item.ustadz}</span>
                <span><MapPin size={14} /> {item.location}</span>
                <span><CalendarDays size={14} /> {item.frequency}</span>
                <span><Clock3 size={14} /> {item.startTime}–{item.endTime} {tzLabel}</span>
              </div>
            </div>
            <div className="admin-item__actions">
              <button
                type="button"
                role="switch"
                aria-checked={item.active !== false}
                aria-label={`${item.active === false ? 'Aktifkan' : 'Nonaktifkan'} ${item.title}`}
                className={cn('switch', item.active !== false && 'is-on')}
                onClick={() => void toggleActive(item)}
                disabled={saving}
              >
                <span />
              </button>
              <button type="button" className="icon-btn icon-btn--soft" onClick={() => openEdit(item)} aria-label={`Ubah ${item.title}`} title="Ubah">
                <Pencil size={16} />
              </button>
              <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(item)} aria-label={`Hapus ${item.title}`} title="Hapus">
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
        {sorted.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__ornament">۞</span>
            <h3>Belum ada jadwal kajian</h3>
            <p>Tambahkan kajian rutin pertama agar tampil di portal jamaah.</p>
            <button type="button" className="btn btn--primary btn--sm" onClick={openAdd}><Plus size={16} /> Tambah Kajian</button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Jadwal Kajian' : 'Tambah Jadwal Kajian'}
        subtitle="Jadwal aktif dan pamfletnya tampil di halaman Ta'lim, beranda, dan layar TV."
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" form="taalim-form" className="btn btn--primary" disabled={saving || posterBusy}>
              {editing ? 'Simpan Perubahan' : 'Simpan Kajian'}
            </button>
          </>
        }
      >
        <form id="taalim-form" className="form-grid" onSubmit={submit} noValidate>
          <Field label="Nama Kajian" required error={errors.title} className="field--full">
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: Kajian Tafsir Al-Qur'an" />
          </Field>

          <Field label="Pengisi / Ustadz" required error={errors.ustadz}>
            <input type="text" value={form.ustadz} onChange={(e) => setForm({ ...form, ustadz: e.target.value })} placeholder="Nama lengkap beserta gelar" />
          </Field>

          <Field label="Hari" required>
            <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
              {DAY_NAMES.map((d, idx) => <option key={d} value={idx}>{d}</option>)}
            </select>
          </Field>

          <Field label="Waktu Mulai" required error={errors.startTime}>
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </Field>

          <Field label="Waktu Selesai" required error={errors.endTime}>
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </Field>

          <Field label="Lokasi" required error={errors.location}>
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ruang Utama Masjid" />
          </Field>

          <Field label="Frekuensi" hint="Kosongkan untuk otomatis: “Setiap [hari]”.">
            <input type="text" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} placeholder={`Setiap ${DAY_NAMES[Number(form.day)]}`} />
          </Field>

          <Field label="Topik" className="field--full">
            <input type="text" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Contoh: Tafsir Surah Al-Fatihah" />
          </Field>

          <Field label="Deskripsi Singkat" className="field--full">
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tambahkan informasi singkat mengenai kajian ini." />
          </Field>

          <div className="field field--full">
            <span className="field__label">Pamflet Kajian (opsional)</span>
            <div className="poster-upload">
              <div className="poster-upload__preview">
                {form.posterUrl ? (
                  <img src={assetUrl(form.posterUrl)} alt={`Pratinjau pamflet ${form.title || 'kajian'}`} />
                ) : (
                  <span className="poster-upload__empty">
                    <ImageIcon size={26} />
                    Belum ada pamflet untuk kajian ini
                  </span>
                )}
              </div>
              <div className="poster-upload__actions">
                <label className="btn btn--outline btn--sm">
                  {posterBusy ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
                  {posterBusy ? 'Mengunggah…' : form.posterUrl ? 'Ganti Pamflet' : 'Unggah Pamflet'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => void handlePosterUpload(e)}
                    hidden
                    disabled={posterBusy}
                  />
                </label>
                {form.posterUrl && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setForm({ ...form, posterUrl: '' })}
                    disabled={posterBusy}
                  >
                    <Trash2 size={15} /> Hapus Pamflet
                  </button>
                )}
                <small>Pamflet tampil pada kartu jadwal ini di halaman Ta'lim, beranda, dan Mode TV. Format PNG, JPG, atau WEBP, maksimal 12 MB.</small>
              </div>
            </div>
            <small className="field__hint">Kosongkan jika kajian ini belum memiliki pamflet.</small>
          </div>

          <label className="check-field field--full">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            <span>
              <strong>Tampilkan kajian ini</strong>
              <small>Kajian aktif akan muncul di portal jamaah dan layar TV.</small>
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus jadwal kajian?"
        message={deleteTarget ? `Jadwal “${deleteTarget.title}” setiap ${DAY_NAMES[deleteTarget.day]} akan dihapus permanen.` : ''}
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
