import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import type { ServiceMetricPoint } from '../../domain/kpiAggregator';

interface ServiceSlaChartProps {
  data: ServiceMetricPoint[];
}

interface SlaTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ServiceMetricPoint }>;
}

const SlaTooltip = ({ active, payload }: SlaTooltipProps) => {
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
      <p className="font-mono-tabular mt-1 text-[var(--text-secondary)]">
        SLA: <strong className="text-[var(--text-primary)]">{item.slaRate.toFixed(1)}%</strong>
      </p>
      <p className="font-mono-tabular text-[var(--text-secondary)]">
        MTTR:{' '}
        <strong className="text-[var(--text-primary)]">
          {formatDurationMinutes(item.avgDuration)}
        </strong>
      </p>
    </div>
  );
};

export const ServiceSlaChart = ({ data }: ServiceSlaChartProps) => (
  <section className="surface-card p-5 lg:col-span-7">
    <h2 className="text-sm font-semibold text-[var(--text-primary)]">
      Tingkat kepatuhan SLA per layanan
    </h2>
    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
      Persentase insiden yang terselesaikan dalam batas target prioritas
    </p>
    <div className="mt-4 h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--chart-grid)" />
          <XAxis
            type="number"
            domain={[0, 100]}
            unit="%"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono' }}
          />
          <YAxis
            type="category"
            dataKey="shortLabel"
            width={76}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          />
          <Tooltip content={<SlaTooltip />} cursor={{ fill: 'var(--bg-hover)' }} />
          <Bar
            dataKey="slaRate"
            fill="var(--accent-primary)"
            radius={[0, 4, 4, 0]}
            barSize={20}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>
);
