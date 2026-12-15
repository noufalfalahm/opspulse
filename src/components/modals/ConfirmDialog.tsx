import { useEffect } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog = ({
  isOpen,
  title,
  description,
  confirmLabel,
  isDestructive = true,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isLoading) onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
    >
      <div className="animate-modal surface-card w-full max-w-md p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border"
            style={{
              backgroundColor: 'var(--sem-danger-bg)',
              borderColor: 'var(--sem-danger-border)',
              color: 'var(--sem-danger-text)',
            }}
          >
            <AlertTriangle size={18} strokeWidth={1.75} />
          </div>
          <div>
            <h2
              id="confirm-dialog-title"
              className="text-sm font-semibold text-[var(--text-primary)]"
            >
              {title}
            </h2>
            <p
              id="confirm-dialog-desc"
              className="mt-1.5 text-xs leading-5 text-[var(--text-secondary)]"
            >
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="min-h-[44px] rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-3.5 py-2 text-xs font-medium text-white active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
            style={{
              backgroundColor: isDestructive ? '#dc2626' : 'var(--accent-primary)',
            }}
          >
            {isLoading && <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
