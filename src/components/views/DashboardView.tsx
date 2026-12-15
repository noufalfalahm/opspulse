import type {
  IncidentRecord,
  IncidentStatusFilter,
  SortDirection,
  SortField,
} from '../../domain/incidentSchema';
import type {
  KpiMetricSummary,
  ServiceMetricPoint,
  TimeSeriesPoint,
} from '../../domain/kpiAggregator';
import { ServiceBarChart } from '../charts/ServiceBarChart';
import { TrendAreaChart } from '../charts/TrendAreaChart';
import { KpiStrip } from '../kpi/KpiStrip';
import { IncidentTable } from '../table/IncidentTable';

interface DashboardViewProps {
  kpiMetrics: KpiMetricSummary[];
  timeSeries: TimeSeriesPoint[];
  serviceBreakdown: ServiceMetricPoint[];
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
  canMutate: boolean;
  isMutating: boolean;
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
}

export const DashboardView = ({
  kpiMetrics,
  timeSeries,
  serviceBreakdown,
  pageItems,
  totalDatasetCount,
  totalMatchedCount,
  currentPage,
  totalPages,
  pageSize,
  searchQuery,
  statusFilter,
  sortField,
  sortDirection,
  canMutate,
  isMutating,
  onSearchChange,
  onStatusChange,
  onSort,
  onPageChange,
  onInspect,
  onEdit,
  onDelete,
  onResetFilters,
  onCreateNew,
  onImportCsv,
}: DashboardViewProps) => (
  <div className="space-y-6">
    <KpiStrip metrics={kpiMetrics} />

    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <TrendAreaChart data={timeSeries} />
      <ServiceBarChart data={serviceBreakdown} />
    </div>

    <IncidentTable
      title="Daftar insiden terbaru"
      items={pageItems}
      totalDatasetCount={totalDatasetCount}
      totalMatchedCount={totalMatchedCount}
      currentPage={currentPage}
      totalPages={totalPages}
      pageSize={pageSize}
      searchQuery={searchQuery}
      statusFilter={statusFilter}
      sortField={sortField}
      sortDirection={sortDirection}
      canMutate={canMutate}
      isMutating={isMutating}
      onSearchChange={onSearchChange}
      onStatusChange={onStatusChange}
      onSort={onSort}
      onPageChange={onPageChange}
      onInspect={onInspect}
      onEdit={onEdit}
      onDelete={onDelete}
      onResetFilters={onResetFilters}
      onCreateNew={onCreateNew}
      onImportCsv={onImportCsv}
    />
  </div>
);
