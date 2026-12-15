import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Download, FileSpreadsheet, Loader2, Upload, X } from 'lucide-react';
import {
  downloadCsvImportTemplate,
  parseIncidentsCsv,
  type CsvParseResult,
} from '../../infrastructure/csvImporter';
import type { BulkUpsertIncidentInput } from '../../infrastructure/supabaseRecordRepository';
import { CsvImportPreviewPanel } from './CsvImportPreviewPanel';

interface CsvImportModalProps {
  isOpen: boolean;
  isMutating: boolean;
  onClose: () => void;
  onConfirmImport: (
    items: BulkUpsertIncidentInput[],
    fileName: string,
    skippedRows: number,
  ) => Promise<boolean>;
}

export const CsvImportModal = ({
  isOpen,
  isMutating,
  onClose,
  onConfirmImport,
}: CsvImportModalProps) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [parseResult, setParseResult] = useState<CsvParseResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFileName('');
    setParseResult(null);
    setIsDragging(false);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isMutating) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMutating, onClose]);

  if (!isOpen) return null;

  const inspectCsvFile = async (file: File) => {
    setFileName(file.name);
    setParseResult(parseIncidentsCsv(await file.text()));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void inspectCsvFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void inspectCsvFile(file);
  };

  const handleConfirm = async () => {
    if (!parseResult || parseResult.validItems.length === 0 || isMutating) return;
    const ok = await onConfirmImport(
      parseResult.validItems,
      fileName || 'import.csv',
      parseResult.invalidRows.length,
    );
    if (ok) onClose();
  };

  const validCount = parseResult?.validItems.length ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-modal-title"
      onClick={(event) => { if (event.target === event.currentTarget && !isMutating) onClose(); }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
    >
      <div className="animate-modal surface-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl">
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 id="csv-import-modal-title" className="text-base font-semibold text-[var(--text-primary)]">
              Import CSV massal
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Unggah berkas CSV untuk migrasi data insiden ke Supabase
            </p>
          </div>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label="Tutup modal impor CSV"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] disabled:opacity-45"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-secondary)]">
              Format RFC 4180 (UTF-8). Baris dengan External ID sama akan di-upsert.
            </span>
            <button
              type="button"
              onClick={() => downloadCsvImportTemplate()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97]"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
            >
              <Download size={14} strokeWidth={1.75} />
              Unduh template CSV
            </button>
          </div>

          <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange} />

          <div
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className="flex flex-col items-center justify-center rounded-[8px] border border-dashed px-4 py-6 text-center"
            style={{
              backgroundColor: isDragging ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              borderColor: isDragging ? 'var(--accent-stroke)' : 'var(--border-hover)',
            }}
          >
            <FileSpreadsheet size={22} strokeWidth={1.75} className="mb-2 text-[var(--text-secondary)]" />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              {fileName || 'Tarik berkas .csv ke sini atau pilih dari perangkat'}
            </p>
            <button
              type="button"
              disabled={isMutating}
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:opacity-45"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <Upload size={14} strokeWidth={1.75} />
              {fileName ? 'Ganti berkas CSV' : 'Pilih berkas CSV'}
            </button>
          </div>

          {parseResult && <CsvImportPreviewPanel fileName={fileName} result={parseResult} />}
        </div>

        <div
          className="flex items-center justify-end gap-2.5 border-t px-5 py-3.5"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            className="min-h-[44px] rounded-[6px] border px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:opacity-45 sm:min-h-[36px]"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={validCount === 0 || isMutating}
            onClick={() => void handleConfirm()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isMutating && <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />}
            {isMutating ? 'Mengimpor ke Supabase...' : `Impor ${validCount} baris valid`}
          </button>
        </div>
      </div>
    </div>
  );
};
