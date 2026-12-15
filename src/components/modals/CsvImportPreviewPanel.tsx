import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import type { CsvParseResult } from '../../infrastructure/csvImporter';
import { PriorityBadge } from '../feedback/PriorityBadge';
import { StatusBadge } from '../feedback/StatusBadge';

interface CsvImportPreviewPanelProps {
  fileName: string;
  result: CsvParseResult;
}

export const CsvImportPreviewPanel = ({ fileName, result }: CsvImportPreviewPanelProps) => {
  if (result.fatalError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-[8px] border p-3.5 text-xs"
        style={{
          backgroundColor: 'var(--sem-danger-bg)',
          borderColor: 'var(--sem-danger-border)',
          color: 'var(--sem-danger-text)',
        }}
      >
        <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-medium">Gagal membaca berkas {fileName}</p>
          <p className="mt-0.5">{result.fatalError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        <div
          className="rounded-[6px] border p-3"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="text-[11px] text-[var(--text-muted)]">Total baris</p>
          <p className="font-mono-tabular mt-1 text-base font-semibold text-[var(--text-primary)]">
            {result.totalRows}
          </p>
        </div>
        <div
          className="rounded-[6px] border p-3"
          style={{
            backgroundColor: 'var(--sem-success-bg)',
            borderColor: 'var(--sem-success-border)',
          }}
        >
          <p className="text-[11px]" style={{ color: 'var(--sem-success-text)' }}>
            Siap diimpor
          </p>
          <p
            className="font-mono-tabular mt-1 text-base font-semibold"
            style={{ color: 'var(--sem-success-text)' }}
          >
            {result.validItems.length}
          </p>
        </div>
        <div
          className="rounded-[6px] border p-3"
          style={{
            backgroundColor:
              result.invalidRows.length > 0 ? 'var(--sem-danger-bg)' : 'var(--bg-elevated)',
            borderColor:
              result.invalidRows.length > 0 ? 'var(--sem-danger-border)' : 'var(--border-subtle)',
          }}
        >
          <p
            className="text-[11px]"
            style={{
              color:
                result.invalidRows.length > 0
                  ? 'var(--sem-danger-text)'
                  : 'var(--text-muted)',
            }}
          >
            Baris error
          </p>
          <p
            className="font-mono-tabular mt-1 text-base font-semibold"
            style={{
              color:
                result.invalidRows.length > 0
                  ? 'var(--sem-danger-text)'
                  : 'var(--text-primary)',
            }}
          >
            {result.invalidRows.length}
          </p>
        </div>
      </div>

      {result.validPreviews.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <CheckCircle2
                size={14}
                strokeWidth={1.75}
                style={{ color: 'var(--sem-success-text)' }}
              />
              Pratinjau baris valid
            </span>
            <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
              Menampilkan {Math.min(5, result.validPreviews.length)} dari{' '}
              {result.validPreviews.length}
            </span>
          </div>
          <div
            className="overflow-x-auto rounded-[6px] border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] text-[var(--text-muted)]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <th className="px-3 py-2">Baris</th>
                  <th className="px-3 py-2">Judul</th>
                  <th className="px-3 py-2">Layanan</th>
                  <th className="px-3 py-2">Prioritas</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Durasi</th>
                </tr>
              </thead>
              <tbody>
                {result.validPreviews.slice(0, 5).map((item) => (
                  <tr
                    key={item.rowNumber}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="font-mono-tabular px-3 py-2 text-[var(--text-muted)]">
                      #{item.rowNumber}
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-2 font-medium text-[var(--text-primary)]">
                      {item.title}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-[var(--text-secondary)]">
                      {item.service}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="font-mono-tabular whitespace-nowrap px-3 py-2 text-right text-[var(--text-secondary)]">
                      {formatDurationMinutes(item.durationMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result.invalidRows.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-medium" style={{ color: 'var(--sem-danger-text)' }}>
            Daftar baris tidak valid ({result.invalidRows.length} dilewati)
          </h3>
          <div
            className="max-h-40 divide-y overflow-y-auto rounded-[6px] border"
            style={{
              backgroundColor: 'var(--sem-danger-bg)',
              borderColor: 'var(--sem-danger-border)',
            }}
          >
            {result.invalidRows.map((entry) => (
              <div
                key={entry.rowNumber}
                className="px-3 py-2 text-xs"
                style={{ borderColor: 'var(--sem-danger-border)' }}
              >
                <p className="font-medium text-[var(--text-primary)]">
                  <span className="font-mono-tabular mr-1.5" style={{ color: 'var(--sem-danger-text)' }}>
                    Baris #{entry.rowNumber}
                  </span>
                  {entry.titlePreview}
                </p>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--sem-danger-text)' }}>
                  {entry.reasons.join(' ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
