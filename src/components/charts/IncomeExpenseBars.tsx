import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { MONTHS_SHORT } from '@/lib/constants';
import { formatCompact, formatRupiah } from '@/lib/format';
import { tooltipContentStyle, axisTick } from './chartTheme';

export interface MonthBars {
  pemasukan: number;
  pengeluaran: number;
}

export function IncomeExpenseBars({
  months,
  height = 280,
}: {
  months: MonthBars[]; // length 12
  height?: number;
}) {
  const data = months.map((m, i) => ({
    name: MONTHS_SHORT[i],
    Pemasukan: m.pemasukan,
    Pengeluaran: m.pengeluaran,
  }));

  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} barCategoryGap="22%" margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 3" />
          <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={false} />
          <YAxis
            tickFormatter={(v: number) => formatCompact(v)}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
            contentStyle={tooltipContentStyle}
            formatter={(value: number, name: string) => [formatRupiah(value), name]}
          />
          <Legend
            iconType="circle"
            wrapperStyle={{ fontSize: 12, fontWeight: 600, paddingTop: 8 }}
          />
          <Bar dataKey="Pemasukan" fill="hsl(var(--secondary))" radius={[6, 6, 0, 0]} maxBarSize={22} />
          <Bar dataKey="Pengeluaran" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
