import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  Filter,
  Maximize2,
  Minimize2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [panelQuery, setPanelQuery] = useState('');
  const [panelActiveOnly, setPanelActiveOnly] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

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
  const sortedActiveItems = useMemo(() => {
    if (!activeStats) return [];
    const normalizedQuery = panelQuery.trim().toLowerCase();
    return [...activeStats.items]
      .filter((item) => {
        if (panelActiveOnly && !isIncidentOpen(item.status)) return false;
        if (!normalizedQuery) return true;
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.code.toLowerCase().includes(normalizedQuery) ||
          item.assignee.toLowerCase().includes(normalizedQuery) ||
          item.status.toLowerCase().includes(normalizedQuery) ||
          item.summary.toLowerCase().includes(normalizedQuery)
        );
      })
      .sort((left, right) => {
        const leftOpen = isIncidentOpen(left.status) ? 0 : 1;
        const rightOpen = isIncidentOpen(right.status) ? 0 : 1;
        if (leftOpen !== rightOpen) return leftOpen - rightOpen;
        const leftCrit = left.priority === 'Kritis' ? 0 : 1;
        const rightCrit = right.priority === 'Kritis' ? 0 : 1;
        if (leftCrit !== rightCrit) return leftCrit - rightCrit;
        return right.updatedAt.localeCompare(left.updatedAt);
      });
  }, [activeStats, panelQuery, panelActiveOnly]);

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-40 flex flex-col gap-4 overflow-hidden bg-[var(--bg-canvas)] p-4 sm:p-5'
          : 'flex flex-col gap-4 lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-hidden'
      }
    >
      <div className="shrink-0">
        <TopologyTelemetryStrip
          healthyServicesCount={healthyServicesCount}
          totalServicesCount={INCIDENT_SERVICES.length}
          totalFiring={totalFiring}
          criticalOpenCount={criticalOpenCount}
          globalSlaRate={globalSlaRate}
        />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="surface-card relative flex min-h-0 flex-col overflow-hidden p-4 lg:col-span-8">
          <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2">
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

              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                aria-pressed={isFullscreen}
                className="inline-flex min-h-[30px] items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium active:scale-[0.97]"
                style={
                  isFullscreen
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
                {isFullscreen ? (
                  <>
                    <Minimize2 size={12} strokeWidth={1.75} />
                    Keluar layar penuh
                  </>
                ) : (
                  <>
                    <Maximize2 size={12} strokeWidth={1.75} />
                    Layar penuh
                  </>
                )}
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

        <section className="surface-card flex max-h-[520px] min-h-0 flex-col overflow-hidden p-4 lg:col-span-4 lg:max-h-none">
          <div
            className="flex shrink-0 items-center justify-between gap-2 border-b pb-3"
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

          <div className="mt-3 grid shrink-0 grid-cols-2 gap-2.5">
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

          <div className="mt-3 flex shrink-0 items-center gap-2">
            <div className="relative flex-1">
              <Search
                size={13}
                strokeWidth={1.75}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={panelQuery}
                onChange={(e) => setPanelQuery(e.target.value)}
                placeholder={`Cari di ${selectedService}...`}
                aria-label={`Cari insiden pada layanan ${selectedService}`}
                className="h-[34px] w-full rounded-[6px] border pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              />
              {panelQuery && (
                <button
                  type="button"
                  onClick={() => setPanelQuery('')}
                  aria-label="Hapus pencarian insiden"
                  className="absolute right-1.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <X size={12} strokeWidth={1.75} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPanelActiveOnly((prev) => !prev)}
              aria-pressed={panelActiveOnly}
              className="inline-flex h-[34px] shrink-0 items-center rounded-[6px] border px-2.5 text-[11px] font-medium active:scale-[0.97]"
              style={
                panelActiveOnly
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
              Aktif
            </button>
          </div>

          <div className="mt-2.5 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
            {sortedActiveItems.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                {panelQuery.trim() || panelActiveOnly
                  ? `Tidak ada insiden cocok di ${selectedService}.`
                  : `Tidak ada insiden pada layanan ${selectedService}.`}
              </p>
            ) : (
              sortedActiveItems.map((incident) => (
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
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tabular text-[11px] font-medium text-[var(--accent-stroke)]">
                        {incident.code}
                      </span>
                      {incident.status === 'Investigasi' && (
                        <span className="truncate text-[10px] text-[var(--text-muted)]">
                          · {incident.assignee}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--text-primary)]">
                      {incident.title}
                    </p>
                    {isIncidentOpen(incident.status) && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--accent-stroke)]">
                        <ShieldCheck size={11} strokeWidth={1.75} aria-hidden="true" />
                        Klik untuk panduan &amp; solusi
                      </span>
                    )}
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
