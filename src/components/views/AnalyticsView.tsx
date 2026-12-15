import { AArrowDown } from 'lucide-react';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import type { IncidentRecord } from '../../domain/incidentSchema';
import type {
  PriorityBreakdownPoint,
  ServiceMetricPoint,
  StatusBreakdownPoint,
} from '../../domain/kpiAggregator';
import { ServiceSlaChart } from '../charts/ServiceSlaChart';
import { EmptyStatePanel } from '../feedback/EmptyStatePanel';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';

interface AnalyticsViewProps {
  totalDatasetCount: number;
  activeIncidents: IncidentRecord[];
  serviceBreakdown: ServiceMetricPoint[];
  priorityBreakdown: PriorityBreakdownPoint[];
  statusBreakdown: StatusBreakdownPoint[];
  canMutate: boolean;
  isMutating: boolean;
  onInspect: (incident: IncidentRecord) => void;
  onResetFilters: () => void;
  onCreateNew: () => void;
  onImportCsv: () => void;
}

export const AnalyticsView = ({
  totalDatasetCount,
  activeIncidents,
  serviceBreakdown,
  priorityBreakdown,
  statusBreakdown,
  canMutate,
  isMutating,
  onInspect,
  onResetFilters,
  onCreateNew,
  onImportCsv,
}: AnalyticsViewProps) => {
  if (totalDatasetCount === 0) {
    return (
      <section className="surface-card">
        <EmptyStatePanel
          mode="empty-dataset"
          canMutate={canMutate}
          isMutating={isMutating}
          onCreateNew={onCreateNew}
          onImportCsv={onImportCsv}
        />
      </section>
    );
  }

  if (activeIncidents.length === 0) {
    return (
      <section className="surface-card">
        <EmptyStatePanel mode="empty-search" onResetFilters={onResetFilters} />
      </section>
    );
  }

  const slowestIncidents = [...activeIncidents]
    .sort((left, right) => right.durationMinutes - left.durationMinutes)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ServiceSlaChart data={serviceBreakdown} />

        <div className="grid grid-cols-1 gap-6 lg:col-span-5">
          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Komposisi prioritas
            </h2>
            <div className="mt-4 space-y-3">
              {priorityBreakdown.map((item) => (
                <div key={item.priority} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <PriorityBadge priority={item.priority} />
                    <span className="font-mono-tabular text-[var(--text-secondary)]">
                      {item.count} ({item.sharePercent}%)
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.sharePercent}%`,
                        backgroundColor: 'var(--accent-stroke)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface-card p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Distribusi status</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {statusBreakdown.map((item) => (
                <div
                  key={item.status}
                  className="rounded-[6px] border p-3"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <StatusBadge status={item.status} />
                  <p className="font-mono-tabular mt-2 text-lg font-semibold text-[var(--text-primary)]">
                    {item.count}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                    {item.sharePercent}% dari aktif
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="surface-card overflow-hidden">
        <div className="border-b px-5 py-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Insiden dengan durasi penanganan terlama
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Lima insiden dengan waktu resolusi tertinggi pada filter aktif
          </p>
        </div>
        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          {slowestIncidents.map((incident) => (
            <button
              key={incident.id}
              type="button"
              onClick={() => onInspect(incident)}
              className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[var(--bg-hover)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-xs font-medium text-[var(--accent-stroke)]">
                    {incident.code}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">{incident.service}</span>
                </div>
                <p className="mt-0.5 truncate text-xs font-medium text-[var(--text-primary)]">
                  {incident.title}
                </p>
              </div>
              <span className="font-mono-tabular shrink-0 text-xs font-semibold text-[var(--text-primary)]">
                {formatDurationMinutes(incident.durationMinutes)}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

 
