import { Activity, AlertOctagon, CheckCircle2, ShieldCheck } from 'lucide-react';

interface TopologyTelemetryStripProps {
  healthyServicesCount: number;
  totalServicesCount: number;
  totalFiring: number;
  criticalOpenCount: number;
  globalSlaRate: number;
}

export const TopologyTelemetryStrip = ({
  healthyServicesCount,
  totalServicesCount,
  totalFiring,
  criticalOpenCount,
  globalSlaRate,
}: TopologyTelemetryStripProps) => {
  const items = [
    {
      id: 'healthy',
      label: 'Layanan sehat',
      value: `${healthyServicesCount}/${totalServicesCount}`,
      icon: CheckCircle2,
      tone: {
        bg: 'var(--sem-success-bg)',
        border: 'var(--sem-success-border)',
        color: 'var(--sem-success-text)',
      },
    },
    {
      id: 'firing',
      label: 'Firing aktif',
      value: String(totalFiring),
      icon: Activity,
      tone:
        totalFiring > 0
          ? {
              bg: 'var(--sem-warning-bg)',
              border: 'var(--sem-warning-border)',
              color: 'var(--sem-warning-text)',
            }
          : {
              bg: 'var(--accent-soft)',
              border: 'var(--border-hover)',
              color: 'var(--accent-stroke)',
            },
    },
    {
      id: 'critical',
      label: 'Alert kritis',
      value: String(criticalOpenCount),
      icon: AlertOctagon,
      tone:
        criticalOpenCount > 0
          ? {
              bg: 'var(--sem-danger-bg)',
              border: 'var(--sem-danger-border)',
              color: 'var(--sem-danger-text)',
            }
          : {
              bg: 'var(--bg-elevated)',
              border: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            },
    },
    {
      id: 'sla',
      label: 'Kepatuhan SLA',
      value: `${globalSlaRate.toFixed(1)}%`,
      icon: ShieldCheck,
      tone: {
        bg: 'var(--accent-soft)',
        border: 'var(--border-hover)',
        color: 'var(--accent-stroke)',
      },
    },
  ];

  return (
    <section
      aria-label="Ringkasan telemetri topologi"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.id}
            className="surface-card flex items-center justify-between gap-3 px-4 py-3.5"
          >
            <div>
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">{item.label}</p>
              <p className="font-mono-tabular mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {item.value}
              </p>
            </div>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border"
              style={{
                backgroundColor: item.tone.bg,
                borderColor: item.tone.border,
                color: item.tone.color,
              }}
            >
              <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
        );
      })}
    </section>
  );
};
