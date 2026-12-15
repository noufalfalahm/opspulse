import { useMemo, useState, type FormEvent } from 'react';
import { Activity, AlertCircle, Eye, EyeOff, Loader2, Lock, Moon, Sun } from 'lucide-react';
import {
  hasLoginErrors,
  validateLoginCredentials,
  type LoginCredentials,
} from '../../domain/authSchema';
import type { ThemeMode } from '../../infrastructure/themeStorageRepository';
import { FormFieldShell } from '../modals/FormFieldShell';

interface LoginViewProps {
  theme: ThemeMode;
  isSubmitting: boolean;
  authError: string | null;
  onToggleTheme: () => void;
  onSubmit: (credentials: LoginCredentials) => Promise<boolean>;
  onClearError: () => void;
}

const INPUT_CLASS =
  'mt-1.5 min-h-[44px] w-full rounded-[6px] border px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-hover)] sm:min-h-[38px] sm:py-1.5';

const inputBorder = (hasError: boolean) => ({
  backgroundColor: 'var(--bg-elevated)',
  borderColor: hasError ? 'var(--sem-danger-text)' : 'var(--border-subtle)',
});

export const LoginView = ({
  theme,
  isSubmitting,
  authError,
  onToggleTheme,
  onSubmit,
  onClearError,
}: LoginViewProps) => {
  const [credentials, setCredentials] = useState<LoginCredentials>({ email: '', password: '' });
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [showPassword, setShowPassword] = useState(false);

  const errors = useMemo(() => validateLoginCredentials(credentials), [credentials]);
  const isInvalid = hasLoginErrors(errors);
  const emailError = touched.email ? errors.email : undefined;
  const passwordError = touched.password ? errors.password : undefined;

  const updateField = (field: keyof LoginCredentials, value: string) => {
    setCredentials((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (authError) onClearError();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isInvalid || isSubmitting) {
      setTouched({ email: true, password: true });
      return;
    }
    void onSubmit(credentials);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="flex items-center justify-end px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] border text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] sm:h-9 sm:w-9"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {theme === 'dark' ? (
            <Sun size={16} strokeWidth={1.75} />
          ) : (
            <Moon size={16} strokeWidth={1.75} />
          )}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <section className="surface-card w-full max-w-sm p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-[6px] text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Activity size={18} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Masuk ke OpsPulse
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Monitoring Insiden & Operasional IT
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[6px] border px-3 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--sem-danger-bg)',
                borderColor: 'var(--sem-danger-border)',
                color: 'var(--sem-danger-text)',
              }}
            >
              <AlertCircle size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <FormFieldShell id="login-email" label="Email akun" error={emailError}>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={credentials.email}
                onChange={(e) => updateField('email', e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                aria-invalid={Boolean(emailError)}
                placeholder="nama@perusahaan.id"
                className={INPUT_CLASS}
                style={inputBorder(Boolean(emailError))}
              />
            </FormFieldShell>

            <FormFieldShell id="login-password" label="Kata sandi" error={passwordError}>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={credentials.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  aria-invalid={Boolean(passwordError)}
                  placeholder="Masukkan kata sandi"
                  className={`${INPUT_CLASS} pr-10`}
                  style={inputBorder(Boolean(passwordError))}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-1.5 top-[calc(50%+3px)] inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff size={15} strokeWidth={1.75} />
                  ) : (
                    <Eye size={15} strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </FormFieldShell>

            <button
              type="submit"
              disabled={isInvalid || isSubmitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[6px] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[38px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {isSubmitting ? (
                <Loader2 size={15} strokeWidth={1.75} className="animate-spin" />
              ) : (
                <Lock size={14} strokeWidth={1.75} />
              )}
              {isSubmitting ? 'Memverifikasi sesi...' : 'Masuk'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};
