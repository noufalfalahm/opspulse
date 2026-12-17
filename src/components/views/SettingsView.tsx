import { Moon, Sun } from 'lucide-react';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import {
  INCIDENT_PRIORITIES,
  SLA_TARGETS_MINUTES,
  type GrafanaSyncLog,
} from '../../domain/incidentSchema';
import type { RealtimeConnectionState } from '../../infrastructure/supabaseRecordRepository';
import type { ThemeMode } from '../../infrastructure/themeStorageRepository';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { AutoClosePolicyCard } from './AutoClosePolicyCard';
import { GrafanaIntegrationCard } from './GrafanaIntegrationCard';
import { UserManagementCard } from './UserManagementCard';

interface SettingsViewProps {
  isAdmin: boolean;
  currentUserId: string;
  theme: ThemeMode;
  totalRecordCount: number;
  realtimeStatus: RealtimeConnectionState;
  syncLogs: GrafanaSyncLog[];
  isMutating: boolean;
  onSetTheme: (mode: ThemeMode) => void;
  onImportCsv: () => void;
  onTriggerGrafanaSync: () => void;
  onAutoCloseCompleted: () => void;
}

export const SettingsView = ({
  isAdmin,
  currentUserId,
  theme,
  totalRecordCount,
  realtimeStatus,
  syncLogs,
  isMutating,
  onSetTheme,
  onImportCsv,
  onTriggerGrafanaSync,
  onAutoCloseCompleted,
}: SettingsViewProps) => (
  <div className="max-w-3xl space-y-6">
    <section className="surface-card p-5">
      <h2 className="text-sm font-semibold text-[var(--text-primary)]">Tampilan antarmuka</h2>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Preferensi tema disimpan otomatis di browser Anda.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onSetTheme('dark')}
          aria-pressed={theme === 'dark'}
          className="flex min-h-[48px] items-center justify-between rounded-[6px] border px-4 py-3 text-left text-xs font-medium active:scale-[0.98]"
          style={{
            backgroundColor: theme === 'dark' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            borderColor: theme === 'dark' ? 'var(--accent-stroke)' : 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2.5">
            <Moon size={16} strokeWidth={1.75} />
            Mode gelap
          </span>
          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">#09090b</span>
        </button>

        <button
          type="button"
          onClick={() => onSetTheme('light')}
          aria-pressed={theme === 'light'}
          className="flex min-h-[48px] items-center justify-between rounded-[6px] border px-4 py-3 text-left text-xs font-medium active:scale-[0.98]"
          style={{
            backgroundColor: theme === 'light' ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            borderColor: theme === 'light' ? 'var(--accent-stroke)' : 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="flex items-center gap-2.5">
            <Sun size={16} strokeWidth={1.75} />
            Mode terang
          </span>
          <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">#fafafa</span>
        </button>
      </div>
    </section>

    <section className="surface-card p-5">
      <h2 className="text-sm font-semibold text-[var(--text-primary)]">
        Ambang batas SLA operasional
      </h2>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">
        Acuan waktu resolusi maksimum yang digunakan untuk menghitung metrik kepatuhan SLA.
      </p>
      <div
        className="mt-4 divide-y rounded-[6px] border"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        {INCIDENT_PRIORITIES.map((priority) => (
          <div
            key={priority}
            className="flex items-center justify-between px-4 py-2.5 text-xs"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <PriorityBadge priority={priority} />
            <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
              Maks. {formatDurationMinutes(SLA_TARGETS_MINUTES[priority])}
            </span>
          </div>
        ))}
      </div>
    </section>

    <GrafanaIntegrationCard
      isAdmin={isAdmin}
      totalRecordCount={totalRecordCount}
      realtimeStatus={realtimeStatus}
      syncLogs={syncLogs}
      isMutating={isMutating}
      onImportCsv={onImportCsv}
      onTriggerGrafanaSync={onTriggerGrafanaSync}
    />

    <AutoClosePolicyCard isAdmin={isAdmin} onAutoCloseCompleted={onAutoCloseCompleted} />

    {isAdmin && <UserManagementCard currentUserId={currentUserId} />}
  </div>
);
