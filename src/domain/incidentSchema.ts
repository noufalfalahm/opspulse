export const INCIDENT_SERVICES = [
  'API Gateway',
  'Basis Data',
  'Autentikasi',
  'Pembayaran',
  'Infrastruktur',
  'Jaringan',
  'Keamanan',
  'Aplikasi Web',
] as const;

export type IncidentService = (typeof INCIDENT_SERVICES)[number];

export const INCIDENT_PRIORITIES = [
  'Kritis',
  'Tinggi',
  'Sedang',
  'Rendah',
] as const;

export type IncidentPriority = (typeof INCIDENT_PRIORITIES)[number];

export const INCIDENT_STATUSES = [
  'Terbuka',
  'Investigasi',
  'Selesai',
  'Ditutup',
] as const;

export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const INCIDENT_SOURCES = ['manual', 'grafana', 'csv_import'] as const;

export type IncidentSource = (typeof INCIDENT_SOURCES)[number];

export type IncidentStatusFilter = IncidentStatus | 'all' | 'active';

export type TimeRangeFilter = '7d' | '30d' | 'all';

export type NavigationPage = 'dashboard' | 'topology' | 'analytics' | 'data' | 'settings';

export type SortField =
  | 'code'
  | 'title'
  | 'service'
  | 'priority'
  | 'status'
  | 'occurredAt'
  | 'durationMinutes';

export type SortDirection = 'asc' | 'desc';

export interface IncidentRecord {
  id: string;
  code: string;
  title: string;
  service: IncidentService;
  priority: IncidentPriority;
  status: IncidentStatus;
  occurredAt: string;
  durationMinutes: number;
  assignee: string;
  summary: string;
  externalId: string | null;
  source: IncidentSource;
  rawMetadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentDraft {
  title: string;
  service: IncidentService;
  priority: IncidentPriority;
  status: IncidentStatus;
  occurredAt: string;
  durationMinutes: string;
  assignee: string;
  summary: string;
}

export interface GrafanaSyncLog {
  id: string;
  triggerType: 'webhook' | 'pull';
  recordsSynced: number;
  status: 'success' | 'partial' | 'error';
  errorMessage: string | null;
  syncedAt: string;
}

export const SLA_TARGETS_MINUTES: Record<IncidentPriority, number> = {
  Kritis: 60,
  Tinggi: 180,
  Sedang: 360,
  Rendah: 720,
};

export const PRIORITY_WEIGHT: Record<IncidentPriority, number> = {
  Kritis: 4,
  Tinggi: 3,
  Sedang: 2,
  Rendah: 1,
};

export const STATUS_WEIGHT: Record<IncidentStatus, number> = {
  Terbuka: 4,
  Investigasi: 3,
  Selesai: 2,
  Ditutup: 1,
};

export const INCIDENT_SOURCE_LABELS: Record<IncidentSource, string> = {
  manual: 'Manual',
  grafana: 'Grafana',
  csv_import: 'Import CSV',
};

export const isIncidentOpen = (status: IncidentStatus): boolean =>
  status === 'Terbuka' || status === 'Investigasi';

export const isIncidentWithinSla = (incident: IncidentRecord): boolean =>
  incident.durationMinutes <= SLA_TARGETS_MINUTES[incident.priority];
