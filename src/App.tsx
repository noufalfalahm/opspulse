import { Loader2 } from 'lucide-react';
import { LoginView } from './components/auth/LoginView';
import { AuthenticatedDashboard } from './components/layout/AuthenticatedDashboard';
import { useAuthSession } from './hooks/useAuthSession';
import { useTheme } from './hooks/useTheme';

export const App = () => {
  const { theme, toggleTheme, setThemeMode } = useTheme();
  const {
    user,
    isCheckingSession,
    isAuthenticating,
    authError,
    signIn,
    signOut,
    clearAuthError,
  } = useAuthSession();

  if (isCheckingSession) {
    return (
      <div
        aria-busy="true"
        aria-label="Memeriksa sesi autentikasi"
        className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
      >
        <div className="flex items-center gap-2.5 text-xs font-medium">
          <Loader2 size={16} strokeWidth={1.75} className="animate-spin text-[var(--accent-stroke)]" />
          <span>Memuat sesi OpsPulse...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        theme={theme}
        isSubmitting={isAuthenticating}
        authError={authError}
        onToggleTheme={toggleTheme}
        onSubmit={signIn}
        onClearError={clearAuthError}
      />
    );
  }

  return (
    <AuthenticatedDashboard
      user={user}
      theme={theme}
      isSigningOut={isAuthenticating}
      onToggleTheme={toggleTheme}
      onSetTheme={setThemeMode}
      onSignOut={() => void signOut()}
    />
  );
};
