import { useEffect } from 'react';
import { CheckCircle2, Pencil, ShieldAlert, Trash2, X } from 'lucide-react';
import { formatDisplayDate, formatDurationMinutes } from '../../domain/incidentCalendar';
import {
  INCIDENT_SOURCE_LABELS,
  isIncidentWithinSla,
  SLA_TARGETS_MINUTES,
  type IncidentRecord,
} from '../../domain/incidentSchema';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';
import { GrafanaMetadataSection } from './GrafanaMetadataSection';
import { IncidentTimelineSection } from './IncidentTimelineSection';

interface IncidentDetailDrawerProps {
  incident: IncidentRecord | null;
  canMutate: boolean;
  actorName: string;
  onClose: () => void;
  onEdit: (incident: IncidentRecord) => void;
  onDelete: (incident: IncidentRecord) => void;
}

export const IncidentDetailDrawer = ({
  incident,
  canMutate,
  actorName,
  onClose,
  onEdit,
  onDelete,
}: IncidentDetailDrawerProps) => {
  useEffect(() => {
    if (!incident) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [incident, onClose]);

  if (!incident) return null;

  const withinSla = isIncidentWithinSla(incident);
  const slaTarget = SLA_TARGETS_MINUTES[incident.priority];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
    >
      <aside
        className="animate-drawer flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <span className="font-mono-tabular text-xs font-medium text-[var(--accent-stroke)]">
              {incident.code}
            </span>
            <h2
              id="detail-drawer-title"
              className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]"
            >
              Detail insiden
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel detail"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <h3 className="text-base font-semibold leading-snug text-[var(--text-primary)]">
              {incident.title}
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={incident.status} />
              <PriorityBadge priority={incident.priority} />
              <span
                className="inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
              >
                {INCIDENT_SOURCE_LABELS[incident.source]}
              </span>
            </div>
          </div>

          <div
            className="flex items-center gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-xs"
            style={{
              backgroundColor: withinSla ? 'var(--sem-success-bg)' : 'var(--sem-danger-bg)',
              borderColor: withinSla ? 'var(--sem-success-border)' : 'var(--sem-danger-border)',
              color: withinSla ? 'var(--sem-success-text)' : 'var(--sem-danger-text)',
            }}
          >
            {withinSla ? (
              <CheckCircle2 size={16} strokeWidth={1.75} />
            ) : (
              <ShieldAlert size={16} strokeWidth={1.75} />
            )}
            <span>
              {withinSla ? 'Memenuhi target SLA' : 'Melewati target SLA'} (batas{' '}
              <strong className="font-mono-tabular">{formatDurationMinutes(slaTarget)}</strong>)
            </span>
          </div>

          <dl
            className="grid grid-cols-2 gap-4 rounded-[8px] border p-4 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div>
              <dt className="text-[var(--text-muted)]">Layanan</dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">{incident.service}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Penanggung jawab</dt>
              <dd className="mt-1 font-medium text-[var(--text-primary)]">{incident.assignee}</dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Tanggal kejadian</dt>
              <dd className="font-mono-tabular mt-1 font-medium text-[var(--text-primary)]">
                {formatDisplayDate(incident.occurredAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Durasi penanganan</dt>
              <dd className="font-mono-tabular mt-1 font-medium text-[var(--text-primary)]">
                {formatDurationMinutes(incident.durationMinutes)}
              </dd>
            </div>
            {incident.externalId && (
              <div className="col-span-2">
                <dt className="text-[var(--text-muted)]">External ID</dt>
                <dd className="font-mono-tabular mt-1 truncate text-[11px] text-[var(--text-secondary)]">
                  {incident.externalId}
                </dd>
              </div>
            )}
          </dl>

          <GrafanaMetadataSection rawMetadata={incident.rawMetadata} />

          <div>
            <h4 className="text-xs font-medium text-[var(--text-secondary)]">Ringkasan teknis</h4>
            <p className="mt-2 text-sm leading-6 text-[var(--text-primary)]">
              {incident.summary || 'Tidak ada catatan teknis tambahan.'}
            </p>
          </div>

          <IncidentTimelineSection
            incidentId={incident.id}
            canMutate={canMutate}
            actorName={actorName}
          />
        </div>

        {canMutate && (
          <div
            className="flex items-center justify-between gap-2 border-t px-5 py-3.5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <button
              type="button"
              onClick={() => onDelete(incident)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-medium hover:bg-[var(--sem-danger-bg)] active:scale-[0.97] sm:min-h-[36px]"
              style={{ borderColor: 'var(--sem-danger-border)', color: 'var(--sem-danger-text)' }}
            >
              <Trash2 size={14} strokeWidth={1.75} />
              Hapus
            </button>
            <button
              type="button"
              onClick={() => onEdit(incident)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] sm:min-h-[36px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Pencil size={14} strokeWidth={1.75} />
              Ubah insiden
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
