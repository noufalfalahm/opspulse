import { Loader2, LogOut, Shield } from 'lucide-react';
import { ROLE_LABELS, type AuthenticatedUser } from '../../domain/authSchema';

interface SidebarAccountFooterProps {
  user: AuthenticatedUser;
  compact: boolean;
  isSigningOut: boolean;
  onSignOut: () => void;
}

export const SidebarAccountFooter = ({
  user,
  compact,
  isSigningOut,
  onSignOut,
}: SidebarAccountFooterProps) => {
  const isAdmin = user.role === 'admin';

  if (compact) {
    return (
      <div
        className="flex flex-col items-center gap-2 border-t p-3"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          disabled={isSigningOut}
          onClick={onSignOut}
          aria-label="Keluar dari akun"
          title={`Keluar (${user.fullName})`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--sem-danger-bg)] hover:text-[var(--sem-danger-text)] active:scale-[0.97] disabled:opacity-45"
        >
          {isSigningOut ? (
            <Loader2 size={16} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <LogOut size={16} strokeWidth={1.75} />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="border-t p-3" style={{ borderColor: 'var(--border-subtle)' }}>
      <div
        className="rounded-[6px] border p-2.5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium text-[var(--text-primary)]">
            {user.fullName}
          </p>
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium"
            style={
              isAdmin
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
            <Shield size={10} strokeWidth={1.75} aria-hidden="true" />
            {ROLE_LABELS[user.role]}
          </span>
        </div>
        <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
        <button
          type="button"
          disabled={isSigningOut}
          onClick={onSignOut}
          className="mt-2.5 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--sem-danger-border)] hover:bg-[var(--sem-danger-bg)] hover:text-[var(--sem-danger-text)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {isSigningOut ? (
            <Loader2 size={13} strokeWidth={1.75} className="animate-spin" />
          ) : (
            <LogOut size={13} strokeWidth={1.75} />
          )}
          Keluar
        </button>
      </div>
    </div>
  );
};
