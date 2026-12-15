import {
  INCIDENT_PRIORITIES,
  INCIDENT_SERVICES,
  INCIDENT_STATUSES,
  type IncidentDraft,
} from '../../domain/incidentSchema';
import type {
  IncidentFieldErrorKey,
  IncidentValidationErrors,
} from '../../domain/recordValidator';
import { FormFieldShell } from './FormFieldShell';

interface IncidentFormFieldsProps {
  draft: IncidentDraft;
  errors: IncidentValidationErrors;
  touched: Partial<Record<IncidentFieldErrorKey, boolean>>;
  onFieldChange: <K extends IncidentFieldErrorKey>(field: K, value: IncidentDraft[K]) => void;
  onFieldBlur: (field: IncidentFieldErrorKey) => void;
}

const INPUT_CLASS =
  'mt-1.5 min-h-[44px] w-full rounded-[6px] border px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-hover)] sm:min-h-[38px] sm:py-1.5';

const fieldStyle = (hasError: boolean) => ({
  backgroundColor: 'var(--bg-elevated)',
  borderColor: hasError ? 'var(--sem-danger-text)' : 'var(--border-subtle)',
});

export const IncidentFormFields = ({
  draft,
  errors,
  touched,
  onFieldChange,
  onFieldBlur,
}: IncidentFormFieldsProps) => {
  const fieldError = (field: IncidentFieldErrorKey) =>
    touched[field] ? errors[field] : undefined;

  return (
    <div className="space-y-4">
      <FormFieldShell id="inc-title" label="Judul insiden" error={fieldError('title')}>
        <input
          id="inc-title"
          type="text"
          value={draft.title}
          onChange={(e) => onFieldChange('title', e.target.value)}
          onBlur={() => onFieldBlur('title')}
          aria-invalid={Boolean(fieldError('title'))}
          placeholder="Contoh: Lonjakan error 504 pada gateway pembayaran"
          className={INPUT_CLASS}
          style={fieldStyle(Boolean(fieldError('title')))}
        />
      </FormFieldShell>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormFieldShell id="inc-service" label="Layanan" error={fieldError('service')}>
          <select
            id="inc-service"
            value={draft.service}
            onChange={(e) => onFieldChange('service', e.target.value as IncidentDraft['service'])}
            onBlur={() => onFieldBlur('service')}
            className={INPUT_CLASS}
            style={fieldStyle(Boolean(fieldError('service')))}
          >
            {INCIDENT_SERVICES.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>
        </FormFieldShell>

        <FormFieldShell id="inc-priority" label="Prioritas" error={fieldError('priority')}>
          <select
            id="inc-priority"
            value={draft.priority}
            onChange={(e) => onFieldChange('priority', e.target.value as IncidentDraft['priority'])}
            onBlur={() => onFieldBlur('priority')}
            className={INPUT_CLASS}
            style={fieldStyle(Boolean(fieldError('priority')))}
          >
            {INCIDENT_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </FormFieldShell>

        <FormFieldShell id="inc-status" label="Status" error={fieldError('status')}>
          <select
            id="inc-status"
            value={draft.status}
            onChange={(e) => onFieldChange('status', e.target.value as IncidentDraft['status'])}
            onBlur={() => onFieldBlur('status')}
            className={INPUT_CLASS}
            style={fieldStyle(Boolean(fieldError('status')))}
          >
            {INCIDENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </FormFieldShell>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormFieldShell id="inc-date" label="Tanggal kejadian" error={fieldError('occurredAt')}>
          <input
            id="inc-date"
            type="date"
            value={draft.occurredAt}
            onChange={(e) => onFieldChange('occurredAt', e.target.value)}
            onBlur={() => onFieldBlur('occurredAt')}
            aria-invalid={Boolean(fieldError('occurredAt'))}
            className={`font-mono-tabular ${INPUT_CLASS}`}
            style={fieldStyle(Boolean(fieldError('occurredAt')))}
          />
        </FormFieldShell>

        <FormFieldShell id="inc-duration" label="Durasi (menit)" error={fieldError('durationMinutes')}>
          <input
            id="inc-duration"
            type="number"
            min={1}
            max={10080}
            value={draft.durationMinutes}
            onChange={(e) => onFieldChange('durationMinutes', e.target.value)}
            onBlur={() => onFieldBlur('durationMinutes')}
            aria-invalid={Boolean(fieldError('durationMinutes'))}
            className={`font-mono-tabular ${INPUT_CLASS}`}
            style={fieldStyle(Boolean(fieldError('durationMinutes')))}
          />
        </FormFieldShell>

        <FormFieldShell id="inc-assignee" label="Penanggung jawab" error={fieldError('assignee')}>
          <input
            id="inc-assignee"
            type="text"
            value={draft.assignee}
            onChange={(e) => onFieldChange('assignee', e.target.value)}
            onBlur={() => onFieldBlur('assignee')}
            aria-invalid={Boolean(fieldError('assignee'))}
            placeholder="Nama engineer"
            className={INPUT_CLASS}
            style={fieldStyle(Boolean(fieldError('assignee')))}
          />
        </FormFieldShell>
      </div>

      <FormFieldShell id="inc-summary" label="Ringkasan teknis (opsional)" error={fieldError('summary')}>
        <textarea
          id="inc-summary"
          rows={3}
          value={draft.summary}
          onChange={(e) => onFieldChange('summary', e.target.value)}
          onBlur={() => onFieldBlur('summary')}
          aria-invalid={Boolean(fieldError('summary'))}
          placeholder="Catatan akar masalah, dampak layanan, atau langkah mitigasi."
          className={INPUT_CLASS}
          style={fieldStyle(Boolean(fieldError('summary')))}
        />
      </FormFieldShell>
    </div>
  );
};
