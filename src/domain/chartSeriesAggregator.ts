import { formatShortAxisDate } from './incidentCalendar';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_SERVICES,
  INCIDENT_STATUSES,
  isIncidentWithinSla,
  type IncidentPriority,
  type IncidentRecord,
  type IncidentService,
  type IncidentStatus,
} from './incidentSchema';

export interface TimeSeriesPoint {
  dateKey: string;
  label: string;
  incidents: number;
  avgDuration: number;
}

export interface ServiceMetricPoint {
  service: IncidentService;
  shortLabel: string;
  count: number;
  avgDuration: number;
  slaRate: number;
}

export interface PriorityBreakdownPoint {
  priority: IncidentPriority;
  count: number;
  sharePercent: number;
}

export interface StatusBreakdownPoint {
  status: IncidentStatus;
  count: number;
  sharePercent: number;
}

const SERVICE_SHORT_LABELS: Record<IncidentService, string> = {
  'API Gateway': 'Gateway',
  'Basis Data': 'Basis Data',
  Autentikasi: 'Auth',
  Pembayaran: 'Bayar',
  Infrastruktur: 'Infra',
  Jaringan: 'Jaringan',
  Keamanan: 'Keamanan',
  'Aplikasi Web': 'Web App',
};

const computeAverageDuration = (records: IncidentRecord[]): number => {
  if (records.length === 0) return 0;
  const total = records.reduce((sum, item) => sum + item.durationMinutes, 0);
  return Math.round(total / records.length);
};

const computeServiceSlaRate = (records: IncidentRecord[]): number => {
  if (records.length === 0) return 0;
  const compliant = records.filter(isIncidentWithinSla).length;
  return Number(((compliant / records.length) * 100).toFixed(1));
};

export const aggregateIncidentTimeSeries = (records: IncidentRecord[]): TimeSeriesPoint[] => {
  const buckets = new Map<string, { count: number; totalDuration: number }>();

  records.forEach((record) => {
    const existing = buckets.get(record.occurredAt) ?? { count: 0, totalDuration: 0 };
    buckets.set(record.occurredAt, {
      count: existing.count + 1,
      totalDuration: existing.totalDuration + record.durationMinutes,
    });
  });

  return Array.from(buckets.entries())
    .sort(([leftDate], [rightDate]) => leftDate.localeCompare(rightDate))
    .map(([dateKey, metrics]) => ({
      dateKey,
      label: formatShortAxisDate(dateKey),
      incidents: metrics.count,
      avgDuration: Math.round(metrics.totalDuration / metrics.count),
    }));
};

export const aggregateByService = (records: IncidentRecord[]): ServiceMetricPoint[] =>
  INCIDENT_SERVICES.map((service) => {
    const matched = records.filter((item) => item.service === service);
    return {
      service,
      shortLabel: SERVICE_SHORT_LABELS[service],
      count: matched.length,
      avgDuration: computeAverageDuration(matched),
      slaRate: computeServiceSlaRate(matched),
    };
  });

export const aggregateByPriority = (records: IncidentRecord[]): PriorityBreakdownPoint[] =>
  INCIDENT_PRIORITIES.map((priority) => {
    const count = records.filter((item) => item.priority === priority).length;
    const sharePercent = records.length === 0 ? 0 : Math.round((count / records.length) * 100);
    return { priority, count, sharePercent };
  });

export const aggregateByStatus = (records: IncidentRecord[]): StatusBreakdownPoint[] =>
  INCIDENT_STATUSES.map((status) => {
    const count = records.filter((item) => item.status === status).length;
    const sharePercent = records.length === 0 ? 0 : Math.round((count / records.length) * 100);
    return { status, count, sharePercent };
  });
