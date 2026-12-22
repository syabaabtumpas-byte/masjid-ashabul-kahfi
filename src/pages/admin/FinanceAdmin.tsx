import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, ChevronDown, Pencil, Plus, Search, Trash2, TrendingDown, TrendingUp, Wallet,
} from 'lucide-react';
import type { FinanceTx } from '../../types';
import {
  cn, formatDateShort, formatNumber, formatRupiah, getFinanceSummary, sortFinances, todayISO, uid,
} from '../../lib/format';
import {
  AdminPageHead, ConfirmDialog, Field, Modal, type AdminTabProps,
} from '../../components/admin';

const INCOME_CATEGORIES = ['Infaq Jumat', 'Infaq Umum', 'Donasi Pembangunan', 'Zakat & Sedekah', 'Hasil Usaha Masjid', 'Lainnya'];
const EXPENSE_CATEGORIES = ['Kebersihan & Operasional', 'Listrik & Air', 'Kegiatan & Konsumsi', 'Honor & Pendidikan', 'Sosial & Kemanusiaan', 'Pembangunan & Renovasi', 'Lainnya'];

interface TxForm {
  type: 'income' | 'expense';
  date: string;
  category: string;
  description: string;
  amount: string;
}

const emptyForm = (): TxForm => ({
  type: 'expense',
  date: todayISO(),
  category: EXPENSE_CATEGORIES[0],
  description: '',
  amount: '',
});

