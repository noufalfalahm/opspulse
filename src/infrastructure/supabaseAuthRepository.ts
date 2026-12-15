import type { User } from '@supabase/supabase-js';
import type { AuthenticatedUser, LoginCredentials, UserRole } from '../domain/authSchema';
import { getSupabaseClient } from './supabaseClient';

interface UserProfileRow {
  full_name: string | null;
  role: string | null;
}

const normalizeRole = (raw: string | null | undefined): UserRole =>
  raw === 'admin' ? 'admin' : 'viewer';

const deriveDisplayName = (user: User, profileName?: string | null): string => {
  if (profileName?.trim()) return profileName.trim();
  const metaName = user.user_metadata?.full_name;
  if (typeof metaName === 'string' && metaName.trim()) return metaName.trim();
  if (user.email) return user.email.split('@')[0];
  return 'Pengguna';
};

const translateAuthError = (message: string): string => {
  const lowered = message.toLowerCase();
  if (lowered.includes('invalid login credentials')) {
    return 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.';
  }
  if (lowered.includes('email not confirmed')) {
    return 'Email akun belum terverifikasi. Periksa kotak masuk email Anda.';
  }
  if (lowered.includes('too many requests') || lowered.includes('rate limit')) {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.';
  }
  return message || 'Gagal melakukan autentikasi ke Supabase.';
};

const loadUserProfile = async (user: User): Promise<AuthenticatedUser> => {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from('user_profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle();

  const profile = data as UserProfileRow | null;
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: deriveDisplayName(user, profile?.full_name),
    role: normalizeRole(profile?.role),
  };
};

export const supabaseAuthRepository = {
  getCurrentUser: async (): Promise<AuthenticatedUser | null> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(translateAuthError(error.message));
    const sessionUser = data.session?.user;
    if (!sessionUser) return null;
    return loadUserProfile(sessionUser);
  },

  signInWithPassword: async (credentials: LoginCredentials): Promise<AuthenticatedUser> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    });
    if (error || !data.user) {
      throw new Error(translateAuthError(error?.message ?? 'Sesi gagal dibuat.'));
    }
    return loadUserProfile(data.user);
  },

  signOut: async (): Promise<void> => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(translateAuthError(error.message));
  },

  onAuthStateChange: (onUserChange: (user: AuthenticatedUser | null) => void): (() => void) => {
    const supabase = getSupabaseClient();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user;
      if (!sessionUser) {
        onUserChange(null);
        return;
      }
      void loadUserProfile(sessionUser)
        .then(onUserChange)
        .catch(() =>
          onUserChange({
            id: sessionUser.id,
            email: sessionUser.email ?? '',
            fullName: deriveDisplayName(sessionUser),
            role: 'viewer',
          }),
        );
    });

    return () => data.subscription.unsubscribe();
  },
};
