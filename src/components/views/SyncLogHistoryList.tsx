import type { GrafanaSyncLog } from '../../domain/incidentSchema';

interface SyncLogHistoryListProps {
  logs: GrafanaSyncLog[];
}

export const formatSyncTimestamp = (isoTimestamp?: string): string => {
  if (!isoTimestamp) return 'Belum pernah';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const SyncLogHistoryList = ({ logs }: SyncLogHistoryListProps) => {
  const recentFive = logs.slice(0, 5);

  return (
    <div className="mt-5">
      <h3 className="text-xs font-medium text-[var(--text-secondary)]">
        Riwayat sinkronisasi terakhir (5 terbaru)
      </h3>
      {recentFive.length === 0 ? (
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Belum ada log sinkronisasi tercatat pada tabel grafana_sync_logs.
        </p>
      ) : (
        <div
          className="mt-2 divide-y rounded-[6px] border"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {recentFive.map((log) => (
            <div
              key={log.id}
              className="flex flex-col gap-1 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
                  {log.triggerType === 'webhook' ? 'Webhook' : 'Pull API'}
                </span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {log.recordsSynced} record
                </span>
                {log.errorMessage && (
                  <span
                    className="max-w-[220px] truncate text-[11px]"
                    style={{ color: 'var(--sem-danger-text)' }}
                    title={log.errorMessage}
                  >
                    {log.errorMessage}
                  </span>
                )}
              </div>
              <span
                className="font-mono-tabular text-[11px]"
                style={{
                  color:
                    log.status === 'error'
                      ? 'var(--sem-danger-text)'
                      : 'var(--sem-success-text)',
                }}
              >
                {log.status} · {formatSyncTimestamp(log.syncedAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


