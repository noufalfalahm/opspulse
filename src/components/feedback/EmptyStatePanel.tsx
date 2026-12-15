import { Database, Plus, RotateCcw, SearchX, Upload } from 'lucide-react';

interface EmptyStatePanelProps {
  mode: 'empty-search' | 'empty-dataset';
  canMutate?: boolean;
  isMutating?: boolean;
  onResetFilters?: () => void;
  onCreateNew?: () => void;
  onImportCsv?: () => void;
}

export const EmptyStatePanel = ({
  mode,
  canMutate = false,
  isMutating = false,
  onResetFilters,
  onCreateNew,
  onImportCsv,
}: EmptyStatePanelProps) => {
  const isSearchEmpty = mode === 'empty-search';

  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-[10px] border"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
      >
        {isSearchEmpty ? (
          <SearchX size={20} strokeWidth={1.75} />
        ) : (
          <Database size={20} strokeWidth={1.75} />
        )}
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
        {isSearchEmpty
          ? 'Tidak ada insiden yang cocok dengan filter aktif'
          : 'Belum ada data insiden di database'}
      </h3>
      <p className="mt-1 max-w-md text-xs leading-5 text-[var(--text-secondary)]">
        {isSearchEmpty
          ? 'Ubah kata kunci pencarian, status, layanan, atau rentang waktu untuk melihat data lainnya.'
          : canMutate
            ? 'Tambahkan catatan insiden secara manual, impor berkas CSV, atau tunggu alert masuk dari Grafana.'
            : 'Belum ada catatan insiden tersedia. Data baru dari administrator atau Grafana akan muncul otomatis.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {isSearchEmpty && onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] sm:min-h-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <RotateCcw size={14} strokeWidth={1.75} />
            Reset filter
          </button>
        )}
        {!isSearchEmpty && canMutate && onCreateNew && (
          <button
            type="button"
            disabled={isMutating}
            onClick={onCreateNew}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-0"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus size={14} strokeWidth={1.75} />
            Tambah Data
          </button>
        )}
        {!isSearchEmpty && canMutate && onImportCsv && (
          <button
            type="button"
            disabled={isMutating}
            onClick={onImportCsv}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-0"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Upload size={14} strokeWidth={1.75} />
            Import CSV
          </button>
        )}
      </div>
    </div>
  );
};
