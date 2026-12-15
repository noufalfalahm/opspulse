import { useCallback, useState } from 'react';

export type ToastVariant = 'success' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastController {
  toasts: ToastItem[];
  pushToast: (title: string, variant?: ToastVariant, description?: string) => void;
  dismissToast: (id: string) => void;
}

const TOAST_TTL_MS = 4000;

export const useToast = (): ToastController => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, variant: ToastVariant = 'success', description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((current) => [...current.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => dismissToast(id), TOAST_TTL_MS);
    },
    [dismissToast],
  );

  return { toasts, pushToast, dismissToast };
};
