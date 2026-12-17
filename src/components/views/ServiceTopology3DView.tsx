import { useMemo, useState } from 'react';
import { Activity, AlertOctagon, CheckCircle2, Filter } from 'lucide-react';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import {
  INCIDENT_SERVICES,
  isIncidentOpen,
  isIncidentWithinSla,
  type IncidentRecord,
  type IncidentService,
} from '../../domain/incidentSchema';
import { StatusBadge } from '../feedback/StatusBadge';
import { TopologyCityCanvas, type ServiceNodeStats } from './TopologyCityCanvas';
import { TopologyTelemetryStrip } from './TopologyTelemetryStrip';

interface ServiceTopology3DViewProps {
  incidents: IncidentRecord[];
  onInspectIncident: (incident: IncidentRecord) => void;
}

const calcAverageMttr = (items: IncidentRecord[]): number => {
  if (items.length === 0) return 0;
  const total = items.reduce((sum, item) => sum + item.durationMinutes, 0);
  return Math.round(total / items.length);
};

const calcSlaRate = (items: IncidentRecord[]): number => {
  if (items.length === 0) return 100;
  const compliant = items.filter(isIncidentWithinSla).length;
  return Number(((compliant / items.length) * 100).toFixed(1));
};

export const ServiceTopology3DView = ({
  incidents,
  onInspectIncident,
}: ServiceTopology3DViewProps) => {
  const [selectedService, setSelectedService] = useState<IncidentService>('API Gateway');
  const [focusFaultyOnly, setFocusFaultyOnly] = useState(false);

  const statsByService = useMemo(() => {
    const map = new Map<IncidentService, ServiceNodeStats>();
    INCIDENT_SERVICES.forEach((service) => {
      const items = incidents.filter((item) => item.service === service);
      const openItems = items.filter((item) => isIncidentOpen(item.status));
      map.set(service, {
        total: items.length,
        open: openItems.length,
        hasCritical: openItems.some((item) => item.priority === 'Kritis'),
        avgMttr: calcAverageMttr(items),
        slaRate: calcSlaRate(items),
        items,
      });
    });
    return map;
  }, [incidents]);

  const openIncidents = incidents.filter((item) => isIncidentOpen(item.status));
  const totalFiring = openIncidents.length;
  const criticalOpenCount = openIncidents.filter((item) => item.priority === 'Kritis').length;
  const healthyServicesCount = INCIDENT_SERVICES.filter(
    (service) => (statsByService.get(service)?.open ?? 0) === 0,
  ).length;
  const globalSlaRate = incidents.length === 0 ? 100 : calcSlaRate(incidents);
  const activeStats = statsByService.get(selectedService);

  return (
    <div className="space-y-5">
      <TopologyTelemetryStrip
        healthyServicesCount={healthyServicesCount}
        totalServicesCount={INCIDENT_SERVICES.length}
        totalFiring={totalFiring}
        criticalOpenCount={criticalOpenCount}
        globalSlaRate={globalSlaRate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="surface-card relative overflow-hidden p-5 lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Peta topologi layanan 3D
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {criticalOpenCount > 1
                  ? `${criticalOpenCount} alert kritis aktif — status siaga tinggi`
                  : 'Pemantauan status 8 layanan secara realtime'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFocusFaultyOnly((prev) => !prev)}
                aria-pressed={focusFaultyOnly}
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium active:scale-[0.97]"
                style={
                  focusFaultyOnly
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-stroke)',
                        color: 'var(--accent-stroke)',
                      }
                    : {
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }
                }
              >
                <Filter size={12} strokeWidth={1.75} />
                Sorot bermasalah
              </button>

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
          </div>

          <TopologyCityCanvas
            selectedService={selectedService}
            isHighAlert={criticalOpenCount > 1}
            focusFaultyOnly={focusFaultyOnly}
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

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div
              className="rounded-[6px] border px-3 py-2"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <p className="text-[11px] text-[var(--text-muted)]">MTTR layanan</p>
              <p className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {formatDurationMinutes(activeStats?.avgMttr ?? 0)}
              </p>
            </div>
            <div
              className="rounded-[6px] border px-3 py-2"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <p className="text-[11px] text-[var(--text-muted)]">SLA layanan</p>
              <p className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                {(activeStats?.slaRate ?? 100).toFixed(1)}%
              </p>
            </div>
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
    </div>
  );
};
