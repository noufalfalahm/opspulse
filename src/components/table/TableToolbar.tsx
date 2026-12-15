import { Search, X } from 'lucide-react';
import { INCIDENT_STATUSES, type IncidentStatusFilter } from '../../domain/incidentSchema';

interface TableToolbarProps {
  title: string;
  searchQuery: string;
  statusFilter: IncidentStatusFilter;
  totalMatched: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (status: IncidentStatusFilter) => void;
}

export const TableToolbar = ({
  title,
  searchQuery,
  statusFilter,
  totalMatched,
  onSearchChange,
  onStatusChange,
}: TableToolbarProps) => {
  const isActiveOnly = statusFilter === 'active';

  return (
    <div
      className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-baseline gap-2.5">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h2>
        <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
          {totalMatched} entri
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onStatusChange(isActiveOnly ? 'all' : 'active')}
          aria-pressed={isActiveOnly}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium active:scale-[0.97] sm:min-h-[34px]"
          style={
            isActiveOnly
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-stroke)',
                  color: 'var(--accent-stroke)',
                }
              : {
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }
          }
        >
          Aktif saja
        </button>

        <div className="relative flex-1 sm:flex-none">
          <Search
            size={15}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Cari ID, judul, atau PIC..."
            aria-label="Cari insiden"
            className="min-h-[44px] w-full rounded-[6px] border py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-hover)] sm:min-h-[34px] sm:w-56 sm:py-1.5"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus kata kunci pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={13} strokeWidth={1.75} />
            </button>
          )}
        </div>

        <select
          value={statusFilter === 'active' ? 'all' : statusFilter}
          onChange={(event) => onStatusChange(event.target.value as IncidentStatusFilter)}
          aria-label="Filter status insiden"
          className="min-h-[44px] rounded-[6px] border px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] sm:min-h-[34px] sm:py-1.5"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <option value="all">Semua status</option>
          {INCIDENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
