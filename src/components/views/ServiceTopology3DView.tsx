import { useMemo, useState } from 'react';
import { Activity, AlertOctagon, CheckCircle2 } from 'lucide-react';
import {
  INCIDENT_SERVICES,
  isIncidentOpen,
  type IncidentRecord,
  type IncidentService,
} from '../../domain/incidentSchema';
import { StatusBadge } from '../feedback/StatusBadge';
import {
  TopologyCityCanvas,
  type ServiceNodeStats,
  type TopologyBackdropTheme,
} from './TopologyCityCanvas';

interface ServiceTopology3DViewProps {
  incidents: IncidentRecord[];
  onInspectIncident: (incident: IncidentRecord) => void;
}

export const ServiceTopology3DView = ({
  incidents,
  onInspectIncident,
}: ServiceTopology3DViewProps) => {
  const [selectedService, setSelectedService] = useState<IncidentService>('API Gateway');

  const statsByService = useMemo(() => {
    const map = new Map<IncidentService, ServiceNodeStats>();
    INCIDENT_SERVICES.forEach((service) => {
      const items = incidents.filter((item) => item.service === service);
      const openItems = items.filter((item) => isIncidentOpen(item.status));
      map.set(service, {
        total: items.length,
        open: openItems.length,
        hasCritical: openItems.some((item) => item.priority === 'Kritis'),
        items,
      });
    });
    return map;
  }, [incidents]);

  const openIncidents = incidents.filter((item) => isIncidentOpen(item.status));
  const totalFiring = openIncidents.length;
  const criticalOpenCount = openIncidents.filter((item) => item.priority === 'Kritis').length;
  const resolvedBackdrop: TopologyBackdropTheme = criticalOpenCount > 1 ? 'ghost' : 'angel';

  const activeStats = statsByService.get(selectedService);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="surface-card relative overflow-hidden p-5 lg:col-span-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Peta topologi layanan 3D
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {resolvedBackdrop === 'ghost'
                ? `${criticalOpenCount} alert kritis aktif — mode siaga tinggi`
                : 'Klik gedung layanan untuk melihat daftar alert aktif secara realtime'}
            </p>
          </div>

          <span
            className="font-mono-tabular inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium"
            style={{
              backgroundColor: totalFiring > 0 ? 'var(--sem-danger-bg)' : 'var(--sem-success-bg)',
              borderColor:
                totalFiring > 0 ? 'var(--sem-danger-border)' : 'var(--sem-success-border)',
              color: totalFiring > 0 ? 'var(--sem-danger-text)' : 'var(--sem-success-text)',
            }}
          >
            {totalFiring > 0 ? (
              <AlertOctagon size={13} strokeWidth={1.75} />
            ) : (
              <CheckCircle2 size={13} strokeWidth={1.75} />
            )}
            {totalFiring} firing
          </span>
        </div>

        <TopologyCityCanvas
          selectedService={selectedService}
          backdropTheme={resolvedBackdrop}
          statsByService={statsByService}
          onSelectService={setSelectedService}
        />
      </section>

      <section className="surface-card flex flex-col p-5 lg:col-span-4">
        <div
          className="flex items-center justify-between gap-2 border-b pb-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">{selectedService}</h3>
            <p className="font-mono-tabular mt-0.5 text-xs text-[var(--text-muted)]">
              {activeStats?.open ?? 0} aktif · {activeStats?.total ?? 0} total insiden
            </p>
          </div>
          <Activity size={16} strokeWidth={1.75} className="text-[var(--accent-stroke)]" />
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
          {!activeStats || activeStats.items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              Tidak ada insiden pada layanan {selectedService}.
            </p>
          ) : (
            activeStats.items.slice(0, 8).map((incident) => (
              <button
                key={incident.id}
                type="button"
                onClick={() => onInspectIncident(incident)}
                className="flex w-full items-start justify-between gap-2 rounded-[6px] border p-3 text-left hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="min-w-0">
                  <span className="font-mono-tabular text-[11px] font-medium text-[var(--accent-stroke)]">
                    {incident.code}
                  </span>
                  <p className="mt-0.5 truncate text-xs font-medium text-[var(--text-primary)]">
                    {incident.title}
                  </p>
                </div>
                <StatusBadge status={incident.status} />
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
