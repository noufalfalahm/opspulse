export interface GrafanaAlertPayload {
  status?: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  startsAt?: string;
  endsAt?: string;
  fingerprint?: string;
  generatorURL?: string;
  values?: Record<string, number>;
}

export interface GrafanaAnnotationPayload {
  id: number;
  alertId?: number;
  time?: number;
  timeEnd?: number;
  text?: string;
  tags?: string[];
  newState?: string;
}

export interface IncidentUpsertRow {
  external_id: string;
  title: string;
  category:
    | 'API Gateway'
    | 'Basis Data'
    | 'Autentikasi'
    | 'Pembayaran'
    | 'Infrastruktur'
    | 'Jaringan'
    | 'Keamanan'
    | 'Aplikasi Web';
  priority: 'Kritis' | 'Tinggi' | 'Sedang' | 'Rendah';
  status: 'Terbuka' | 'Investigasi' | 'Selesai' | 'Ditutup';
  occurred_at: string;
  duration_minutes: number;
  assignee: string;
  summary: string;
  source: 'grafana';
  raw_metadata: Record<string, unknown>;
}

const MAX_DURATION_MINUTES = 10_080;

const mapCategory = (
  raw?: string,
): IncidentUpsertRow['category'] => {
  const normalized = (raw ?? '').toLowerCase();
  if (normalized.includes('db') || normalized.includes('postgres') || normalized.includes('basis')) {
    return 'Basis Data';
  }
  if (normalized.includes('auth') || normalized.includes('oauth') || normalized.includes('sso')) {
    return 'Autentikasi';
  }
  if (normalized.includes('pay') || normalized.includes('billing') || normalized.includes('bayar')) {
    return 'Pembayaran';
  }
  if (normalized.includes('api') || normalized.includes('gateway') || normalized.includes('ingress')) {
    return 'API Gateway';
  }
  if (normalized.includes('net') || normalized.includes('dns') || normalized.includes('vpn') || normalized.includes('jaringan')) {
    return 'Jaringan';
  }
  if (normalized.includes('sec') || normalized.includes('waf') || normalized.includes('ddos') || normalized.includes('keamanan')) {
    return 'Keamanan';
  }
  if (normalized.includes('web') || normalized.includes('frontend') || normalized.includes('aplikasi')) {
    return 'Aplikasi Web';
  }
  return 'Infrastruktur';
};

const mapPriority = (raw?: string): IncidentUpsertRow['priority'] => {
  const normalized = (raw ?? '').toLowerCase();
  if (normalized === 'critical' || normalized === 'kritis' || normalized === 'p1') return 'Kritis';
  if (normalized === 'high' || normalized === 'warning' || normalized === 'tinggi' || normalized === 'p2') {
    return 'Tinggi';
  }
  if (normalized === 'low' || normalized === 'info' || normalized === 'rendah' || normalized === 'p4') {
    return 'Rendah';
  }
  return 'Sedang';
};

const mapStatus = (raw?: string): IncidentUpsertRow['status'] => {
  const normalized = (raw ?? '').toLowerCase();
  if (normalized === 'resolved' || normalized === 'ok' || normalized === 'normal') return 'Selesai';
  if (normalized === 'suppressed' || normalized === 'silenced' || normalized === 'pending') {
    return 'Investigasi';
  }
  return 'Terbuka';
};

const extractIsoDate = (timestamp?: string | number): string => {
  const parsed = timestamp ? new Date(timestamp) : new Date();
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
};

const computeDurationMinutes = (startsAt?: string, endsAt?: string): number => {
  if (!startsAt) return 15;
  const startMs = Date.parse(startsAt);
  if (Number.isNaN(startMs)) return 15;

  const isValidEnd = endsAt && !endsAt.startsWith('0001-01-01');
  const endMs = isValidEnd ? Date.parse(endsAt) : Date.now();
  const safeEndMs = Number.isNaN(endMs) ? Date.now() : endMs;
  const minutes = Math.round(Math.max(1, (safeEndMs - startMs) / 60_000));
  return Math.min(minutes, MAX_DURATION_MINUTES);
};

const buildFallbackFingerprint = (alert: GrafanaAlertPayload): string => {
  const name = alert.labels?.alertname ?? 'grafana-alert';
  const instance = alert.labels?.instance ?? 'default';
  const service = alert.labels?.service ?? alert.labels?.job ?? 'general';
  return `grafana:${name}:${instance}:${service}`.toLowerCase().slice(0, 120);
};

export const mapGrafanaAlertToIncident = (
  alert: GrafanaAlertPayload,
  defaultStatus?: string,
): IncidentUpsertRow => {
  const labels = alert.labels ?? {};
  const annotations = alert.annotations ?? {};
  const externalId = alert.fingerprint?.trim() || buildFallbackFingerprint(alert);
  const resolvedStatus = mapStatus(alert.status ?? defaultStatus);
  const rawTitle =
    annotations.summary?.trim() ||
    labels.alertname?.trim() ||
    `Alert Grafana (${externalId.slice(0, 12)})`;

  return {
    external_id: externalId,
    title: rawTitle.slice(0, 150),
    category: mapCategory(labels.service ?? labels.category ?? labels.job ?? labels.component),
    priority: mapPriority(labels.severity ?? labels.priority),
    status: resolvedStatus,
    occurred_at: extractIsoDate(alert.startsAt),
    duration_minutes: computeDurationMinutes(alert.startsAt, alert.endsAt),
    assignee: (labels.assignee ?? labels.owner ?? labels.team ?? 'On-Call SRE').trim(),
    summary: (
      annotations.description ??
      annotations.message ??
      `Insiden otomatis dari Grafana untuk instance ${labels.instance ?? 'tidak diketahui'}.`
    ).slice(0, 1000),
    source: 'grafana',
    raw_metadata: {
      alertname: labels.alertname ?? null,
      instance: labels.instance ?? null,
      severity: labels.severity ?? null,
      grafanaStatus: alert.status ?? defaultStatus ?? null,
      resolvedAt:
        resolvedStatus === 'Selesai'
          ? alert.endsAt && !alert.endsAt.startsWith('0001-01-01')
            ? alert.endsAt
            : new Date().toISOString()
          : null,
      labels,
      annotations,
      generatorURL: alert.generatorURL ?? null,
      values: alert.values ?? null,
    },
  };
};

export const mapGrafanaAnnotationToIncident = (
  annotation: GrafanaAnnotationPayload,
): IncidentUpsertRow => {
  const tags = annotation.tags ?? [];
  const startMs = annotation.time ?? Date.now();
  const endMs = annotation.timeEnd && annotation.timeEnd > startMs ? annotation.timeEnd : Date.now();
  const durationMinutes = Math.min(
    Math.max(1, Math.round((endMs - startMs) / 60_000)),
    MAX_DURATION_MINUTES,
  );
  const title = (annotation.text ?? `Anotasi Alert #${annotation.id}`).split('\n')[0].slice(0, 150);

  return {
    external_id: `grafana-annotation-${annotation.id}`,
    title,
    category: mapCategory(tags.join(' ')),
    priority: mapPriority(tags.find((tag) => /critical|high|warning|low/i.test(tag))),
    status: mapStatus(annotation.newState),
    occurred_at: extractIsoDate(startMs),
    duration_minutes: durationMinutes,
    assignee: 'On-Call SRE',
    summary: (annotation.text ?? 'Sinkronisasi anotasi alert dari Grafana API.').slice(0, 1000),
    source: 'grafana',
    raw_metadata: {
      alertId: annotation.alertId ?? null,
      tags,
      newState: annotation.newState ?? null,
    },
  };
};
