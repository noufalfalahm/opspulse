import type { KpiMetricSummary } from '../../domain/kpiAggregator';
import { KpiCard } from './KpiCard';

interface KpiStripProps {
  metrics: KpiMetricSummary[];
}

export const KpiStrip = ({ metrics }: KpiStripProps) => (
  <section
    aria-label="Metrik operasional utama"
    className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
  >
    {metrics.map((metric) => (
      <KpiCard key={metric.id} metric={metric} />
    ))}
  </section>
);
