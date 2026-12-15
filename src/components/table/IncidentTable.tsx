import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type {
  IncidentRecord,
  IncidentStatusFilter,
  SortDirection,
  SortField,
} from '../../domain/incidentSchema';
import { EmptyStatePanel } from '../feedback/EmptyStatePanel';
import { IncidentMobileCard } from './IncidentMobileCard';
import { IncidentTableRow } from './IncidentTableRow';
import { TablePagination } from './TablePagination';
import { TableToolbar } from './TableToolbar';

interface IncidentTableProps {
  title: string;
  items: IncidentRecord[];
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

const COLUMNS: Array<{ field: SortField; label: string; alignRight?: boolean }> = [
  { field: 'code', label: 'ID' },
  { field: 'title', label: 'Judul insiden' },
  { field: 'service', label: 'Layanan' },
  { field: 'priority', label: 'Prioritas' },
  { field: 'status', label: 'Status' },
  { field: 'occurredAt', label: 'Tanggal' },
  { field: 'durationMinutes', label: 'Durasi', alignRight: true },
];

export const IncidentTable = (props: IncidentTableProps) => {
  const {
    title,
    items,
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
  } = props;

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={13} strokeWidth={1.75} className="opacity-45" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} strokeWidth={1.75} className="text-[var(--accent-stroke)]" />
    ) : (
      <ArrowDown size={13} strokeWidth={1.75} className="text-[var(--accent-stroke)]" />
    );
  };

  return (
    <section className="surface-card overflow-hidden">
      <TableToolbar
        title={title}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        totalMatched={totalMatchedCount}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
      />

      {totalDatasetCount === 0 ? (
        <EmptyStatePanel
          mode="empty-dataset"
          canMutate={canMutate}
          isMutating={isMutating}
          onCreateNew={onCreateNew}
          onImportCsv={onImportCsv}
        />
      ) : items.length === 0 ? (
        <EmptyStatePanel mode="empty-search" onResetFilters={onResetFilters} />
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr
                  className="border-b text-[11px] font-medium text-[var(--text-muted)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {COLUMNS.map((col) => (
                    <th
                      key={col.field}
                      scope="col"
                      className={`px-3 py-2.5 xl:px-4 ${col.alignRight ? 'text-right' : 'text-left'}`}
                    >
                      <button
                        type="button"
                        onClick={() => onSort(col.field)}
                        className={`inline-flex items-center gap-1 hover:text-[var(--text-primary)] ${
                          col.alignRight ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.field)}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-3 py-2.5 text-right xl:px-4">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((incident) => (
                  <IncidentTableRow
                    key={incident.id}
                    incident={incident}
                    canMutate={canMutate}
                    onInspect={onInspect}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden">
            {items.map((incident) => (
              <IncidentMobileCard
                key={incident.id}
                incident={incident}
                canMutate={canMutate}
                onInspect={onInspect}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </>
      )}

      <TablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalMatchedCount}
        pageSize={pageSize}
        onPageChange={onPageChange}
      />
    </section>
  );
};
