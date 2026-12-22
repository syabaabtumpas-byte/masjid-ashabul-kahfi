import { useMemo, useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, CheckCircle2, ChevronDown, Download, FileSpreadsheet, Landmark,
  Printer, QrCode, Search, ShieldCheck, TrendingDown, TrendingUp, Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNow } from '../lib/hooks';
import { assetUrl } from '../lib/url';
import {
  cn, formatDateShort, formatNumber, formatRupiah, formatUpdatedAt, getFinanceSummary, sortFinances,
} from '../lib/format';
import { PageHero, SectionHeading } from '../components/Ornaments';
import { FinanceChart } from '../components/FinanceChart';

const PAGE_SIZE = 10;

function downloadCsv(rows: Array<Record<string, string | number>>) {
  const header = ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Nominal (Rp)'];
  const lines = [header.join(';')];
  for (const row of rows) {
    const values = [row.Tanggal, row.Jenis, row.Kategori, row.Keterangan, row.Nominal];
    lines.push(values.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'));
  }
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `laporan-keuangan-masjid-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Finance() {
  const { state } = useApp();
  const now = useNow(60000);
  const [monthFilter, setMonthFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [downloaded, setDownloaded] = useState(false);

  const finances = state?.finances ?? [];

  const monthOptions = useMemo(() => {
    const keys = new Set(finances.map((tx) => tx.date.slice(0, 7)));
    return Array.from(keys).filter((k) => /^\d{4}-\d{2}$/.test(k)).sort().reverse().map((key) => {
      const [y, m] = key.split('-').map(Number);
      const d = new Date(y, m - 1, 1);
      const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d);
      return { key, label };
    });
  }, [finances]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortFinances(finances).filter((tx) => {
      if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (q) {
        const haystack = `${tx.description} ${tx.category} ${tx.date}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [finances, monthFilter, typeFilter, query]);

  const visible = filtered.slice(0, limit);
  const filteredIncome = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const filteredExpense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const resetFilters = () => {
    setMonthFilter('all');
    setTypeFilter('all');
    setQuery('');
    setLimit(PAGE_SIZE);
  };

  const handleExport = () => {
    downloadCsv(
      filtered.map((tx) => ({
        Tanggal: tx.date,
        Jenis: tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        Kategori: tx.category,
        Keterangan: tx.description,
        Nominal: tx.amount,
      })),
    );
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  const activeFilterLabel = [
    monthFilter !== 'all' ? monthOptions.find((m) => m.key === monthFilter)?.label : null,
    typeFilter === 'income' ? 'Pemasukan' : typeFilter === 'expense' ? 'Pengeluaran' : null,
    query.trim() ? `“${query.trim()}”` : null,
  ].filter(Boolean).join(' • ');

  if (!state) return null;
  const { settings } = state;
  const summary = getFinanceSummary(state, now);

  return (
    <>
      <div className="no-print">
        <PageHero
          eyebrow="Laporan Keuangan"
          title={<>Amanah yang <em>Terbuka</em></>}
          lead="Setiap rupiah titipan jamaah dicatat, dipertanggungjawabkan, dan dilaporkan secara terbuka untuk kemakmuran masjid."
        >
          <span className="hero-chip hero-chip--gold"><ShieldCheck size={15} /> Dikelola Pengurus Masjid</span>
          <span className="hero-chip">Diperbarui {formatUpdatedAt(state.updatedAt)}</span>
        </PageHero>
      </div>

      <section className="section section--tight">
        <div className="container">
          <div className="print-heading">
            <h2>{settings.mosqueName}</h2>
            <p>Laporan Keuangan Masjid — {settings.city}</p>
            <small>Dicetak dari portal resmi masjid • {formatUpdatedAt(state.updatedAt)}</small>
          </div>

          <div className="finance-stats">
            <div className="finance-stat finance-stat--balance">
              <span className="finance-stat__icon"><Wallet size={22} /></span>
              <div>
                <small>Saldo Kas Masjid</small>
                <strong>{formatRupiah(summary.balance)}</strong>
                <span>Saldo awal {formatRupiah(settings.openingBalance)} + pemasukan − pengeluaran</span>
              </div>
            </div>
            <div className="finance-stat">
              <span className="finance-stat__icon finance-stat__icon--income"><TrendingUp size={22} /></span>
              <div>
                <small>Total Pemasukan</small>
                <strong>{formatRupiah(summary.totalIncome)}</strong>
                <span>Bulan ini {formatRupiah(summary.thisMonthIncome)}</span>
              </div>
            </div>
            <div className="finance-stat">
              <span className="finance-stat__icon finance-stat__icon--expense"><TrendingDown size={22} /></span>
              <div>
                <small>Total Pengeluaran</small>
                <strong>{formatRupiah(summary.totalExpense)}</strong>
                <span>Bulan ini {formatRupiah(summary.thisMonthExpense)}</span>
              </div>
            </div>
            <div className="finance-stat">
              <span className="finance-stat__icon finance-stat__icon--gold"><Landmark size={22} /></span>
              <div>
                <small>Periode Laporan</small>
                <strong>{summary.monthly[0]?.label} – {summary.monthly[summary.monthly.length - 1]?.label} {now.getFullYear()}</strong>
                <span>{formatNumber(finances.length)} transaksi tercatat</span>
              </div>
            </div>
          </div>

          <div className="finance-grid">
            <div className="finance-main">
              <div className="card chart-card no-print">
                <div className="card__head">
                  <div>
                    <span className="eyebrow">Arus Kas</span>
                    <h3>Pemasukan &amp; Pengeluaran 6 Bulan Terakhir</h3>
                  </div>
                  <span className="pill pill--soft">{summary.currentMonthLabel}</span>
                </div>
                <FinanceChart monthly={summary.monthly} />
              </div>

              <div className="card table-card finance-table-card">
                <div className="card__head finance-table-card__head no-print">
                  <div>
                    <span className="eyebrow">Buku Kas</span>
                    <h3>Rincian Transaksi</h3>
                  </div>
                  <div className="finance-tools">
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => window.print()}>
                      <Printer size={15} /> Cetak
                    </button>
                    <button type="button" className="btn btn--primary btn--sm" onClick={handleExport} disabled={filtered.length === 0}>
                      {downloaded ? <CheckCircle2 size={15} /> : <Download size={15} />} {downloaded ? 'CSV Diunduh' : 'Unduh CSV'}
                    </button>
                  </div>
                </div>

                <div className="finance-filters no-print">
                  <label className="filter-search">
                    <Search size={16} />
                    <input
                      type="search"
                      placeholder="Cari keterangan atau kategori…"
                      value={query}
                      onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
                      aria-label="Cari transaksi"
                    />
                  </label>
                  <label className="filter-select">
                    <span className="sr-only">Filter bulan</span>
                    <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setLimit(PAGE_SIZE); }}>
                      <option value="all">Semua bulan</option>
                      {monthOptions.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
                    </select>
                    <ChevronDown size={15} />
                  </label>
                  <label className="filter-select">
                    <span className="sr-only">Filter jenis transaksi</span>
                    <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setLimit(PAGE_SIZE); }}>
                      <option value="all">Semua jenis</option>
                      <option value="income">Pemasukan</option>
                      <option value="expense">Pengeluaran</option>
                    </select>
                    <ChevronDown size={15} />
                  </label>
                </div>

                {activeFilterLabel && (
                  <div className="finance-filter-summary no-print">
                    <span>Menampilkan {formatNumber(filtered.length)} transaksi: {activeFilterLabel}</span>
                    <span className="finance-filter-summary__totals">
                      <em className="is-income">+{formatRupiah(filteredIncome)}</em>
                      <em className="is-expense">−{formatRupiah(filteredExpense)}</em>
                    </span>
                    <button type="button" className="text-btn" onClick={resetFilters}>Hapus filter</button>
                  </div>
                )}

                <div className="table-scroll">
                  <table className="tx-table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Keterangan</th>
                        <th>Kategori</th>
                        <th className="tx-table__amount">Nominal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((tx) => (
                        <tr key={tx.id}>
                          <td data-label="Tanggal" className="tx-date">{formatDateShort(tx.date)}</td>
                          <td data-label="Keterangan" className="tx-desc">{tx.description}</td>
                          <td data-label="Kategori"><span className="badge badge--soft">{tx.category}</span></td>
                          <td data-label="Nominal" className={cn('tx-amount', tx.type === 'income' ? 'is-income' : 'is-expense')}>
                            <span className="tx-type-icon">
                              {tx.type === 'income' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                            </span>
                            {tx.type === 'income' ? '+' : '−'} {formatRupiah(tx.amount)}
                          </td>
                        </tr>
                      ))}
                      {visible.length === 0 && (
                        <tr>
                          <td colSpan={4}>
                            <div className="table-empty">
                              <FileSpreadsheet size={28} />
                              <strong>Tidak ada transaksi yang cocok</strong>
                              <span>Coba ubah filter atau kata pencarian.</span>
                              <button type="button" className="text-btn" onClick={resetFilters}>Tampilkan semua transaksi</button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {visible.length < filtered.length && (
                  <div className="table-more no-print">
                    <button type="button" className="btn btn--outline btn--sm" onClick={() => setLimit((v) => v + PAGE_SIZE)}>
                      Tampilkan lebih banyak ({formatNumber(filtered.length - visible.length)} lagi)
                    </button>
                  </div>
                )}
              </div>
            </div>

            <aside className="finance-side">
              <div className="card breakdown-card">
                <div className="card__head">
                  <div>
                    <span className="eyebrow">Rincian</span>
                    <h3>Ke Mana Dana Digunakan?</h3>
                  </div>
                </div>
                {summary.expenseByCategory.length === 0 ? (
                  <p className="muted-text">Belum ada pengeluaran tercatat.</p>
                ) : (
                  <div className="breakdown-list">
                    {summary.expenseByCategory.map((cat) => (
                      <div className="breakdown-item" key={cat.category}>
                        <div className="breakdown-item__top">
                          <span>{cat.category}</span>
                          <strong>{formatRupiah(cat.amount)}</strong>
                        </div>
                        <div className="breakdown-bar"><span style={{ width: `${Math.max(3, cat.share)}%` }} /></div>
                        <small>{cat.share.toFixed(1)}% dari total pengeluaran</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card breakdown-card">
                <div className="card__head">
                  <div>
                    <span className="eyebrow">Sumber Dana</span>
                    <h3>Dari Mana Dana Berasal?</h3>
                  </div>
                </div>
                {summary.incomeByCategory.length === 0 ? (
                  <p className="muted-text">Belum ada pemasukan tercatat.</p>
                ) : (
                  <div className="breakdown-list breakdown-list--income">
                    {summary.incomeByCategory.map((cat) => (
                      <div className="breakdown-item" key={cat.category}>
                        <div className="breakdown-item__top">
                          <span>{cat.category}</span>
                          <strong>{formatRupiah(cat.amount)}</strong>
                        </div>
                        <div className="breakdown-bar"><span style={{ width: `${Math.max(3, cat.share)}%` }} /></div>
                        <small>{cat.share.toFixed(1)}% dari total pemasukan</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {settings.qrisImageUrl && (
                <div className="card qris-card">
                  <div className="card__head">
                    <div>
                      <span className="eyebrow">Infaq Digital</span>
                      <h3>QRIS {settings.shortName || settings.mosqueName}</h3>
                    </div>
                    <span className="badge badge--gold"><QrCode size={13} /> QRIS</span>
                  </div>
                  <a
                    className="qris-card__media"
                    href={assetUrl(settings.qrisImageUrl)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Buka gambar QRIS ukuran penuh"
                  >
                    <img src={assetUrl(settings.qrisImageUrl)} alt={`QRIS ${settings.mosqueName}`} loading="lazy" />
                  </a>
                  <p className="qris-card__caption">
                    Pindai kode QRIS untuk berinfaq. Pastikan nama penerima pada aplikasi Anda adalah {settings.mosqueName}.
                  </p>
                  <a
                    className="text-link qris-card__link"
                    href={assetUrl(settings.qrisImageUrl)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Buka gambar QRIS <ArrowUpRight size={14} />
                  </a>
                </div>
              )}

              <div className="finance-note">
                <ShieldCheck size={20} />
                <div>
                  <strong>Komitmen Transparansi</strong>
                  <p>
                    Laporan ini disusun dari buku kas pengurus. Bukti transaksi tersedia di sekretariat masjid
                    dan dapat diperiksa oleh jamaah pada jam layanan.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
