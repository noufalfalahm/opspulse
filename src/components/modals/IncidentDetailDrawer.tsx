import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  Pencil,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import { formatDisplayDate, formatDurationMinutes } from '../../domain/incidentCalendar';
import {
  INCIDENT_SOURCE_LABELS,
  isIncidentOpen,
  isIncidentWithinSla,
  SLA_TARGETS_MINUTES,
  type IncidentRecord,
} from '../../domain/incidentSchema';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';
import { GrafanaMetadataSection } from './GrafanaMetadataSection';
import { IncidentAdvisorSection } from './IncidentAdvisorSection';
import { IncidentTimelineSection } from './IncidentTimelineSection';

interface IncidentDetailDrawerProps {
  incident: IncidentRecord | null;
  canMutate: boolean;
  actorName: string;
  isMutating: boolean;
  onClose: () => void;
  onAcknowledge: (incident: IncidentRecord) => Promise<void>;
  onRelease: (incident: IncidentRecord) => Promise<void>;
  onEdit: (incident: IncidentRecord) => void;
  onDelete: (incident: IncidentRecord) => void;
}

export const IncidentDetailDrawer = ({
  incident,
  canMutate,
  actorName,
  isMutating,
  onClose,
  onAcknowledge,
  onRelease,
  onEdit,
  onDelete,
}: IncidentDetailDrawerProps) => {
  const [timelineRefreshKey, setTimelineRefreshKey] = useState(0);
  const [isAcknowledging, setIsAcknowledging] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);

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
  const isOpen = isIncidentOpen(incident.status);
  const isUnclaimed = incident.status === 'Terbuka';
  const isClaimedByMe = incident.status === 'Investigasi' && incident.assignee === actorName;
  const isClaimedByOther = incident.status === 'Investigasi' && incident.assignee !== actorName;
  const canClaimNow = isOpen && (isUnclaimed || (canMutate && isClaimedByOther));
  const canAdminRelease = canMutate && incident.status === 'Investigasi';

  const handleAcknowledgeClick = async () => {
    if (!canClaimNow || isAcknowledging || isReleasing || isMutating) return;
    setIsAcknowledging(true);
    try {
      await onAcknowledge(incident);
      setTimelineRefreshKey((prev) => prev + 1);
    } finally {
      setIsAcknowledging(false);
    }
  };

  const handleReleaseClick = async () => {
    if (!canAdminRelease || isReleasing || isAcknowledging || isMutating) return;
    setIsReleasing(true);
    try {
      await onRelease(incident);
      setTimelineRefreshKey((prev) => prev + 1);
    } finally {
      setIsReleasing(false);
    }
  };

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
        className="animate-drawer flex h-full w-full max-w-lg flex-col border-l shadow-2xl"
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

          {isUnclaimed && (
            <div
              className="flex items-center justify-between gap-3 rounded-[8px] border px-3.5 py-3"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-stroke)',
              }}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Belum ada yang menangani (1 klik)
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                  Klaim insiden ini atas nama <strong>{actorName}</strong> (status{' '}
                  <strong>Investigasi</strong>) agar anggota grup lain bisa lanjut ke insiden lain.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleAcknowledgeClick()}
                disabled={isAcknowledging || isMutating}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {isAcknowledging ? (
                  <Loader2 size={13} strokeWidth={1.75} className="animate-spin" />
                ) : (
                  <UserCheck size={13} strokeWidth={1.75} />
                )}
                Tangani saya
              </button>
            </div>
          )}

          {(isClaimedByMe || isClaimedByOther) && (
            <div
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: isClaimedByMe ? 'var(--accent-stroke)' : 'var(--border-subtle)',
              }}
            >
              <div className="flex min-w-0 items-center gap-2">
                {isClaimedByMe ? (
                  <UserCheck size={14} strokeWidth={1.75} className="shrink-0 text-[var(--accent-stroke)]" />
                ) : (
                  <Lock size={14} strokeWidth={1.75} className="shrink-0 text-[var(--sem-warning-text)]" />
                )}
                <span className="text-[var(--text-primary)]">
                  {isClaimedByMe ? (
                    <>
                      Anda sedang menangani insiden ini (<strong>Investigasi</strong>).
                    </>
                  ) : (
                    <>
                      Sedang ditangani oleh <strong>{incident.assignee}</strong> — terkunci 1 orang.
                    </>
                  )}
                </span>
              </div>

              {canAdminRelease && (
                <div className="flex items-center gap-1.5">
                  {isClaimedByOther && (
                    <button
                      type="button"
                      onClick={() => void handleAcknowledgeClick()}
                      disabled={isAcknowledging || isReleasing || isMutating}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium text-[var(--accent-stroke)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:opacity-50"
                      style={{ borderColor: 'var(--accent-stroke)' }}
                    >
                      {isAcknowledging ? (
                        <Loader2 size={11} strokeWidth={1.75} className="animate-spin" />
                      ) : (
                        <UserCheck size={11} strokeWidth={1.75} />
                      )}
                      Ambil alih
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleReleaseClick()}
                    disabled={isReleasing || isAcknowledging || isMutating}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--sem-warning-bg)] active:scale-[0.97] disabled:opacity-50"
                    style={{
                      borderColor: 'var(--sem-warning-border)',
                      color: 'var(--sem-warning-text)',
                    }}
                  >
                    {isReleasing ? (
                      <Loader2 size={11} strokeWidth={1.75} className="animate-spin" />
                    ) : (
                      <UserMinus size={11} strokeWidth={1.75} />
                    )}
                    Lepas insiden
                  </button>
                </div>
              )}
            </div>
          )}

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

          <IncidentAdvisorSection
            incident={incident}
            canMutate={canMutate}
            actorName={actorName}
            onSavedToTimeline={() => setTimelineRefreshKey((prev) => prev + 1)}
          />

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
            refreshKey={timelineRefreshKey}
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
