import { Eye, Pencil, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatDurationMinutes } from '../../domain/incidentCalendar';
import { isIncidentWithinSla, type IncidentRecord } from '../../domain/incidentSchema';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';

interface IncidentTableRowProps {
  incident: IncidentRecord;
  canMutate: boolean;
  onInspect: (incident: IncidentRecord) => void;
  onEdit: (incident: IncidentRecord) => void;
  onDelete: (incident: IncidentRecord) => void;
}

export const IncidentTableRow = ({
  incident,
  canMutate,
  onInspect,
  onEdit,
  onDelete,
}: IncidentTableRowProps) => {
  const slaCompliant = isIncidentWithinSla(incident);

  return (
    <tr
      className="border-b hover:bg-[var(--bg-hover)]"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <td className="font-mono-tabular whitespace-nowrap px-3 py-3 text-xs font-medium text-[var(--accent-stroke)] xl:px-4">
        <button type="button" onClick={() => onInspect(incident)} className="hover:underline">
          {incident.code}
        </button>
      </td>
      <td className="max-w-[190px] px-3 py-3 xl:max-w-[270px] xl:px-4">
        <p className="truncate text-xs font-medium text-[var(--text-primary)]">{incident.title}</p>
        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
          PIC: {incident.assignee}
        </p>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-xs text-[var(--text-secondary)] xl:px-4">
        {incident.service}
      </td>
      <td className="whitespace-nowrap px-3 py-3 xl:px-4">
        <PriorityBadge priority={incident.priority} />
      </td>
      <td className="whitespace-nowrap px-3 py-3 xl:px-4">
        <StatusBadge status={incident.status} />
      </td>
      <td className="font-mono-tabular whitespace-nowrap px-3 py-3 text-xs text-[var(--text-secondary)] xl:px-4">
        {formatDisplayDate(incident.occurredAt)}
      </td>
      <td className="font-mono-tabular whitespace-nowrap px-3 py-3 text-right text-xs xl:px-4">
        <span
          className="font-medium"
          style={{ color: slaCompliant ? 'var(--text-primary)' : 'var(--sem-danger-text)' }}
        >
          {formatDurationMinutes(incident.durationMinutes)}
        </span>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-right xl:px-4">
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onInspect(incident)}
            aria-label={`Lihat detail ${incident.code}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <Eye size={15} strokeWidth={1.75} />
          </button>
          {canMutate && (
            <>
              <button
                type="button"
                onClick={() => onEdit(incident)}
                aria-label={`Ubah ${incident.code}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <Pencil size={15} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => onDelete(incident)}
                aria-label={`Hapus ${incident.code}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--sem-danger-bg)] hover:text-[var(--sem-danger-text)] active:scale-[0.97]"
              >
                <Trash2 size={15} strokeWidth={1.75} />
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
};
