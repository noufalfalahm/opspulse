import { ChevronLeft, ChevronRight } from 'lucide-react';

interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const TablePagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: TablePaginationProps) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const isFirst = currentPage <= 1;
  const isLast = currentPage >= totalPages;

  return (
    <div
      className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      <p className="font-mono-tabular text-xs text-[var(--text-secondary)]">
        Menampilkan {startItem}–{endItem} dari {totalItems} insiden
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Halaman sebelumnya"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[6px] border px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[32px] sm:min-w-0"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <ChevronLeft size={14} strokeWidth={1.75} />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        <span className="font-mono-tabular px-2 text-xs text-[var(--text-secondary)]">
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={isLast}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Halaman berikutnya"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-[6px] border px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[32px] sm:min-w-0"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight size={14} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
};
