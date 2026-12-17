import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthenticatedUser } from '../../domain/authSchema';
import {
  isIncidentOpen,
  type IncidentDraft,
  type IncidentRecord,
  type NavigationPage,
} from '../../domain/incidentSchema';
import { useDashboardStore } from '../../hooks/useDashboardStore';
import { useIncidentActions } from '../../hooks/useIncidentActions';
import { useLiveTabIndicator } from '../../hooks/useLiveTabIndicator';
import { useToast } from '../../hooks/useToast';
import {
  loadAlertSoundEnabled,
  notifyIncomingIncident,
  playAlertChime,
  requestBrowserNotificationPermission,
  saveAlertSoundEnabled,
} from '../../infrastructure/alertNotifier';
import {
  loadAutoClosePolicy,
  teamOperationsRepository,
} from '../../infrastructure/teamOperationsRepository';
import type { ThemeMode } from '../../infrastructure/themeStorageRepository';
import { ErrorBanner } from '../feedback/ErrorBanner';
import { AppModalLayer } from '../modals/AppModalLayer';
import { ActivePageContent } from '../views/ActivePageContent';
import { SidebarNav } from './SidebarNav';
import { TopControlBar } from './TopControlBar';

interface AuthenticatedDashboardProps {
  user: AuthenticatedUser;
  theme: ThemeMode;
  isSigningOut: boolean;
  onToggleTheme: () => void;
  onSetTheme: (mode: ThemeMode) => void;
  onSignOut: () => void;
}

const PAGE_SIZE = 7;

