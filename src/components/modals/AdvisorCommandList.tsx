import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import type { DiagnosticCommand } from '../../domain/incidentAdvisor';

interface AdvisorCommandListProps {
  commands: DiagnosticCommand[];
}

export const AdvisorCommandList = ({ commands }: AdvisorCommandListProps) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (commands.length === 0) return null;

  const handleCopy = async (command: string, index: number) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedIdx(index);
      window.setTimeout(() => {
        setCopiedIdx((prev) => (prev === index ? null : prev));
      }, 1600);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
        <Terminal size={12} strokeWidth={1.75} aria-hidden="true" />
        Perintah cek cepat (jalankan manual oleh admin)
      </p>
      <div className="space-y-1.5">
        {commands.map((item, idx) => (
          <div
            key={`${item.label}-${idx}`}
            className="rounded-[6px] border p-2.5"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-secondary)]">{item.label}</span>
              <div className="flex items-center gap-1.5">
                <span
                  className="rounded-[4px] border px-1.5 py-0.5 text-[10px] font-medium"
                  style={
                    item.risk === 'caution'
                      ? {
                          backgroundColor: 'var(--sem-warning-bg)',
                          borderColor: 'var(--sem-warning-border)',
                          color: 'var(--sem-warning-text)',
                        }
                      : {
                          backgroundColor: 'var(--sem-success-bg)',
                          borderColor: 'var(--sem-success-border)',
                          color: 'var(--sem-success-text)',
                        }
                  }
                >
                  {item.risk === 'caution' ? 'butuh persetujuan' : 'read-only'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(item.command, idx)}
                  aria-label={`Salin perintah ${item.label}`}
                  className="inline-flex h-6 items-center gap-1 rounded-[4px] border px-1.5 text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check size={11} strokeWidth={2} className="text-[var(--sem-success-text)]" />
                      Disalin
                    </>
                  ) : (
                    <>
                      <Copy size={11} strokeWidth={1.75} />
                      Salin
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="font-mono-tabular mt-1.5 overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-[var(--text-primary)]">
              <code>{item.command}</code>
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
};
