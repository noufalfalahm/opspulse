import { useEffect, useState, type FormEvent } from 'react';
import { Clock, Loader2, Send } from 'lucide-react';
import {
  incidentActivityRepository,
  type IncidentActivityItem,
} from '../../infrastructure/incidentActivityRepository';

interface IncidentTimelineSectionProps {
  incidentId: string;
  canMutate: boolean;
  actorName: string;
  refreshKey?: number;
}

export const IncidentTimelineSection = ({
  incidentId,
  canMutate,
  actorName,
  refreshKey = 0,
}: IncidentTimelineSectionProps) => {
  const [items, setItems] = useState<IncidentActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [noteInput, setNoteInput] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    incidentActivityRepository
      .fetchByIncident(incidentId)
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [incidentId, refreshKey]);

  const handleAddNote = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed || !canMutate || isPosting) return;

    setIsPosting(true);
    try {
      const created = await incidentActivityRepository.addNote(incidentId, actorName, trimmed);
      setItems((prev) => [created, ...prev]);
      setNoteInput('');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div>
      <h4 className="text-xs font-medium text-[var(--text-secondary)]">
        Riwayat & audit trail
      </h4>

      {canMutate && (
        <form onSubmit={(e) => void handleAddNote(e)} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Tambah catatan progres penanganan..."
            aria-label="Catatan progres insiden"
            className="min-h-[36px] flex-1 rounded-[6px] border px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          />
          <button
            type="submit"
            disabled={!noteInput.trim() || isPosting}
            aria-label="Kirim catatan progres"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {isPosting ? (
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />
            ) : (
              <Send size={14} strokeWidth={1.75} />
            )}
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="mt-3 space-y-2">
          <div className="h-10 animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
          <div className="h-10 animate-pulse rounded-[6px] bg-[var(--bg-elevated)]" />
        </div>
      ) : items.length === 0 ? (
        <p className="mt-2.5 text-xs text-[var(--text-muted)]">
          Belum ada catatan aktivitas untuk insiden ini.
        </p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {items.map((entry) => (
            <li
              key={entry.id}
              className="rounded-[6px] border px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[var(--text-primary)]">{entry.action}</span>
                <span className="font-mono-tabular inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                  <Clock size={10} strokeWidth={1.75} />
                  {new Date(entry.createdAt).toLocaleString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              {entry.note && (
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{entry.note}</p>
              )}
              <p className="mt-1 text-[10px] text-[var(--text-muted)]">Oleh: {entry.actorName}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};
