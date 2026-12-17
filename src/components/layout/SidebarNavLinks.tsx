import { BarChart3, BellRing, Box, Database, LayoutDashboard, Settings } from 'lucide-react';
import type { NavigationPage } from '../../domain/incidentSchema';

interface SidebarNavLinksProps {
  activePage: NavigationPage;
  compact: boolean;
  openIncidentCount: number;
  hasCriticalOpen: boolean;
  onSelect: (page: NavigationPage) => void;
}

const NAV_ITEMS: Array<{
  id: NavigationPage;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'topology', label: 'Topologi 3D', icon: Box },
  { id: 'analytics', label: 'Analitik', icon: BarChart3 },
  { id: 'data', label: 'Manajemen Data', icon: Database },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export const SidebarNavLinks = ({
  activePage,
  compact,
  openIncidentCount,
  hasCriticalOpen,
  onSelect,
}: SidebarNavLinksProps) => {
  const alertColor = hasCriticalOpen ? '#ef4444' : '#f59e0b';
  const alertBg = hasCriticalOpen ? 'var(--sem-danger-bg)' : 'var(--sem-warning-bg)';
  const alertText = hasCriticalOpen ? 'var(--sem-danger-text)' : 'var(--sem-warning-text)';

  return (
    <nav aria-label="Navigasi utama" className="flex-1 space-y-1 p-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        const showTopologyAlert = item.id === 'topology' && openIncidentCount > 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            title={compact ? item.label : undefined}
            className={`flex min-h-[44px] w-full items-center gap-3 rounded-[6px] px-3 py-2 text-xs font-medium active:scale-[0.97] lg:min-h-[38px] ${
              compact ? 'justify-center px-0' : 'justify-between'
            }`}
            style={{
              backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
              color: isActive ? 'var(--accent-stroke)' : 'var(--text-secondary)',
            }}
          >
            <span className="flex items-center gap-3">
              <span className="relative inline-flex">
                <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                {compact && showTopologyAlert && (
                  <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                    <span
                      className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
                      style={{ backgroundColor: alertColor }}
                    />
                    <span
                      className="relative inline-flex h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: alertColor }}
                    />
                  </span>
                )}
              </span>
              {!compact && <span>{item.label}</span>}
            </span>
            {!compact && showTopologyAlert && (
              <span
                className="font-mono-tabular inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium"
                style={{ backgroundColor: alertBg, color: alertText }}
              >
                <BellRing size={11} strokeWidth={2} className="topo-bell-ring" aria-hidden="true" />
                {openIncidentCount}
              </span>
            )}
            {!compact && item.id === 'data' && openIncidentCount > 0 && (
              <span
                className="font-mono-tabular rounded-[4px] px-1.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                {openIncidentCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
