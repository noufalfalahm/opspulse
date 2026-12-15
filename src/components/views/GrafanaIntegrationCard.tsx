import { Database, ExternalLink, Loader2, RefreshCw, Upload } from 'lucide-react';
import type { GrafanaSyncLog } from '../../domain/incidentSchema';
import { loadGrafanaBaseUrl } from '../../infrastructure/grafanaUrlRepository';
import type { RealtimeConnectionState } from '../../infrastructure/supabaseRecordRepository';
import { formatSyncTimestamp, SyncLogHistoryList } from './SyncLogHistoryList';
import { WebhookSetupGuide } from './WebhookSetupGuide';

interface GrafanaIntegrationCardProps {
  isAdmin: boolean;
  totalRecordCount: number;
  realtimeStatus: RealtimeConnectionState;
  syncLogs: GrafanaSyncLog[];
  isMutating: boolean;
  onImportCsv: () => void;
  onTriggerGrafanaSync: () => void;
}

const REALTIME_BADGE_MAP: Record<
  RealtimeConnectionState,
  { label: string; bg: string; color: string; border: string }
> = {
  connected: {
    label: 'Realtime aktif',
    bg: 'var(--sem-success-bg)',
    color: 'var(--sem-success-text)',
    border: 'var(--sem-success-border)',
  },
  connecting: {
    label: 'Menyambungkan',
    bg: 'var(--sem-warning-bg)',
    color: 'var(--sem-warning-text)',
    border: 'var(--sem-warning-border)',
  },
  disconnected: {
    label: 'Terputus',
    bg: 'var(--sem-neutral-bg)',
    color: 'var(--sem-neutral-text)',
    border: 'var(--sem-neutral-border)',
  },
};

export const GrafanaIntegrationCard = ({
  isAdmin,
  totalRecordCount,
  realtimeStatus,
  syncLogs,
  isMutating,
  onImportCsv,
  onTriggerGrafanaSync,
}: GrafanaIntegrationCardProps) => {
  const rtBadge = REALTIME_BADGE_MAP[realtimeStatus];
  const latestSync = syncLogs[0];

  return (
    <section className="surface-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Integrasi Grafana</h2>
            <span
              className="inline-flex items-center rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: rtBadge.bg,
                color: rtBadge.color,
                borderColor: rtBadge.border,
              }}
            >
              {rtBadge.label}
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
            Sinkronisasi alert Grafana ke PostgreSQL melalui Edge Function{' '}
            <code className="font-mono-tabular rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[11px]">
              grafana-ingest
            </code>
            .
          </p>
        </div>
        <span
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border sm:flex"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <Database size={16} strokeWidth={1.75} />
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className="rounded-[6px] border p-3"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <dt className="text-[11px] text-[var(--text-muted)]">Total catatan database</dt>
          <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {totalRecordCount}
          </dd>
        </div>
        <div
          className="rounded-[6px] border p-3"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <dt className="text-[11px] text-[var(--text-muted)]">Sinkronisasi terakhir</dt>
          <dd className="font-mono-tabular mt-1 text-xs font-medium text-[var(--text-primary)]">
            {formatSyncTimestamp(latestSync?.syncedAt)}
          </dd>
        </div>
        <div
          className="rounded-[6px] border p-3"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <dt className="text-[11px] text-[var(--text-muted)]">Record tersinkronisasi</dt>
          <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {latestSync?.recordsSynced ?? 0}
          </dd>
        </div>
      </dl>

      {isAdmin ? (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isMutating}
            onClick={onTriggerGrafanaSync}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isMutating ? (
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
            ) : (
              <RefreshCw size={14} strokeWidth={1.75} />
            )}
            {isMutating ? 'Menarik data Grafana...' : 'Tarik Data Grafana Sekarang'}
          </button>

          <button
            type="button"
            disabled={isMutating}
            onClick={onImportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <Upload size={14} strokeWidth={1.75} />
            Import CSV
          </button>

          <a
            href={`${loadGrafanaBaseUrl()}/d/opspulse-full-monitoring`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] sm:min-h-[36px]"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
          >
            <ExternalLink size={14} strokeWidth={1.75} style={{ color: 'var(--accent-stroke)' }} />
            Buka Grafana
          </a>
        </div>
      ) : (
        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Akses hanya-baca (Viewer). Penarikan data Grafana dan impor CSV hanya tersedia untuk role
          Admin.
        </p>
      )}

      <WebhookSetupGuide />
      <SyncLogHistoryList logs={syncLogs} />
    </section>
  );
};
