import { useEffect } from 'react';
import { Activity, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import type { AuthenticatedUser } from '../../domain/authSchema';
import type { NavigationPage } from '../../domain/incidentSchema';
import { SidebarAccountFooter } from './SidebarAccountFooter';
import { SidebarNavLinks } from './SidebarNavLinks';

interface SidebarNavProps {
  user: AuthenticatedUser;
  activePage: NavigationPage;
  isCollapsed: boolean;
  isMobileOpen: boolean;
  isSigningOut: boolean;
  openIncidentCount: number;
  hasCriticalOpen: boolean;
  onSelectPage: (page: NavigationPage) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSignOut: () => void;
}

export const SidebarNav = ({
  user,
  activePage,
  isCollapsed,
  isMobileOpen,
  isSigningOut,
  openIncidentCount,
  hasCriticalOpen,
  onSelectPage,
  onToggleCollapse,
  onCloseMobile,
  onSignOut,
}: SidebarNavProps) => {
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleSelect = (page: NavigationPage) => {
    onSelectPage(page);
    onCloseMobile();
  };

  return (
    <>
      <aside
        className={`hidden shrink-0 flex-col border-r lg:flex ${
          isCollapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div
          className={`flex h-16 items-center border-b px-4 ${
            isCollapsed ? 'justify-center px-0' : 'justify-between'
          }`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Activity size={17} strokeWidth={1.75} aria-hidden="true" />
            </span>
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                  OpsPulse
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">IT Operations</p>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Ciutkan sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <PanelLeftClose size={16} strokeWidth={1.75} />
            </button>
          )}
        </div>

        <SidebarNavLinks
          activePage={activePage}
          compact={isCollapsed}
          openIncidentCount={openIncidentCount}
          hasCriticalOpen={hasCriticalOpen}
          onSelect={handleSelect}
        />

        {isCollapsed && (
          <div
            className="flex justify-center border-t p-2.5"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Perluas sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <PanelLeftOpen size={16} strokeWidth={1.75} />
            </button>
          </div>
        )}

        <SidebarAccountFooter
          user={user}
          compact={isCollapsed}
          isSigningOut={isSigningOut}
          onSignOut={onSignOut}
        />
      </aside>

      {isMobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          onClick={(event) => {
            if (event.target === event.currentTarget) onCloseMobile();
          }}
          className="fixed inset-0 z-50 flex lg:hidden"
          style={{ backgroundColor: 'var(--backdrop-scrim)' }}
        >
          <aside
            className="flex h-full w-[260px] flex-col border-r shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div
              className="flex h-16 items-center justify-between border-b px-4"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-[6px] text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Activity size={17} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-[var(--text-primary)]">OpsPulse</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Tutup menu navigasi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <SidebarNavLinks
              activePage={activePage}
              compact={false}
              openIncidentCount={openIncidentCount}
              hasCriticalOpen={hasCriticalOpen}
              onSelect={handleSelect}
            />
            <SidebarAccountFooter
              user={user}
              compact={false}
              isSigningOut={isSigningOut}
              onSignOut={onSignOut}
            />
          </aside>
        </div>
      )}
    </>
  );
};
