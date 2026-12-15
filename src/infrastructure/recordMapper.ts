import {
  INCIDENT_PRIORITIES,
  INCIDENT_SERVICES,
  INCIDENT_SOURCES,
  INCIDENT_STATUSES,
  type GrafanaSyncLog,
  type IncidentDraft,
  type IncidentPriority,
  type IncidentRecord,
  type IncidentService,
  type IncidentSource,
  type IncidentStatus,
} from '../domain/incidentSchema';

export interface IncidentDbRow {
  id: string;
  incident_code: string | null;
  title: string;
  category: string;
  priority: string;
  status: string;
  occurred_at: string;
  duration_minutes: number;
  assignee: string;
  summary: string | null;
  external_id: string | null;
  source: string;
  raw_metadata: Record<string, unknown> | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentWriteRow {
  title: string;
  category: IncidentService;
  priority: IncidentPriority;
  status: IncidentStatus;
  occurred_at: string;
  duration_minutes: number;
  assignee: string;
  summary: string;
  source: IncidentSource;
  external_id?: string | null;
  raw_metadata?: Record<string, unknown>;
}

export interface GrafanaSyncLogDbRow {
  id: string;
  trigger_type: 'webhook' | 'pull';
  records_synced: number;
  status: 'success' | 'partial' | 'error';
  error_message: string | null;
  synced_at: string;
}

const normalizeService = (value: string): IncidentService =>
  INCIDENT_SERVICES.includes(value as IncidentService)
    ? (value as IncidentService)
    : 'Infrastruktur';

const normalizePriority = (value: string): IncidentPriority =>
  INCIDENT_PRIORITIES.includes(value as IncidentPriority)
    ? (value as IncidentPriority)
    : 'Sedang';

const normalizeStatus = (value: string): IncidentStatus =>
  INCIDENT_STATUSES.includes(value as IncidentStatus)
    ? (value as IncidentStatus)
    : 'Terbuka';

const normalizeSource = (value: string): IncidentSource =>
  INCIDENT_SOURCES.includes(value as IncidentSource)
    ? (value as IncidentSource)
    : 'manual';

export const mapDbRowToIncident = (row: IncidentDbRow): IncidentRecord => ({
  id: row.id,
  code: row.incident_code?.trim() || `INC-${row.id.slice(0, 6).toUpperCase()}`,
  title: row.title,
  service: normalizeService(row.category),
  priority: normalizePriority(row.priority),
  status: normalizeStatus(row.status),
  occurredAt: row.occurred_at.slice(0, 10),
  durationMinutes: Number.isFinite(row.duration_minutes)
    ? Math.max(1, Math.round(row.duration_minutes))
    : 1,
  assignee: row.assignee,
  summary: row.summary ?? '',
  externalId: row.external_id ?? null,
  source: normalizeSource(row.source),
  rawMetadata:
    row.raw_metadata && typeof row.raw_metadata === 'object' ? row.raw_metadata : {},
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const mapDraftToInsertRow = (
  draft: IncidentDraft,
  source: IncidentSource = 'manual',
  externalId?: string | null,
  rawMetadata?: Record<string, unknown>,
): IncidentWriteRow => ({
  title: draft.title.trim(),
  category: draft.service,
  priority: draft.priority,
  status: draft.status,
  occurred_at: draft.occurredAt,
  duration_minutes: Math.max(1, Number.parseInt(draft.durationMinutes, 10) || 1),
  assignee: draft.assignee.trim(),
  summary: draft.summary.trim(),
  source,
  ...(externalId ? { external_id: externalId.trim() } : {}),
  ...(rawMetadata ? { raw_metadata: rawMetadata } : {}),
});

export const mapDraftToUpdateRow = (draft: IncidentDraft): Omit<IncidentWriteRow, 'source'> => ({
  title: draft.title.trim(),
  category: draft.service,
  priority: draft.priority,
  status: draft.status,
  occurred_at: draft.occurredAt,
  duration_minutes: Math.max(1, Number.parseInt(draft.durationMinutes, 10) || 1),
  assignee: draft.assignee.trim(),
  summary: draft.summary.trim(),
});

export const mapDbRowToSyncLog = (row: GrafanaSyncLogDbRow): GrafanaSyncLog => ({
  id: row.id,
  triggerType: row.trigger_type,
  recordsSynced: row.records_synced,
  status: row.status,
  errorMessage: row.error_message,
  syncedAt: row.synced_at,
});
