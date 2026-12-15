import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import { getTodayIsoDate } from '../../domain/incidentCalendar';
import type { IncidentDraft, IncidentRecord } from '../../domain/incidentSchema';
import {
  hasValidationErrors,
  validateIncidentDraft,
  type IncidentFieldErrorKey,
} from '../../domain/recordValidator';
import { IncidentFormFields } from './IncidentFormFields';

interface IncidentFormModalProps {
  isOpen: boolean;
  editingIncident: IncidentRecord | null;
  isMutating: boolean;
  onClose: () => void;
  onSubmit: (draft: IncidentDraft) => Promise<void>;
}

const createInitialDraft = (incident: IncidentRecord | null): IncidentDraft => {
  if (!incident) {
    return {
      title: '',
      service: 'API Gateway',
      priority: 'Tinggi',
      status: 'Terbuka',
      occurredAt: getTodayIsoDate(),
      durationMinutes: '45',
      assignee: '',
      summary: '',
    };
  }

  return {
    title: incident.title,
    service: incident.service,
    priority: incident.priority,
    status: incident.status,
    occurredAt: incident.occurredAt,
    durationMinutes: String(incident.durationMinutes),
    assignee: incident.assignee,
    summary: incident.summary,
  };
};

export const IncidentFormModal = ({
  isOpen,
  editingIncident,
  isMutating,
  onClose,
  onSubmit,
}: IncidentFormModalProps) => {
  const [draft, setDraft] = useState<IncidentDraft>(() => createInitialDraft(editingIncident));
  const [touched, setTouched] = useState<Partial<Record<IncidentFieldErrorKey, boolean>>>({});

  useEffect(() => {
    if (!isOpen) return;
    setDraft(createInitialDraft(editingIncident));
    setTouched({});
  }, [isOpen, editingIncident]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isMutating) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isMutating, onClose]);

  const errors = useMemo(() => validateIncidentDraft(draft), [draft]);
  const isFormInvalid = hasValidationErrors(errors);

  if (!isOpen) return null;

  const handleFieldChange = <K extends IncidentFieldErrorKey>(
    field: K,
    value: IncidentDraft[K],
  ) => {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setTouched((previous) => ({ ...previous, [field]: true }));
  };

  const handleFieldBlur = (field: IncidentFieldErrorKey) => {
    setTouched((previous) => ({ ...previous, [field]: true }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isFormInvalid || isMutating) {
      setTouched({
        title: true,
        service: true,
        priority: true,
        status: true,
        occurredAt: true,
        durationMinutes: true,
        assignee: true,
        summary: true,
      });
      return;
    }

    void onSubmit(draft);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isMutating) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--backdrop-scrim)' }}
    >
      <div className="animate-modal surface-card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden shadow-2xl">
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2
            id="incident-modal-title"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            {editingIncident ? `Ubah insiden ${editingIncident.code}` : 'Catat insiden baru'}
          </h2>
          <button
            type="button"
            disabled={isMutating}
            onClick={onClose}
            aria-label="Tutup formulir"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] active:scale-[0.97] disabled:opacity-45"
          >
            <X size={17} strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col overflow-hidden">
          <div className="overflow-y-auto px-5 py-4">
            <IncidentFormFields
              draft={draft}
              errors={errors}
              touched={touched}
              onFieldChange={handleFieldChange}
              onFieldBlur={handleFieldBlur}
            />
          </div>

          <div
            className="flex items-center justify-end gap-2.5 border-t px-5 py-3.5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <button
              type="button"
              disabled={isMutating}
              onClick={onClose}
              className="min-h-[44px] rounded-[6px] border px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isFormInvalid || isMutating}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[36px]"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {isMutating && <Loader2 size={14} strokeWidth={1.75} className="animate-spin" />}
              {editingIncident ? 'Simpan perubahan' : 'Simpan insiden'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
