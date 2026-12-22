import { useState, type FormEvent } from 'react';
import { CalendarDays, Megaphone, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import type { Announcement } from '../../types';
import { formatDateFullWithDay, sortAnnouncements, todayISO, uid } from '../../lib/format';
import {
  AdminPageHead, ConfirmDialog, Field, Modal, type AdminTabProps,
} from '../../components/admin';

const CATEGORIES = ['Pengumuman', 'Kegiatan', 'Pendidikan', 'Sosial', 'Pembangunan', 'Kesehatan', 'Lainnya'];

interface NewsForm {
  title: string;
  category: string;
  date: string;
  body: string;
  important: boolean;
}

const emptyForm = (): NewsForm => ({
  title: '',
  category: 'Pengumuman',
  date: todayISO(),
  body: '',
  important: false,
});

export default function AnnouncementsAdmin({ state, commit, saving }: AdminTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState<NewsForm>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const sorted = sortAnnouncements(state.announcements);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditing(item);
    setForm({ title: item.title, category: item.category, date: item.date, body: item.body, important: Boolean(item.important) });
    setErrors({});
    setModalOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = 'Judul wajib diisi.';
    if (!form.date) nextErrors.date = 'Tanggal wajib diisi.';
    if (!form.body.trim()) nextErrors.body = 'Isi pengumuman wajib diisi.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: Announcement = {
      id: editing?.id || uid('a'),
      title: form.title.trim(),
      category: form.category.trim() || 'Pengumuman',
      date: form.date,
      body: form.body.trim(),
      important: form.important,
    };

    const ok = await commit((draft) => ({
      ...draft,
      announcements: editing
        ? draft.announcements.map((a) => (a.id === editing.id ? payload : a))
        : [payload, ...draft.announcements],
    }), editing ? 'Pengumuman berhasil diperbarui.' : 'Pengumuman baru berhasil dipublikasikan.');
    if (ok) setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await commit((draft) => ({
      ...draft,
      announcements: draft.announcements.filter((a) => a.id !== deleteTarget.id),
    }), 'Pengumuman berhasil dihapus.');
    if (ok) setDeleteTarget(null);
  };

  return (
    <>
      <AdminPageHead
        title="Kabar & Pengumuman"
        desc="Publikasikan informasi kegiatan, pendidikan, sosial, dan pengumuman resmi masjid."
        action={
          <button type="button" className="btn btn--primary" onClick={openAdd}>
            <Plus size={17} /> Tulis Pengumuman
          </button>
        }
      />

      <div className="admin-list">
        {sorted.map((item) => (
          <article key={item.id} className="admin-item admin-item--news">
            <div className="admin-item__body">
              <div className="admin-item__title-row">
                <span className="badge badge--gold"><Megaphone size={12} /> {item.category}</span>
                {item.important && <span className="badge badge--important"><Star size={12} /> Penting</span>}
                <span className="admin-item__date"><CalendarDays size={13} /> {formatDateFullWithDay(item.date)}</span>
              </div>
              <h3>{item.title}</h3>
              <p className="admin-item__topic admin-item__topic--clamp">{item.body}</p>
            </div>
            <div className="admin-item__actions">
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
            <h3>Belum ada pengumuman</h3>
            <p>Tulis kabar pertama agar jamaah mendapatkan informasi terbaru dari masjid.</p>
            <button type="button" className="btn btn--primary btn--sm" onClick={openAdd}><Plus size={16} /> Tulis Pengumuman</button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Pengumuman' : 'Tulis Pengumuman Baru'}
        subtitle="Pengumuman akan tampil di halaman Kabar & Pengumuman. Yang ditandai penting muncul lebih menonjol."
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" form="news-form" className="btn btn--primary" disabled={saving}>
              {editing ? 'Simpan Perubahan' : 'Publikasikan'}
            </button>
          </>
        }
      >
        <form id="news-form" className="form-grid" onSubmit={submit} noValidate>
          <Field label="Judul" required error={errors.title} className="field--full">
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Judul pengumuman yang singkat dan jelas" />
          </Field>

          <Field label="Kategori">
            <input
              type="text"
              list="news-categories"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Kategori"
            />
            <datalist id="news-categories">
              {CATEGORIES.map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>

          <Field label="Tanggal Publikasi" required error={errors.date}>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>

          <Field label="Isi Pengumuman" required error={errors.body} className="field--full">
            <textarea
              rows={6}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Tuliskan informasi lengkap: apa, siapa, kapan, di mana, dan bagaimana cara mengikutinya."
            />
          </Field>

          <label className="check-field field--full">
            <input type="checkbox" checked={form.important} onChange={(e) => setForm({ ...form, important: e.target.checked })} />
            <span>
              <strong>Tandai sebagai pengumuman penting</strong>
              <small>Pengumuman penting mendapat label “Penting” dan tampil lebih menonjol di portal.</small>
            </span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus pengumuman?"
        message={deleteTarget ? `Pengumuman “${deleteTarget.title}” akan dihapus permanen dari portal jamaah.` : ''}
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
