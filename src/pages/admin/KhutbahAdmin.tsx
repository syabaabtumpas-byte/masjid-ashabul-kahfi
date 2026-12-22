import { useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Mic2, Pencil, Plus, Trash2, UserRound, Users } from 'lucide-react';
import type { KhutbahSchedule } from '../../types';
import { formatDateFullWithDay, todayISO, uid } from '../../lib/format';
import {
  AdminPageHead, ConfirmDialog, Field, Modal, type AdminTabProps,
} from '../../components/admin';

interface KhutbahForm {
  date: string;
  khatib: string;
  imam: string;
  muadzin: string;
  theme: string;
}

function nextFridayISO() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
  return todayISO(d);
}

const emptyForm = (): KhutbahForm => ({
  date: nextFridayISO(),
  khatib: '',
  imam: '',
  muadzin: '',
  theme: '',
});

export default function KhutbahAdmin({ state, commit, saving }: AdminTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KhutbahSchedule | null>(null);
  const [form, setForm] = useState<KhutbahForm>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<KhutbahSchedule | null>(null);
  const today = todayISO();

  const { upcoming, past } = useMemo(() => {
    const sorted = [...state.khutbah].sort((a, b) => a.date.localeCompare(b.date));
    return {
      upcoming: sorted.filter((k) => k.date >= today),
      past: sorted.filter((k) => k.date < today).reverse(),
    };
  }, [state.khutbah, today]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: KhutbahSchedule) => {
    setEditing(item);
    setForm({ date: item.date, khatib: item.khatib, imam: item.imam, muadzin: item.muadzin, theme: item.theme });
    setErrors({});
    setModalOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.date) nextErrors.date = 'Tanggal Jumat wajib diisi.';
    if (form.date && new Date(`${form.date}T12:00:00`).getDay() !== 5) nextErrors.date = 'Pilih tanggal hari Jumat.';
    if (!form.khatib.trim()) nextErrors.khatib = 'Nama khatib wajib diisi.';
    if (!form.theme.trim()) nextErrors.theme = 'Tema khutbah wajib diisi.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: KhutbahSchedule = {
      id: editing?.id || uid('k'),
      date: form.date,
      khatib: form.khatib.trim(),
      imam: form.imam.trim(),
      muadzin: form.muadzin.trim(),
      theme: form.theme.trim(),
    };

    const ok = await commit((draft) => ({
      ...draft,
      khutbah: editing ? draft.khutbah.map((k) => (k.id === editing.id ? payload : k)) : [...draft.khutbah, payload],
    }), editing ? 'Jadwal khutbah berhasil diperbarui.' : 'Jadwal khutbah baru berhasil ditambahkan.');
    if (ok) setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await commit((draft) => ({
      ...draft,
      khutbah: draft.khutbah.filter((k) => k.id !== deleteTarget.id),
    }), 'Jadwal khutbah berhasil dihapus.');
    if (ok) setDeleteTarget(null);
  };

  const renderItem = (item: KhutbahSchedule) => (
    <article key={item.id} className="admin-item admin-item--khutbah">
      <div className="admin-item__body">
        <div className="admin-item__title-row">
          <span className="badge badge--gold"><CalendarDays size={12} /> Jumat, {formatDateFullWithDay(item.date).replace('Jumat, ', '')}</span>
        </div>
        <h3>{item.theme}</h3>
        <div className="admin-item__meta">
          <span><Mic2 size={14} /> Khatib: <strong>{item.khatib}</strong></span>
          <span><UserRound size={14} /> Imam: {item.imam || '—'}</span>
          <span><Users size={14} /> Muadzin: {item.muadzin || '—'}</span>
        </div>
      </div>
      <div className="admin-item__actions">
        <button type="button" className="icon-btn icon-btn--soft" onClick={() => openEdit(item)} aria-label={`Ubah khutbah ${item.theme}`} title="Ubah">
          <Pencil size={16} />
        </button>
        <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(item)} aria-label={`Hapus khutbah ${item.theme}`} title="Hapus">
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );

  return (
    <>
      <AdminPageHead
        title="Jadwal Khutbah Jumat"
        desc="Publikasikan nama khatib, imam, muadzin, dan tema khutbah untuk Jumat mendatang."
        action={
          <button type="button" className="btn btn--primary" onClick={openAdd}>
            <Plus size={17} /> Tambah Jadwal
          </button>
        }
      />

      <div className="admin-section-label">
        <h2>Jadwal Mendatang</h2>
        <span className="badge badge--live-soft">{upcoming.length} jadwal</span>
      </div>
      <div className="admin-list">
        {upcoming.map(renderItem)}
        {upcoming.length === 0 && (
          <div className="empty-state">
            <span className="empty-state__ornament">۞</span>
            <h3>Belum ada jadwal khutbah mendatang</h3>
            <p>Tambahkan jadwal agar jamaah dapat melihat nama khatib Jumat berikutnya.</p>
            <button type="button" className="btn btn--primary btn--sm" onClick={openAdd}><Plus size={16} /> Tambah Jadwal</button>
          </div>
        )}
      </div>

      {past.length > 0 && (
        <>
          <div className="admin-section-label admin-section-label--spaced">
            <h2>Riwayat Khutbah</h2>
            <span className="badge badge--muted">{past.length} jadwal</span>
          </div>
          <div className="admin-list admin-list--past">
            {past.slice(0, 12).map(renderItem)}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Jadwal Khutbah' : 'Tambah Jadwal Khutbah'}
        subtitle="Jadwal dengan tanggal hari ini atau setelahnya tampil sebagai jadwal mendatang."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" form="khutbah-form" className="btn btn--primary" disabled={saving}>
              {editing ? 'Simpan Perubahan' : 'Simpan Jadwal'}
            </button>
          </>
        }
      >
        <form id="khutbah-form" className="form-grid" onSubmit={submit} noValidate>
          <Field label="Tanggal Jumat" required error={errors.date} hint="Pilih tanggal yang jatuh pada hari Jumat.">
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>

          <Field label="Khatib" required error={errors.khatib}>
            <input type="text" value={form.khatib} onChange={(e) => setForm({ ...form, khatib: e.target.value })} placeholder="Nama khatib beserta gelar" />
          </Field>

          <Field label="Imam" hint="Kosongkan jika sama dengan khatib.">
            <input type="text" value={form.imam} onChange={(e) => setForm({ ...form, imam: e.target.value })} placeholder="Nama imam sholat Jumat" />
          </Field>

          <Field label="Muadzin">
            <input type="text" value={form.muadzin} onChange={(e) => setForm({ ...form, muadzin: e.target.value })} placeholder="Nama muadzin" />
          </Field>

          <Field label="Tema Khutbah" required error={errors.theme} className="field--full">
            <input type="text" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} placeholder="Contoh: Takwa, Jalan Keluar dari Setiap Kesulitan" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus jadwal khutbah?"
        message={deleteTarget ? `Jadwal khutbah Jumat ${formatDateFullWithDay(deleteTarget.date)} dengan tema “${deleteTarget.theme}” akan dihapus permanen.` : ''}
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
