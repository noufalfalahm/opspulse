import type { UserRole } from '../domain/authSchema';
import { getSupabaseClient } from './supabaseClient';

export interface ManagedUserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  created_at: string;
}

const mapProfileRow = (row: ProfileRow): ManagedUserProfile => ({
  id: row.id,
  fullName: row.full_name?.trim() || row.email?.split('@')[0] || 'Pengguna',
  email: row.email ?? '',
  role: row.role === 'admin' ? 'admin' : 'viewer',
  createdAt: row.created_at,
});

export const userAdminRepository = {
  fetchAllProfiles: async (): Promise<ManagedUserProfile[]> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .select('id, full_name, email, role, created_at')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Gagal memuat daftar pengguna: ${error.message}`);
    return ((data ?? []) as ProfileRow[]).map(mapProfileRow);
  },

  updateUserRole: async (userId: string, nextRole: UserRole): Promise<ManagedUserProfile> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ role: nextRole })
      .eq('id', userId)
      .select('id, full_name, email, role, created_at')
      .single();

    if (error || !data) {
      throw new Error(`Gagal mengubah role pengguna: ${error?.message ?? 'Data tidak ditemukan'}`);
    }
    return mapProfileRow(data as ProfileRow);
  },
};
