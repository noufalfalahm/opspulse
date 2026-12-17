import { useCallback, useEffect, useState } from 'react';
import { Archive, Clock, Download, Loader2, Play } from 'lucide-react';
import {
  exportAutoCloseLogsCsv,
  loadAutoClosePolicy,
  saveAutoClosePolicy,
  teamOperationsRepository,
  type AutoCloseLogEntry,
  type AutoClosePolicyConfig,
} from '../../infrastructure/teamOperationsRepository';

interface AutoClosePolicyCardProps {
  isAdmin: boolean;
  onAutoCloseCompleted: () => void;
}

const PRESET_DAYS = [7, 14, 30] as const;

export const AutoClosePolicyCard = ({
  isAdmin,
  onAutoCloseCompleted,
}: AutoClosePolicyCardProps) => {
  const [policy, setPolicy] = useState<AutoClosePolicyConfig>(loadAutoClosePolicy);
  const [logs, setLogs] = useState<AutoCloseLogEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );

  const loadLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const rows = await teamOperationsRepository.fetchAutoCloseLogs(15);
      setLogs(rows);
    } catch {
      setLogs([]);
    } finally {
      setIsLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const updatePolicy = (patch: Partial<AutoClosePolicyConfig>) => {
    setPolicy((prev) => {
      const next = { ...prev, ...patch };
      saveAutoClosePolicy(next);
      return next;
    });
  };

  const handleRunNow = async () => {
    if (!isAdmin || isRunning) return;
    setIsRunning(true);
    setFeedback(null);
    try {
      const result = await teamOperationsRepository.runAutoClose(
        policy.daysThreshold,
        policy.includeOpen,
        true,
      );
      setFeedback({ tone: 'success', text: result.note });
      await loadLogs();
      if (result.closedCount > 0) onAutoCloseCompleted();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Gagal menjalankan penutupan otomatis.',
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleDownloadCsv = () => {
    const res = exportAutoCloseLogsCsv(logs);
    if (!res.ok) {
      setFeedback({ tone: 'error', text: 'Belum ada log penutupan otomatis untuk diunduh.' });
      return;
    }
    setFeedback({ tone: 'success', text: `Log CSV berhasil diunduh (${res.filename}).` });
  };

  return (
    <section className="surface-card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Archive size={15} strokeWidth={1.75} className="text-[var(--accent-stroke)]" />
            Penutupan otomatis (Auto-Close) &amp; Log CSV
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Menutup insiden lama secara otomatis menjadi status <strong>Ditutup</strong> (default 14
            hari) dan menyimpan riwayatnya agar dapat diunduh sebagai CSV.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={logs.length === 0}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <Download size={13} strokeWidth={1.75} />
          Unduh log CSV
        </button>
      </div>

      {isAdmin && (
        <div
          className="space-y-3 rounded-[8px] border p-4"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              Batas usia insiden sebelum ditutup otomatis
            </span>
            <div className="flex items-center gap-1.5">
              {PRESET_DAYS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => updatePolicy({ daysThreshold: days })}
                  className="font-mono-tabular min-h-[30px] rounded-[6px] border px-2.5 py-1 text-xs font-medium active:scale-[0.97]"
                  style={
                    policy.daysThreshold === days
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-stroke)',
                          color: 'var(--accent-stroke)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {days} hari
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={365}
                value={policy.daysThreshold}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  if (Number.isFinite(val)) {
                    updatePolicy({ daysThreshold: Math.max(1, Math.min(365, val)) });
                  }
                }}
                aria-label="Batas hari kustom auto-close"
                className="font-mono-tabular h-[30px] w-16 rounded-[6px] border px-2 text-center text-xs text-[var(--text-primary)]"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={policy.includeOpen}
              onChange={(e) => updatePolicy({ includeOpen: e.target.checked })}
              className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-primary)]"
            />
            <span>
              Sertakan insiden yang masih <strong>Terbuka / Investigasi</strong> jika melewati{' '}
              <strong className="font-mono-tabular">{policy.daysThreshold} hari</strong> (default
              hanya menutup insiden yang sudah berstatus <strong>Selesai</strong>).
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={policy.autoRunOnLoad}
              onChange={(e) => updatePolicy({ autoRunOnLoad: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
            />
            <span>Jalankan pengecekan auto-close otomatis saat Admin membuka OpsPulse</span>
          </label>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => void handleRunNow()}
              disabled={isRunning}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {isRunning ? (
                <Loader2 size={13} strokeWidth={1.75} className="animate-spin" />
              ) : (
                <Play size={13} strokeWidth={1.75} />
              )}
              {isRunning ? 'Memproses...' : 'Jalankan auto-close sekarang'}
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className="rounded-[6px] border px-3 py-2 text-xs"
          style={
            feedback.tone === 'error'
              ? {
                  backgroundColor: 'var(--sem-danger-bg)',
                  borderColor: 'var(--sem-danger-border)',
                  color: 'var(--sem-danger-text)',
                }
              : {
                  backgroundColor: 'var(--sem-success-bg)',
                  borderColor: 'var(--sem-success-border)',
                  color: 'var(--sem-success-text)',
                }
          }
        >
          {feedback.text}
        </div>
      )}

      <div>
        <h3 className="text-xs font-medium text-[var(--text-secondary)]">
          Riwayat eksekusi auto-close terbaru
        </h3>
        {isLoadingLogs ? (
          <div className="mt-2 h-12 animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
        ) : logs.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Belum ada riwayat penutupan otomatis. Jalankan migrasi SQL 005 lalu klik Jalankan
            auto-close untuk mulai mencatat log.
          </p>
        ) : (
          <ol className="mt-2.5 space-y-2">
            {logs.slice(0, 6).map((entry) => (
              <li
                key={entry.id}
                className="rounded-[6px] border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[var(--text-primary)]">
                    {entry.closedCount} insiden ditutup (&gt; {entry.daysThreshold} hari)
                  </span>
                  <span className="font-mono-tabular inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                    <Clock size={10} strokeWidth={1.75} />
                    {new Date(entry.executedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{entry.note}</p>
                {entry.closedCodes.length > 0 && (
                  <p className="font-mono-tabular mt-1 truncate text-[10px] text-[var(--accent-stroke)]">
                    Kode: {entry.closedCodes.join(', ')}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
};
