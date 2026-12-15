import { Eye, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatDurationMinutes } from '../../domain/incidentCalendar';
import type { IncidentRecord } from '../../domain/incidentSchema';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';

interface IncidentMobileCardProps {
  incident: IncidentRecord;
  canMutate: boolean;
  onInspect: (incident: IncidentRecord) => void;
  onEdit: (incident: IncidentRecord) => void;
  onDelete: (incident: IncidentRecord) => void;
}

export const IncidentMobileCard = ({
  incident,
  canMutate,
  onInspect,
  onEdit,
  onDelete,
}: IncidentMobileCardProps) => (
  <article
    className="border-b p-4 last:border-b-0"
    style={{ borderColor: 'var(--border-subtle)' }}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <span className="font-mono-tabular text-xs font-medium text-[var(--accent-stroke)]">
          {incident.code}
        </span>
        <h3 className="mt-1 text-sm font-medium text-[var(--text-primary)]">{incident.title}</h3>
      </div>
      <StatusBadge status={incident.status} />
    </div>

    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
      <PriorityBadge priority={incident.priority} />
      <span>{incident.service}</span>
      <span className="font-mono-tabular">{formatDisplayDate(incident.occurredAt)}</span>
      <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
        {formatDurationMinutes(incident.durationMinutes)}
      </span>
    </div>

    <div className="mt-3 flex items-center justify-between gap-2">
      <span className="text-xs text-[var(--text-muted)]">PIC: {incident.assignee}</span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onInspect(incident)}
          aria-label={`Lihat detail ${incident.code}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
        >
          <Eye size={16} strokeWidth={1.75} />
        </button>
        {canMutate && (
          <>
            <button
              type="button"
              onClick={() => onEdit(incident)}
              aria-label={`Ubah ${incident.code}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <Pencil size={16} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(incident)}
              aria-label={`Hapus ${incident.code}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--sem-danger-bg)] hover:text-[var(--sem-danger-text)] active:scale-[0.97]"
            >
              <Trash2 size={16} strokeWidth={1.75} />
            </button>
          </>
        )}
      </div>
    </div>
  </article>
);
