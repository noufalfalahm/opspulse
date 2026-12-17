import { BellRing, ShieldCheck } from 'lucide-react';
import type { IncidentService } from '../../domain/incidentSchema';

export interface FiringServiceSummary {
  service: IncidentService;
  open: number;
  hasCritical: boolean;
}

interface TopologyAlertOverlayProps {
  firingServices: FiringServiceSummary[];
  onFocusService: (service: IncidentService) => void;
}

export const TopologyAlertOverlay = ({
  firingServices,
  onFocusService,
}: TopologyAlertOverlayProps) => {
  const totalOpen = firingServices.reduce((sum, item) => sum + item.open, 0);
  const hasCritical = firingServices.some((item) => item.hasCritical);

  if (totalOpen === 0) {
    return (
      <div
        className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-[11px] font-medium backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(18, 18, 21, 0.86)',
          borderColor: 'rgba(59, 130, 246, 0.35)',
          color: '#93c5fd',
        }}
      >
        <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
        <span>Semua 8 node normal</span>
      </div>
    );
  }

  const primary =
    firingServices.find((item) => item.hasCritical) ?? firingServices[0];
  const accentColor = hasCritical ? '#ef4444' : '#f59e0b';
  const textColor = hasCritical ? '#fecaca' : '#fde68a';
  const borderColor = hasCritical ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 158, 11, 0.5)';
  const label =
    firingServices.length === 1
      ? `${totalOpen} alert menyala · ${primary.service}`
      : `${totalOpen} alert menyala · ${firingServices.length} layanan`;

  return (
    <button
      type="button"
      onClick={() => onFocusService(primary.service)}
      title={`Klik untuk fokus ke ${primary.service}`}
      className="absolute left-3 top-3 z-20 inline-flex items-center gap-2 rounded-[6px] border px-3 py-1.5 text-[11px] font-medium shadow-lg backdrop-blur-md transition-transform hover:scale-[1.01] active:scale-[0.98]"
      style={{
        backgroundColor: 'rgba(18, 18, 21, 0.9)',
        borderColor,
        color: textColor,
        boxShadow: `0 0 18px ${hasCritical ? 'rgba(239,68,68,0.28)' : 'rgba(245,158,11,0.24)'}`,
      }}
    >
      <span className="relative flex h-2.5 w-2.5 items-center justify-center">
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
          style={{ backgroundColor: accentColor }}
        />
        <span
          className="relative inline-flex h-2 w-2 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
      </span>
      <BellRing
        size={13}
        strokeWidth={1.9}
        className="topo-bell-ring shrink-0"
        style={{ color: accentColor }}
        aria-hidden="true"
      />
      <span className="font-mono-tabular">{label}</span>
    </button>
  );
};
