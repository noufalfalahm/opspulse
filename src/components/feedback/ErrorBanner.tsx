import { AlertTriangle, RefreshCw, X } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onRetry: () => void;
  onDismiss: () => void;
}

export const ErrorBanner = ({ message, onRetry, onDismiss }: ErrorBannerProps) => (
  <div
    role="alert"
    className="flex flex-col gap-3 rounded-[10px] border p-4 sm:flex-row sm:items-center sm:justify-between"
    style={{
      backgroundColor: 'var(--sem-danger-bg)',
      borderColor: 'var(--sem-danger-border)',
    }}
  >
    <div className="flex items-start gap-3">
      <AlertTriangle
        size={18}
        strokeWidth={1.75}
        className="mt-0.5 shrink-0"
        style={{ color: 'var(--sem-danger-text)' }}
      />
      <p className="text-sm text-[var(--text-primary)]">{message}</p>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:scale-[0.97] sm:min-h-0"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hover)',
        }}
      >
        <RefreshCw size={14} strokeWidth={1.75} />
        Coba Lagi
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup peringatan"
        className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] sm:h-8 sm:w-8"
      >
        <X size={15} strokeWidth={1.75} />
      </button>
    </div>
  </div>
);
