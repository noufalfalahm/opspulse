import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { ToastItem } from '../../hooks/useToast';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer = ({ toasts, onDismiss }: ToastContainerProps) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        return (
          <div
            key={toast.id}
            role={isError ? 'alert' : 'status'}
            className="animate-toast surface-card flex items-start gap-3 p-3.5 shadow-lg"
            style={{
              borderColor: isError ? 'var(--sem-danger-border)' : 'var(--sem-success-border)',
            }}
          >
            {isError ? (
              <AlertCircle
                size={18}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--sem-danger-text)' }}
              />
            ) : (
              <CheckCircle2
                size={18}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--sem-success-text)' }}
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
            >
              <X size={15} strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