export const AuthenticatedDashboard = ({
  user,
  theme,
  isSigningOut,
  onToggleTheme,
  onSetTheme,
  onSignOut,
}: AuthenticatedDashboardProps) => {
  const isAdmin = user.role === 'admin';
  const { toasts, pushToast, dismissToast } = useToast();
  const [alertSoundEnabled, setAlertSoundEnabled] = useState(loadAlertSoundEnabled);

  const handleIncomingRealtime = useCallback(
    (incident: IncidentRecord) => {
      if (!isIncidentOpen(incident.status)) return;
      notifyIncomingIncident(incident, alertSoundEnabled);
      pushToast(
        `Alert masuk: ${incident.service} (${incident.priority})`,
        incident.priority === 'Kritis' ? 'error' : 'success',
        `${incident.code} — ${incident.title}`,
      );
    },
    [alertSoundEnabled, pushToast],
  );

  const handleResolvedRealtime = useCallback(
    (incident: IncidentRecord) => {
      pushToast(
        `Sistem pulih otomatis (Resolved): ${incident.service}`,
        'success',
        `${incident.code} — ${incident.title}`,
      );
    },
    [pushToast],
  );

  const store = useDashboardStore({
    onIncomingIncident: handleIncomingRealtime,
    onIncidentResolved: handleResolvedRealtime,
  });

  const handleToggleAlerts = async () => {
    const next = !alertSoundEnabled;
    setAlertSoundEnabled(next);
    saveAlertSoundEnabled(next);
    if (!next) {
      pushToast('Notifikasi suara alert dibisukan', 'success');
      return;
    }
    playAlertChime(false);
    const perm = await requestBrowserNotificationPermission();
    pushToast(
      'Notifikasi alert diaktifkan',
      'success',
      perm === 'granted' ? 'Pop-up browser & bunyi peringatan aktif.' : 'Bunyi peringatan aktif.',
    );
  };

  const [activePage, setActivePage] = useState<NavigationPage>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<IncidentRecord | null>(null);
  const [inspectedIncident, setInspectedIncident] = useState<IncidentRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IncidentRecord | null>(null);

  const actions = useIncidentActions({ ...store, isAdmin, pushToast });
  const hasAutoClosedRef = useRef(false);

  useEffect(() => {
    if (!isAdmin || store.isInitialLoading || hasAutoClosedRef.current) return;
    const policy = loadAutoClosePolicy();
    if (!policy.autoRunOnLoad) return;
    hasAutoClosedRef.current = true;

    teamOperationsRepository
      .runAutoClose(policy.daysThreshold, policy.includeOpen, false)
      .then((res) => {
        if (res.closedCount > 0) {
          pushToast(
            `Auto-close: ${res.closedCount} insiden lama ditutup`,
            'success',
            `Insiden > ${res.daysThreshold} hari otomatis berstatus Ditutup.`,
          );
          void store.retryFetch();
        }
      })
      .catch(() => undefined);
  }, [isAdmin, store.isInitialLoading, store.retryFetch, pushToast]);
  const openIncidents = store.records.filter((item) => isIncidentOpen(item.status));
  const openIncidentCount = openIncidents.length;
  const criticalOpenCount = openIncidents.filter((item) => item.priority === 'Kritis').length;
  const isTopologyPage = activePage === 'topology';

  useLiveTabIndicator(openIncidentCount, criticalOpenCount);

  const openCreateModal = () => {
    if (!isAdmin) return;
    setEditingIncident(null);
    setIsFormOpen(true);
  };

  const openEditModal = (incident: IncidentRecord) => {
    if (!isAdmin) return;
    setInspectedIncident(null);
    setEditingIncident(incident);
    setIsFormOpen(true);
  };

  const openCsvModal = () => {
    if (isAdmin) setIsCsvImportOpen(true);
  };

  const requestDelete = (incident: IncidentRecord) => {
    if (isAdmin) setPendingDelete(incident);
  };

  const handleFormSubmit = async (draft: IncidentDraft) => {
    const ok = await actions.submitIncident(editingIncident, draft);
    if (!ok) return;
    setIsFormOpen(false);
    setEditingIncident(null);
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    const ok = await actions.confirmDeleteIncident(target);
    if (!ok) return;
    if (inspectedIncident?.id === target.id) setInspectedIncident(null);
    setPendingDelete(null);
  };

  const handleAcknowledgeIncident = async (target: IncidentRecord) => {
    const updated = await actions.acknowledgeIncident(target, user.fullName);
    if (updated && inspectedIncident?.id === target.id) {
      setInspectedIncident(updated);
    }
  };

  const handleReleaseIncident = async (target: IncidentRecord) => {
    const updated = await actions.releaseClaimedIncident(target);
    if (updated && inspectedIncident?.id === target.id) {
      setInspectedIncident(updated);
    }
  };

  return (
    <div
      className={`flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] ${
        isTopologyPage ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <SidebarNav
        user={user}
        activePage={activePage}
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileNavOpen}
        isSigningOut={isSigningOut}
        openIncidentCount={openIncidentCount}
        hasCriticalOpen={criticalOpenCount > 0}
        onSelectPage={setActivePage}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileNavOpen(false)}
        onSignOut={onSignOut}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TopControlBar
          activePage={activePage}
          timeRange={store.timeRange}
          serviceFilter={store.serviceFilter}
          theme={theme}
          realtimeStatus={store.realtimeStatus}
          alertsMuted={!alertSoundEnabled}
          isAdmin={isAdmin}
          canExport={!store.isInitialLoading && store.sortedIncidents.length > 0}
          onTimeRangeChange={store.setTimeRange}
          onServiceChange={store.setServiceFilter}
          onExportCsv={actions.exportVisibleCsv}
          onToggleAlerts={() => void handleToggleAlerts()}
          onToggleTheme={onToggleTheme}
          onCreateIncident={openCreateModal}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
        />

        <main
          className={
            isTopologyPage
              ? 'mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col gap-4 p-4 sm:p-5 lg:overflow-hidden'
              : 'mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-4 sm:p-6'
          }
        >
          {store.error && (
            <ErrorBanner
              message={store.error}
              onRetry={() => void store.retryFetch()}
              onDismiss={store.dismissError}
            />
          )}

          <ActivePageContent
            activePage={activePage}
            isAdmin={isAdmin}
            currentUserId={user.id}
            isInitialLoading={store.isInitialLoading}
            isMutating={store.isMutating}
            theme={theme}
            realtimeStatus={store.realtimeStatus}
            syncLogs={store.syncLogs}
            kpiMetrics={store.kpiMetrics}
            timeSeries={store.timeSeries}
            serviceBreakdown={store.serviceBreakdown}
            priorityBreakdown={store.priorityBreakdown}
            statusBreakdown={store.statusBreakdown}
            globalFiltered={store.globalFiltered}
            pageItems={store.pagination.items}
            totalDatasetCount={store.records.length}
            totalMatchedCount={store.pagination.totalItems}
            currentPage={store.pagination.currentPage}
            totalPages={store.pagination.totalPages}
            pageSize={PAGE_SIZE}
            searchQuery={store.searchQuery}
            statusFilter={store.statusFilter}
            sortField={store.sortField}
            sortDirection={store.sortDirection}
            onSearchChange={store.setSearchQuery}
            onStatusChange={store.setStatusFilter}
            onSort={store.toggleSort}
            onPageChange={store.setCurrentPage}
            onInspect={setInspectedIncident}
            onEdit={openEditModal}
            onDelete={requestDelete}
            onResetFilters={() => store.resetFilters('all')}
            onCreateNew={openCreateModal}
            onImportCsv={openCsvModal}
            onTriggerGrafanaSync={() => void actions.syncGrafana()}
            onAutoCloseCompleted={() => void store.retryFetch()}
            onSetTheme={onSetTheme}
          />
        </main>
      </div>

      <AppModalLayer
        isAdmin={isAdmin}
        actorName={user.fullName}
        isFormOpen={isFormOpen}
        isCsvImportOpen={isCsvImportOpen}
        editingIncident={editingIncident}
        inspectedIncident={inspectedIncident}
        pendingDelete={pendingDelete}
        isMutating={store.isMutating}
        toasts={toasts}
        onCloseForm={() => { setIsFormOpen(false); setEditingIncident(null); }}
        onSubmitForm={handleFormSubmit}
        onCloseCsvImport={() => setIsCsvImportOpen(false)}
        onConfirmCsvImport={actions.confirmBulkCsvImport}
        onCloseDetail={() => setInspectedIncident(null)}
        onAcknowledgeFromDetail={handleAcknowledgeIncident}
        onReleaseFromDetail={handleReleaseIncident}
        onEditFromDetail={openEditModal}
        onDeleteFromDetail={requestDelete}
        onConfirmDelete={() => void handleConfirmDelete()}
        onCancelDelete={() => setPendingDelete(null)}
        onDismissToast={dismissToast}
      />
    </div>
  );
};
