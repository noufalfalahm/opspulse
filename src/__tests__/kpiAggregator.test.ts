import { describe, expect, it } from 'vitest';
import { getIsoDateDaysAgo } from '../domain/incidentCalendar';
import type { IncidentRecord } from '../domain/incidentSchema';
import { computeKpiMetrics } from '../domain/kpiAggregator';

const makeIncident = (overrides: Partial<IncidentRecord> = {}): IncidentRecord => ({
  id: 'uuid-1',
  code: 'INC-1001',
  title: 'Latensi tinggi API Gateway',
  service: 'API Gateway',
  priority: 'Kritis',
  status: 'Terbuka',
  occurredAt: getIsoDateDaysAgo(1),
  durationMinutes: 45,
  assignee: 'SRE On-Call',
  summary: 'Catatan teknis',
  externalId: null,
  source: 'manual',
  rawMetadata: {},
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('computeKpiMetrics', () => {
  it('handles empty datasets safely without NaN or Infinity', () => {
    const metrics = computeKpiMetrics([], [], '30d');
    expect(metrics).toHaveLength(4);
    metrics.forEach((metric) => {
      expect(Number.isFinite(metric.rawValue)).toBe(true);
      expect(metric.formattedValue).not.toContain('NaN');
      expect(metric.formattedValue).not.toContain('Infinity');
      expect(metric.trendDisplay).toBe('—');
    });
  });

  it('shows Data baru when previous period is empty and current has records', () => {
    const active = [makeIncident({ durationMinutes: 30, status: 'Terbuka' })];
    const metrics = computeKpiMetrics(active, [], '7d');
    const total = metrics.find((m) => m.id === 'total');
    expect(total?.rawValue).toBe(1);
    expect(total?.trendDisplay).toBe('Data baru');
  });

  it('calculates SLA compliance and MTTR accurately', () => {
    const active = [
      makeIncident({ id: '1', priority: 'Kritis', durationMinutes: 40, status: 'Selesai' }),
      makeIncident({ id: '2', priority: 'Kritis', durationMinutes: 90, status: 'Terbuka' }),
    ];
    const previous = [
      makeIncident({ id: '3', priority: 'Kritis', durationMinutes: 50, status: 'Selesai' }),
    ];

    const metrics = computeKpiMetrics(active, previous, '30d');
    const open = metrics.find((m) => m.id === 'open');
    const mttr = metrics.find((m) => m.id === 'mttr');
    const sla = metrics.find((m) => m.id === 'sla');

    expect(open?.rawValue).toBe(1);
    expect(mttr?.rawValue).toBe(65);
    expect(sla?.rawValue).toBe(50);
  });
});
