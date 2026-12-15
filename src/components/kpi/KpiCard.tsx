import {
  Activity,
  AlertOctagon,
  Clock,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { KpiMetricSummary } from '../../domain/kpiAggregator';

interface KpiCardProps {
  metric: KpiMetricSummary;
}

const KPI_ICON_MAP = {
  total: Activity,
  open: AlertOctagon,
  mttr: Clock,
  sla: ShieldCheck,
};

export const KpiCard = ({ metric }: KpiCardProps) => {
  const Icon = KPI_ICON_MAP[metric.id];
  const hasTrend = metric.trendPercent !== null;
  const TrendIcon =
    metric.trendPercent !== null && metric.trendPercent < 0 ? TrendingDown : TrendingUp;

  const trendStyle = !hasTrend
    ? {
        backgroundColor: 'var(--sem-neutral-bg)',
        color: 'var(--sem-neutral-text)',
      }
    : metric.isPositiveTrend
      ? {
          backgroundColor: 'var(--sem-success-bg)',
          color: 'var(--sem-success-text)',
        }
      : {
          backgroundColor: 'var(--sem-danger-bg)',
          color: 'var(--sem-danger-text)',
        };

  return (
    <article className="surface-card-interactive flex flex-col justify-between p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{metric.label}</span>
        <span
          className="flex h-8 w-8 items-center justify-center rounded-[6px] border"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>

      <p className="font-mono-tabular mt-3 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
        {metric.formattedValue}
      </p>

      <div className="mt-3 flex items-center gap-2 text-xs">
        <span
          style={trendStyle}
          className="font-mono-tabular inline-flex items-center gap-1 rounded-[6px] px-1.5 py-0.5 font-medium"
        >
          {hasTrend && <TrendIcon size={12} strokeWidth={1.75} aria-hidden="true" />}
          {metric.trendDisplay}
        </span>
        <span className="truncate text-[var(--text-muted)]">{metric.trendLabel}</span>
      </div>
    </article>
  );
};
