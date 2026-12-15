import type { IncidentStatus } from '../../domain/incidentSchema';

interface StatusBadgeProps {
  status: IncidentStatus;
}

const STATUS_STYLE_MAP: Record<
  IncidentStatus,
  { background: string; color: string; borderColor: string }
> = {
  Terbuka: {
    background: 'var(--sem-danger-bg)',
    color: 'var(--sem-danger-text)',
    borderColor: 'var(--sem-danger-border)',
  },
  Investigasi: {
    background: 'var(--sem-warning-bg)',
    color: 'var(--sem-warning-text)',
    borderColor: 'var(--sem-warning-border)',
  },
  Selesai: {
    background: 'var(--sem-success-bg)',
    color: 'var(--sem-success-text)',
    borderColor: 'var(--sem-success-border)',
  },
  Ditutup: {
    background: 'var(--sem-neutral-bg)',
    color: 'var(--sem-neutral-text)',
    borderColor: 'var(--sem-neutral-border)',
  },
};

export const StatusBadge = ({ status }: StatusBadgeProps) => (
  <span
    style={STATUS_STYLE_MAP[status]}
    className="inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium leading-5"
  >
    {status}
  </span>
);
