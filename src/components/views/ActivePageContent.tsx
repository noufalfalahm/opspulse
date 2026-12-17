import type {
  GrafanaSyncLog,
  IncidentRecord,
  IncidentStatusFilter,
  NavigationPage,
  SortDirection,
  SortField,
} from '../../domain/incidentSchema';
import type {
  KpiMetricSummary,
  PriorityBreakdownPoint,
  ServiceMetricPoint,
  StatusBreakdownPoint,
  TimeSeriesPoint,
} from '../../domain/kpiAggregator';
import type { RealtimeConnectionState } from '../../infrastructure/supabaseRecordRepository';
import type { ThemeMode } from '../../infrastructure/themeStorageRepository';
import { DashboardSkeleton } from '../feedback/DashboardSkeleton';
import { AnalyticsView } from './AnalyticsView';
import { DashboardView } from './DashboardView';
import { DataManagementView } from './DataManagementView';
import { ServiceTopology3DView } from './ServiceTopology3DView';
import { SettingsView } from './SettingsView';

interface ActivePageContentProps {
  activePage: NavigationPage;
  isAdmin: boolean;
  currentUserId: string;
  isInitialLoading: boolean;
  isMutating: boolean;
  theme: ThemeMode;
  realtimeStatus: RealtimeConnectionState;
  syncLogs: GrafanaSyncLog[];
  kpiMetrics: KpiMetricSummary[];
  timeSeries: TimeSeriesPoint[];
  serviceBreakdown: ServiceMetricPoint[];
  priorityBreakdown: PriorityBreakdownPoint[];
  statusBreakdown: StatusBreakdownPoint[];
  globalFiltered: IncidentRecord[];
  pageItems: IncidentRecord[];
  totalDatasetCount: number;
  totalMatchedCount: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  searchQuery: string;
  statusFilter: IncidentStatusFilter;
  sortField: SortField;
  sortDirection: SortDirection;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: IncidentStatusFilter) => void;
  onSort: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onInspect: (incident: IncidentRecord) => void;
  onEdit: (incident: IncidentRecord) => void;
  onDelete: (incident: IncidentRecord) => void;
  onResetFilters: () => void;
  onCreateNew: () => void;
  onImportCsv: () => void;
  onTriggerGrafanaSync: () => void;
  onAutoCloseCompleted: () => void;
  onSetTheme: (mode: ThemeMode) => void;
}

export const ActivePageContent = (props: ActivePageContentProps) => {
  if (props.isInitialLoading) return <DashboardSkeleton />;

  if (props.activePage === 'dashboard') {
    return (
      <DashboardView
        kpiMetrics={props.kpiMetrics}
        timeSeries={props.timeSeries}
        serviceBreakdown={props.serviceBreakdown}
        pageItems={props.pageItems}
        totalDatasetCount={props.totalDatasetCount}
        totalMatchedCount={props.totalMatchedCount}
        currentPage={props.currentPage}
        totalPages={props.totalPages}
        pageSize={props.pageSize}
        searchQuery={props.searchQuery}
        statusFilter={props.statusFilter}
        sortField={props.sortField}
        sortDirection={props.sortDirection}
        canMutate={props.isAdmin}
        isMutating={props.isMutating}
        onSearchChange={props.onSearchChange}
        onStatusChange={props.onStatusChange}
        onSort={props.onSort}
        onPageChange={props.onPageChange}
        onInspect={props.onInspect}
        onEdit={props.onEdit}
        onDelete={props.onDelete}
        onResetFilters={props.onResetFilters}
        onCreateNew={props.onCreateNew}
        onImportCsv={props.onImportCsv}
      />
    );
  }

  if (props.activePage === 'topology') {
    return (
      <ServiceTopology3DView
        incidents={props.globalFiltered}
        onInspectIncident={props.onInspect}
      />
    );
  }

  if (props.activePage === 'analytics') {
    return (
      <AnalyticsView
        totalDatasetCount={props.totalDatasetCount}
        activeIncidents={props.globalFiltered}
        serviceBreakdown={props.serviceBreakdown}
        priorityBreakdown={props.priorityBreakdown}
        statusBreakdown={props.statusBreakdown}
        canMutate={props.isAdmin}
        isMutating={props.isMutating}
        onInspect={props.onInspect}
        onResetFilters={props.onResetFilters}
        onCreateNew={props.onCreateNew}
        onImportCsv={props.onImportCsv}
      />
    );
  }

  if (props.activePage === 'data') {
    return (
      <DataManagementView
        statusBreakdown={props.statusBreakdown}
        pageItems={props.pageItems}
        totalDatasetCount={props.totalDatasetCount}
        totalMatchedCount={props.totalMatchedCount}
        currentPage={props.currentPage}
        totalPages={props.totalPages}
        pageSize={props.pageSize}
        searchQuery={props.searchQuery}
        statusFilter={props.statusFilter}
        sortField={props.sortField}
        sortDirection={props.sortDirection}
        canMutate={props.isAdmin}
        isMutating={props.isMutating}
        onSearchChange={props.onSearchChange}
        onStatusChange={props.onStatusChange}
        onSort={props.onSort}
        onPageChange={props.onPageChange}
        onInspect={props.onInspect}
        onEdit={props.onEdit}
        onDelete={props.onDelete}
        onResetFilters={props.onResetFilters}
        onCreateNew={props.onCreateNew}
        onImportCsv={props.onImportCsv}
      />
    );
  }

  return (
    <SettingsView
      isAdmin={props.isAdmin}
      currentUserId={props.currentUserId}
      theme={props.theme}
      totalRecordCount={props.totalDatasetCount}
      realtimeStatus={props.realtimeStatus}
      syncLogs={props.syncLogs}
      isMutating={props.isMutating}
      onSetTheme={props.onSetTheme}
      onImportCsv={props.onImportCsv}
      onTriggerGrafanaSync={props.onTriggerGrafanaSync}
      onAutoCloseCompleted={props.onAutoCloseCompleted}
    />
  );
};
