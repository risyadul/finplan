import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatRupiah } from '@/lib/format';
import { tooltipContentStyle } from './chartTheme';

export interface DonutDatum {
  name: string;
  value: number;
  color: string;
}

export function DonutChart({
  data,
  total,
  height = 230,
}: {
  data: DonutDatum[];
  total: number;
  height?: number;
}) {
  const nonZero = data.filter((d) => d.value > 0);
  const slices = nonZero.length
    ? nonZero
    : [{ name: 'Belum ada data', value: 1, color: 'hsl(var(--muted))' }];

  return (
    <div className="relative" style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            innerRadius="64%"
            outerRadius="94%"
            paddingAngle={nonZero.length > 1 ? 2 : 0}
            stroke="none"
            startAngle={90}
            endAngle={-270}
          >
            {slices.map((d, i) => (
              <Cell key={i} fill={d.color} />
            ))}
          </Pie>
          {nonZero.length > 0 && (
            <Tooltip
              contentStyle={tooltipContentStyle}
              formatter={(value: number, name: string) => [formatRupiah(value), name]}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xs font-medium text-muted-foreground">Pengeluaran</span>
        <span className="font-display text-lg font-bold tnum">{formatRupiah(total)}</span>
      </div>
    </div>
  );
}
