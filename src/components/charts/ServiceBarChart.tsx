import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import type { ServiceMetricPoint } from '../../domain/kpiAggregator';

interface ServiceBarChartProps {
  data: ServiceMetricPoint[];
}

interface BarTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ServiceMetricPoint }>;
}

const ServiceTooltip = ({ active, payload }: BarTooltipProps) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div
      className="rounded-[6px] border px-3 py-2 text-xs shadow-md"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-hover)',
      }}
    >
      <p className="font-medium text-[var(--text-primary)]">{item.service}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--text-secondary)]">Insiden</span>
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {item.count}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--text-secondary)]">MTTR</span>
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {formatDurationMinutes(item.avgDuration)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[var(--text-secondary)]">Kepatuhan SLA</span>
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {item.slaRate.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export const ServiceBarChart = ({ data }: ServiceBarChartProps) => {
  const hasAnyCount = data.some((item) => item.count > 0);
  const maxCount = Math.max(...data.map((item) => item.count), 1);

  return (
    <section className="surface-card flex flex-col p-5 lg:col-span-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Distribusi per layanan
        </h2>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Perbandingan volume insiden antar sistem
        </p>
      </div>

      {!hasAnyCount ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-[var(--text-muted)]">
          Tidak ada insiden untuk dibandingkan.
        </div>
      ) : (
        <div className="h-[248px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 2, right: 12, left: 6, bottom: 2 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--chart-grid)" />
              <XAxis
                type="number"
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={68}
                interval={0}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              />
              <Tooltip content={<ServiceTooltip />} cursor={{ fill: 'var(--bg-hover)' }} />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={14} isAnimationActive={false}>
                {data.map((entry) => (
                  <Cell
                    key={entry.service}
                    fill={
                      entry.count === maxCount
                        ? 'var(--accent-primary)'
                        : 'var(--accent-stroke)'
                    }
                    fillOpacity={entry.count === maxCount ? 1 : 0.65}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};
