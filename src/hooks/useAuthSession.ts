import { useCallback, useEffect, useState } from 'react';
import type { AuthenticatedUser, LoginCredentials } from '../domain/authSchema';
import { supabaseAuthRepository } from '../infrastructure/supabaseAuthRepository';

const extractError = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message ? err.message : fallback;

export const useAuthSession = () => {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const bootstrapSession = async () => {
      try {
        const current = await supabaseAuthRepository.getCurrentUser();
        if (active) setUser(current);
      } catch (err) {
        if (active) {
          setUser(null);
          setAuthError(extractError(err, 'Gagal memeriksa sesi autentikasi.'));
        }
      } finally {
        if (active) setIsCheckingSession(false);
      }
    };

    void bootstrapSession();

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = supabaseAuthRepository.onAuthStateChange((nextUser) => {
        if (active) setUser(nextUser);
      });
    } catch {
      unsubscribe = undefined;
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const signIn = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const signedInUser = await supabaseAuthRepository.signInWithPassword(credentials);
      setUser(signedInUser);
      return true;
    } catch (err) {
      setAuthError(extractError(err, 'Gagal masuk ke sistem.'));
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      await supabaseAuthRepository.signOut();
      setUser(null);
    } catch (err) {
      setAuthError(extractError(err, 'Gagal keluar dari sesi saat ini.'));
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  return {
    user,
    isAdmin: user?.role === 'admin',
    isCheckingSession,
    isAuthenticating,
    authError,
    signIn,
    signOut,
    clearAuthError: () => setAuthError(null),
  };
};
