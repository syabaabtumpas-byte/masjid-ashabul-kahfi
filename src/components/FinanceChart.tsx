import { formatCompactRupiah, formatRupiah, type MonthlyFinance } from '../lib/format';

export function FinanceChart({
  monthly,
  compact = false,
}: {
  monthly: MonthlyFinance[];
  compact?: boolean;
}) {
  const max = Math.max(1, ...monthly.flatMap((m) => [m.income, m.expense]));
  return (
    <div className={`fin-chart ${compact ? 'fin-chart--compact' : ''}`}>
      <div className="fin-chart__plot" role="img" aria-label="Grafik pemasukan dan pengeluaran enam bulan terakhir">
        {monthly.map((m) => {
          const incomeHeight = Math.max(2, (m.income / max) * 100);
          const expenseHeight = Math.max(2, (m.expense / max) * 100);
          return (
            <div className="fin-chart__col" key={m.key}>
              <div className="fin-chart__bars">
                <div
                  className="fin-chart__bar fin-chart__bar--income"
                  style={{ height: `${incomeHeight}%` }}
                  title={`Pemasukan ${m.label} ${m.year}: ${formatRupiah(m.income)}`}
                >
                  {!compact && <span>{formatCompactRupiah(m.income)}</span>}
                </div>
                <div
                  className="fin-chart__bar fin-chart__bar--expense"
                  style={{ height: `${expenseHeight}%` }}
                  title={`Pengeluaran ${m.label} ${m.year}: ${formatRupiah(m.expense)}`}
                >
                  {!compact && <span>{formatCompactRupiah(m.expense)}</span>}
                </div>
              </div>
              <span className="fin-chart__label">{m.label}</span>
            </div>
          );
        })}
      </div>
      <div className="fin-chart__legend">
        <span><i className="legend-dot legend-dot--income" /> Pemasukan</span>
        <span><i className="legend-dot legend-dot--expense" /> Pengeluaran</span>
      </div>
    </div>
  );
}
