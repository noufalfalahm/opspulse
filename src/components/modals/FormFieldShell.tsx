import type { ReactNode } from 'react';

interface FormFieldShellProps {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}

export const FormFieldShell = ({ id, label, error, children }: FormFieldShellProps) => (
  <div>
    <label htmlFor={id} className="block text-xs font-medium text-[var(--text-secondary)]">
      {label}
    </label>
    {children}
    {error && (
      <p className="mt-1 text-xs" style={{ color: 'var(--sem-danger-text)' }}>
        {error}
      </p>
    )}
  </div>
);
