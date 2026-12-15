import { parseIsoDate } from './incidentCalendar';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_SERVICES,
  INCIDENT_STATUSES,
  type IncidentDraft,
} from './incidentSchema';

export type IncidentFieldErrorKey = keyof IncidentDraft;
export type IncidentValidationErrors = Partial<Record<IncidentFieldErrorKey, string>>;

const MAX_DURATION_MINUTES = 10_080;

const validateTitle = (value: string): string | undefined => {
  const trimmed = value.trim();
  if (!trimmed) return 'Judul insiden wajib diisi.';
  if (trimmed.length < 3) return 'Judul minimal 3 karakter agar deskriptif.';
  if (trimmed.length > 160) return 'Judul maksimal 160 karakter.';
  return undefined;
};

const validateOccurredAt = (value: string): string | undefined => {
  if (!value.trim()) return 'Tanggal kejadian wajib diisi.';
  const parsed = parseIsoDate(value);
  if (!parsed) return 'Gunakan format tanggal YYYY-MM-DD yang valid.';
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (parsed.getTime() > tomorrow.getTime()) return 'Tanggal tidak boleh melebihi hari ini.';
  return undefined;
};

const validateDuration = (value: string): string | undefined => {
  if (!value.trim()) return 'Durasi penanganan wajib diisi.';
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < 1) {
    return 'Durasi harus berupa bilangan bulat minimal 1 menit.';
  }
  if (numeric > MAX_DURATION_MINUTES) {
    return `Durasi maksimal ${MAX_DURATION_MINUTES} menit (7 hari).`;
  }
  return undefined;
};

const validateAssignee = (value: string): string | undefined => {
  const trimmed = value.trim();
  if (!trimmed) return 'Nama penanggung jawab wajib diisi.';
  if (trimmed.length < 2) return 'Nama penanggung jawab minimal 2 karakter.';
  return undefined;
};

const validateSummary = (value: string): string | undefined => {
  if (value.trim().length > 1000) return 'Ringkasan teknis maksimal 1000 karakter.';
  return undefined;
};

const FIELD_VALIDATORS: Record<
  IncidentFieldErrorKey,
  (draft: IncidentDraft) => string | undefined
> = {
  title: (draft) => validateTitle(draft.title),
  service: (draft) =>
    INCIDENT_SERVICES.includes(draft.service) ? undefined : 'Pilih layanan yang valid.',
  priority: (draft) =>
    INCIDENT_PRIORITIES.includes(draft.priority) ? undefined : 'Pilih prioritas yang valid.',
  status: (draft) =>
    INCIDENT_STATUSES.includes(draft.status) ? undefined : 'Pilih status yang valid.',
  occurredAt: (draft) => validateOccurredAt(draft.occurredAt),
  durationMinutes: (draft) => validateDuration(draft.durationMinutes),
  assignee: (draft) => validateAssignee(draft.assignee),
  summary: (draft) => validateSummary(draft.summary),
};

export const validateIncidentField = (
  field: IncidentFieldErrorKey,
  draft: IncidentDraft,
): string | undefined => FIELD_VALIDATORS[field](draft);

export const validateIncidentDraft = (draft: IncidentDraft): IncidentValidationErrors => {
  const errors: IncidentValidationErrors = {};
  (Object.keys(FIELD_VALIDATORS) as IncidentFieldErrorKey[]).forEach((field) => {
    const message = FIELD_VALIDATORS[field](draft);
    if (message) errors[field] = message;
  });
  return errors;
};

export const hasValidationErrors = (errors: IncidentValidationErrors): boolean =>
  Object.keys(errors).length > 0;
