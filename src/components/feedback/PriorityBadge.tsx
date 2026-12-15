import type { IncidentPriority } from '../../domain/incidentSchema';

interface PriorityBadgeProps {
  priority: IncidentPriority;
}

const PRIORITY_STYLE_MAP: Record<
  IncidentPriority,
  { background: string; color: string; borderColor: string }
> = {
  Kritis: {
    background: 'var(--sem-danger-bg)',
    color: 'var(--sem-danger-text)',
    borderColor: 'var(--sem-danger-border)',
  },
  Tinggi: {
    background: 'var(--sem-warning-bg)',
    color: 'var(--sem-warning-text)',
    borderColor: 'var(--sem-warning-border)',
  },
  Sedang: {
    background: 'var(--accent-soft)',
    color: 'var(--accent-stroke)',
    borderColor: 'var(--border-hover)',
  },
  Rendah: {
    background: 'var(--sem-neutral-bg)',
    color: 'var(--sem-neutral-text)',
    borderColor: 'var(--sem-neutral-border)',
  },
};

export const PriorityBadge = ({ priority }: PriorityBadgeProps) => (
  <span
    style={PRIORITY_STYLE_MAP[priority]}
    className="inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium leading-5"
  >
    {priority}
  </span>
);
