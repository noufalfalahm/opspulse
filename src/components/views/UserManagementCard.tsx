import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, Shield, Users } from 'lucide-react';
import { ROLE_LABELS, type UserRole } from '../../domain/authSchema';
import {
  userAdminRepository,
  type ManagedUserProfile,
} from '../../infrastructure/userAdminRepository';

interface UserManagementCardProps {
  currentUserId: string;
}

export const UserManagementCard = ({ currentUserId }: UserManagementCardProps) => {
  const [profiles, setProfiles] = useState<ManagedUserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      setProfiles(await userAdminRepository.fetchAllProfiles());
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memuat pengguna.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const handleToggleRole = async (profile: ManagedUserProfile) => {
    if (profile.id === currentUserId || updatingId) return;
    const nextRole: UserRole = profile.role === 'admin' ? 'viewer' : 'admin';
    setUpdatingId(profile.id);
    setErrorMessage(null);
    try {
      const updated = await userAdminRepository.updateUserRole(profile.id, nextRole);
      setProfiles((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Gagal memperbarui role.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="surface-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Manajemen pengguna & role
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Ubah hak akses Admin atau Viewer langsung dari dashboard tanpa SQL Editor.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadProfiles()}
          aria-label="Muat ulang daftar pengguna"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <RefreshCw size={14} strokeWidth={1.75} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {errorMessage && (
        <p className="mt-3 text-xs" style={{ color: 'var(--sem-danger-text)' }}>
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[0, 1].map((slot) => (
            <div key={slot} className="h-12 animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Users size={15} strokeWidth={1.75} />
          <span>Belum ada profil pengguna terdaftar.</span>
        </div>
      ) : (
        <div
          className="mt-4 divide-y rounded-[6px] border"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {profiles.map((profile) => {
            const isSelf = profile.id === currentUserId;
            const isBusy = updatingId === profile.id;
            return (
              <div
                key={profile.id}
                className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-[var(--text-primary)]">
                      {profile.fullName}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium"
                      style={
                        profile.role === 'admin'
                          ? {
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent-stroke)',
                              borderColor: 'var(--border-hover)',
                            }
                          : {
                              backgroundColor: 'var(--sem-neutral-bg)',
                              color: 'var(--sem-neutral-text)',
                              borderColor: 'var(--sem-neutral-border)',
                            }
                      }
                    >
                      <Shield size={10} strokeWidth={1.75} />
                      {ROLE_LABELS[profile.role]}
                    </span>
                    {isSelf && <span className="text-[11px] text-[var(--text-muted)]">(Anda)</span>}
                  </div>
                  {profile.email && (
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      {profile.email}
                    </p>
                  )}
                </div>

                {!isSelf && (
                  <button
                    type="button"
                    disabled={Boolean(updatingId)}
                    onClick={() => void handleToggleRole(profile)}
                    className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {isBusy && <Loader2 size={13} strokeWidth={1.75} className="animate-spin" />}
                    {profile.role === 'admin' ? 'Ubah ke Viewer' : 'Jadikan Admin'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
