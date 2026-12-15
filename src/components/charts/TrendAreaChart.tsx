import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate, formatDurationMinutes } from '../../domain/incidentCalendar';
import type { TimeSeriesPoint } from '../../domain/kpiAggregator';

interface TrendAreaChartProps {
  data: TimeSeriesPoint[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TimeSeriesPoint }>;
}

const TrendTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div
      className="rounded-[6px] border px-3 py-2 text-xs shadow-md"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hover)',
      }}
    >
      <p className="font-medium text-[var(--text-primary)]">{formatDisplayDate(point.dateKey)}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--text-secondary)]">Jumlah insiden</span>
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {point.incidents}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--text-secondary)]">Rata-rata durasi</span>
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {formatDurationMinutes(point.avgDuration)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const TrendAreaChart = ({ data }: TrendAreaChartProps) => (
  <section className="surface-card flex flex-col p-5 lg:col-span-8">
    <div className="mb-4 flex items-baseline justify-between gap-2">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Tren kejadian insiden
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Frekuensi insiden harian sesuai filter global aktif
        </p>
      </div>
      <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
        {data.length} hari tercatat
      </span>
    </div>

    {data.length === 0 ? (
      <div className="flex h-[240px] items-center justify-center text-xs text-[var(--text-muted)]">
        Belum ada titik data pada rentang terpilih.
      </div>
    ) : (
      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="incidentCobaltGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent-stroke)" stopOpacity={0.28} />
                <stop offset="95%" stopColor="var(--accent-stroke)" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              dy={8}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            />
            <Tooltip content={<TrendTooltip />} />
            <Area
              type="monotone"
              dataKey="incidents"
              stroke="var(--accent-stroke)"
              strokeWidth={2}
              fill="url(#incidentCobaltGradient)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    )}
  </section>
);
