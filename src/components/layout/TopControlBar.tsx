import { Bell, BellOff, Download, Menu, Moon, Plus, Sun } from 'lucide-react';
import type {
  IncidentService,
  NavigationPage,
  TimeRangeFilter,
} from '../../domain/incidentSchema';
import type { RealtimeConnectionState } from '../../infrastructure/supabaseRecordRepository';
import type { ThemeMode } from '../../infrastructure/themeStorageRepository';
import { GlobalFilterControls } from './GlobalFilterControls';

interface TopControlBarProps {
  activePage: NavigationPage;
  timeRange: TimeRangeFilter;
  serviceFilter: IncidentService | 'all';
  theme: ThemeMode;
  realtimeStatus: RealtimeConnectionState;
  alertsMuted: boolean;
  isAdmin: boolean;
  canExport: boolean;
  onTimeRangeChange: (range: TimeRangeFilter) => void;
  onServiceChange: (service: IncidentService | 'all') => void;
  onExportCsv: () => void;
  onToggleAlerts: () => void;
  onToggleTheme: () => void;
  onCreateIncident: () => void;
  onOpenMobileNav: () => void;
}

const PAGE_HEADINGS: Record<NavigationPage, string> = {
  dashboard: 'Ringkasan operasional',
  topology: 'Topologi layanan 3D',
  analytics: 'Analitik performa SLA',
  data: 'Manajemen insiden',
  settings: 'Pengaturan sistem',
};

const REALTIME_PILL: Record<
  RealtimeConnectionState,
  { label: string; color: string; bg: string; border: string }
> = {
  connected: {
    label: 'Live',
    color: 'var(--sem-success-text)',
    bg: 'var(--sem-success-bg)',
    border: 'var(--sem-success-border)',
  },
  connecting: {
    label: 'Syncing',
    color: 'var(--sem-warning-text)',
    bg: 'var(--sem-warning-bg)',
    border: 'var(--sem-warning-border)',
  },
  disconnected: {
    label: 'Offline',
    color: 'var(--sem-neutral-text)',
    bg: 'var(--sem-neutral-bg)',
    border: 'var(--sem-neutral-border)',
  },
};

export const TopControlBar = ({
  activePage,
  timeRange,
  serviceFilter,
  theme,
  realtimeStatus,
  alertsMuted,
  isAdmin,
  canExport,
  onTimeRangeChange,
  onServiceChange,
  onExportCsv,
  onToggleAlerts,
  onToggleTheme,
  onCreateIncident,
  onOpenMobileNav,
}: TopControlBarProps) => {
  const showGlobalFilters = activePage !== 'settings';
  const themeLabel = theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap';
  const ThemeIcon = theme === 'dark' ? Sun : Moon;
  const livePill = REALTIME_PILL[realtimeStatus];

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Buka menu navigasi"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:scale-[0.97] lg:hidden"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>
            <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
              {PAGE_HEADINGS[activePage]}
            </h1>
            <span
              className="font-mono-tabular hidden items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-medium sm:inline-flex"
              style={{
                backgroundColor: livePill.bg,
                borderColor: livePill.border,
                color: livePill.color,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: livePill.color }}
                aria-hidden="true"
              />
              {livePill.label}
            </span>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeLabel}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border hover:border-[var(--border-hover)] active:scale-[0.97]"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
                color: theme === 'dark' ? 'var(--sem-warning-text)' : 'var(--accent-stroke)',
              }}
            >
              <ThemeIcon size={16} strokeWidth={1.75} />
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onCreateIncident}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97]"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                <Plus size={15} strokeWidth={1.75} />
                <span>Tambah</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showGlobalFilters && (
            <GlobalFilterControls
              timeRange={timeRange}
              serviceFilter={serviceFilter}
              onTimeRangeChange={onTimeRangeChange}
              onServiceChange={onServiceChange}
            />
          )}

          <button
            type="button"
            disabled={!canExport}
            onClick={onExportCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[34px]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Download size={14} strokeWidth={1.75} style={{ color: 'var(--accent-stroke)' }} />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onToggleAlerts}
            aria-label={alertsMuted ? 'Aktifkan bunyi & notifikasi alert' : 'Bisukan bunyi alert'}
            title={alertsMuted ? 'Notifikasi alert nonaktif' : 'Notifikasi alert aktif'}
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[6px] border hover:border-[var(--border-hover)] active:scale-[0.97] sm:h-[34px] sm:w-[34px]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: alertsMuted ? 'var(--text-muted)' : 'var(--sem-success-text)',
            }}
          >
            {alertsMuted ? (
              <BellOff size={15} strokeWidth={1.75} />
            ) : (
              <Bell size={15} strokeWidth={1.75} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            className="hidden h-[34px] w-[34px] items-center justify-center rounded-[6px] border hover:border-[var(--border-hover)] active:scale-[0.97] lg:inline-flex"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
              color: theme === 'dark' ? 'var(--sem-warning-text)' : 'var(--accent-stroke)',
            }}
          >
            <ThemeIcon size={15} strokeWidth={1.75} />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onCreateIncident}
              className="hidden min-h-[34px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] lg:inline-flex"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus size={15} strokeWidth={1.75} />
              <span>Tambah insiden</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
