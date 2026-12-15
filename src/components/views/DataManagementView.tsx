import { Upload } from 'lucide-react';
import type {
  IncidentRecord,
  IncidentStatusFilter,
  SortDirection,
  SortField,
} from '../../domain/incidentSchema';
import type { StatusBreakdownPoint } from '../../domain/kpiAggregator';
import { IncidentTable } from '../table/IncidentTable';

interface DataManagementViewProps {
  statusBreakdown: StatusBreakdownPoint[];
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

export const DataManagementView = ({
  statusBreakdown,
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
}: DataManagementViewProps) => (
  <div className="space-y-6">
    {canMutate && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-secondary)]">
          Kelola seluruh catatan insiden atau impor data lama secara massal melalui CSV.
        </p>
        <button
          type="button"
          disabled={isMutating}
          onClick={onImportCsv}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[34px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <Upload size={14} strokeWidth={1.75} />
          Import CSV
        </button>
      </div>
    )}

    <section
      aria-label="Filter cepat berdasarkan status"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {statusBreakdown.map((item) => {
        const selected = statusFilter === item.status;
        return (
          <button
            key={item.status}
            type="button"
            onClick={() => onStatusChange(selected ? 'all' : item.status)}
            aria-pressed={selected}
            className="surface-card-interactive flex flex-col items-start p-4 text-left active:scale-[0.98]"
            style={{
              borderColor: selected ? 'var(--accent-stroke)' : 'var(--border-subtle)',
            }}
          >
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              {item.status}
            </span>
            <span className="font-mono-tabular mt-1.5 text-xl font-semibold text-[var(--text-primary)]">
              {item.count}
            </span>
          </button>
        );
      })}
    </section>

    <IncidentTable
      title="Semua catatan insiden"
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