export default function FinanceAdmin({ state, commit, saving }: AdminTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceTx | null>(null);
  const [form, setForm] = useState<TxForm>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<FinanceTx | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [limit, setLimit] = useState(15);

  const summary = getFinanceSummary(state);
  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const monthOptions = useMemo(() => {
    const keys = Array.from(new Set(state.finances.map((tx) => tx.date.slice(0, 7)))).filter((k) => /^\d{4}-\d{2}$/.test(k)).sort().reverse();
    return keys.map((key) => {
      const [y, m] = key.split('-').map(Number);
      return { key, label: new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)) };
    });
  }, [state.finances]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortFinances(state.finances).filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (q && !`${tx.description} ${tx.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.finances, query, typeFilter, monthFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (tx: FinanceTx) => {
    setEditing(tx);
    setForm({ type: tx.type, date: tx.date, category: tx.category, description: tx.description, amount: String(tx.amount) });
    setErrors({});
    setModalOpen(true);
  };

  const setType = (type: 'income' | 'expense') => {
    const nextCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setForm((prev) => ({
      ...prev,
      type,
      category: nextCategories.includes(prev.category) ? prev.category : nextCategories[0],
    }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const amount = Number(String(form.amount).replace(/[^0-9]/g, ''));
    if (!form.date) nextErrors.date = 'Tanggal wajib diisi.';
    if (!form.description.trim()) nextErrors.description = 'Keterangan wajib diisi.';
    if (!form.category.trim()) nextErrors.category = 'Kategori wajib diisi.';
    if (!Number.isFinite(amount) || amount <= 0) nextErrors.amount = 'Nominal harus lebih dari 0.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: FinanceTx = {
      id: editing?.id || uid('f'),
      date: form.date,
      type: form.type,
      category: form.category.trim(),
      description: form.description.trim(),
      amount,
      createdAt: editing?.createdAt || new Date().toISOString(),
    };

    const ok = await commit((draft) => ({
      ...draft,
      finances: editing
        ? draft.finances.map((tx) => (tx.id === editing.id ? payload : tx))
        : [payload, ...draft.finances],
    }), editing ? 'Transaksi berhasil diperbarui.' : 'Transaksi baru berhasil dicatat.');
    if (ok) setModalOpen(false);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await commit((draft) => ({
      ...draft,
      finances: draft.finances.filter((tx) => tx.id !== deleteTarget.id),
    }), 'Transaksi berhasil dihapus.');
    if (ok) setDeleteTarget(null);
  };

  return (
    <>
      <AdminPageHead
        title="Kelola Keuangan"
        desc="Catat setiap pemasukan dan pengeluaran masjid agar laporan selalu akurat."
        action={
          <button type="button" className="btn btn--primary" onClick={openAdd}>
            <Plus size={17} /> Tambah Transaksi
          </button>
        }
      />

      <div className="admin-stats admin-stats--4">
        <div className="admin-stat admin-stat--primary">
          <span className="admin-stat__icon"><Wallet size={20} /></span>
          <small>Saldo Kas</small>
          <strong>{formatRupiah(summary.balance)}</strong>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--income"><TrendingUp size={20} /></span>
          <small>Total Pemasukan</small>
          <strong>{formatRupiah(summary.totalIncome)}</strong>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--expense"><TrendingDown size={20} /></span>
          <small>Total Pengeluaran</small>
          <strong>{formatRupiah(summary.totalExpense)}</strong>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--gold"><ArrowDownLeft size={20} /></span>
          <small>Jumlah Transaksi</small>
          <strong>{formatNumber(state.finances.length)}</strong>
        </div>
      </div>

      <div className="card admin-table-card">
        <div className="admin-toolbar">
          <label className="filter-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Cari transaksi…"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setLimit(15); }}
            />
          </label>
          <label className="filter-select">
            <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setLimit(15); }} aria-label="Filter bulan">
              <option value="all">Semua bulan</option>
              {monthOptions.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
            <ChevronDown size={15} />
          </label>
          <label className="filter-select">
            <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setLimit(15); }} aria-label="Filter jenis">
              <option value="all">Semua jenis</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
            </select>
            <ChevronDown size={15} />
          </label>
          <span className="admin-toolbar__count">{formatNumber(filtered.length)} transaksi</span>
        </div>

        <div className="table-scroll">
          <table className="tx-table admin-tx-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Keterangan</th>
                <th>Kategori</th>
                <th>Jenis</th>
                <th className="tx-table__amount">Nominal</th>
                <th className="tx-table__action">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, limit).map((tx) => (
                <tr key={tx.id}>
                  <td data-label="Tanggal" className="tx-date">{formatDateShort(tx.date)}</td>
                  <td data-label="Keterangan" className="tx-desc">{tx.description}</td>
                  <td data-label="Kategori"><span className="badge badge--soft">{tx.category}</span></td>
                  <td data-label="Jenis">
                    <span className={cn('type-badge', tx.type === 'income' ? 'type-badge--income' : 'type-badge--expense')}>
                      {tx.type === 'income' ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}
                      {tx.type === 'income' ? 'Masuk' : 'Keluar'}
                    </span>
                  </td>
                  <td data-label="Nominal" className={cn('tx-amount', tx.type === 'income' ? 'is-income' : 'is-expense')}>
                    {tx.type === 'income' ? '+' : '−'} {formatRupiah(tx.amount)}
                  </td>
                  <td data-label="Aksi" className="tx-table__action">
                    <div className="row-actions">
                      <button type="button" className="icon-btn icon-btn--soft" onClick={() => openEdit(tx)} aria-label={`Ubah transaksi ${tx.description}`} title="Ubah">
                        <Pencil size={15} />
                      </button>
                      <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(tx)} aria-label={`Hapus transaksi ${tx.description}`} title="Hapus">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="table-empty">
                      <strong>Belum ada transaksi yang cocok</strong>
                      <span>Ubah filter atau tambahkan transaksi baru.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > limit && (
          <div className="table-more">
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setLimit((v) => v + 15)}>
              Tampilkan lebih banyak ({formatNumber(filtered.length - limit)} lagi)
            </button>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Ubah Transaksi' : 'Tambah Transaksi'}
        subtitle="Catat transaksi sesuai bukti kas masjid."
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn--outline" onClick={() => setModalOpen(false)}>Batal</button>
            <button type="submit" form="tx-form" className="btn btn--primary" disabled={saving}>
              {editing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </>
        }
      >
        <form id="tx-form" className="form-grid" onSubmit={submit} noValidate>
          <div className="field field--full">
            <span className="field__label">Jenis Transaksi <em>*</em></span>
            <div className="segmented">
              <button type="button" className={cn('segmented__btn', form.type === 'expense' && 'is-active is-expense')} onClick={() => setType('expense')}>
                <ArrowUpRight size={16} /> Pengeluaran
              </button>
              <button type="button" className={cn('segmented__btn', form.type === 'income' && 'is-active is-income')} onClick={() => setType('income')}>
                <ArrowDownLeft size={16} /> Pemasukan
              </button>
            </div>
          </div>

          <Field label="Tanggal" required error={errors.date}>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>

          <Field label="Nominal (Rp)" required error={errors.amount} hint="Masukkan angka saja, contoh: 1500000">
            <div className="input-prefix">
              <span>Rp</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={form.amount ? formatNumber(Number(String(form.amount).replace(/[^0-9]/g, '')) || 0) : ''}
                onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^0-9]/g, '') })}
              />
            </div>
          </Field>

          <Field label="Kategori" required error={errors.category} className="field--full" hint="Pilih dari daftar atau ketik kategori baru.">
            <input
              type="text"
              list="tx-categories"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Kategori transaksi"
            />
            <datalist id="tx-categories">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
          </Field>

          <Field label="Keterangan" required error={errors.description} className="field--full">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Contoh: Infaq kotak amal Jumat pekan ke-2"
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus transaksi ini?"
        message={deleteTarget ? `Transaksi “${deleteTarget.description}” sebesar ${formatRupiah(deleteTarget.amount)} akan dihapus permanen dan saldo kas akan berubah.` : ''}
        busy={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
