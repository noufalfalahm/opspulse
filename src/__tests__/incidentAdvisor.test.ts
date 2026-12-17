import { describe, expect, it } from 'vitest';
import { buildInstantRunbook } from '../domain/incidentAdvisor';
import type { IncidentRecord } from '../domain/incidentSchema';

const makeIncident = (overrides: Partial<IncidentRecord>): IncidentRecord => ({
  id: 'inc-1',
  code: 'INC-2401',
  title: 'Alert umum',
  service: 'Infrastruktur',
  priority: 'Tinggi',
  status: 'Terbuka',
  occurredAt: '2026-12-17',
  durationMinutes: 12,
  assignee: 'On-Call SRE',
  summary: 'Ringkasan insiden',
  source: 'grafana',
  externalId: 'fp-1',
  rawMetadata: { instance: 'node-exporter:9100' },
  createdAt: '2026-12-17T06:00:00Z',
  updatedAt: '2026-12-17T06:00:00Z',
  ...overrides,
});

describe('buildInstantRunbook', () => {
  it('returns CPU diagnostic runbook for high CPU alerts in advisory-only mode', () => {
    const advice = buildInstantRunbook(
      makeIncident({
        title: 'CPU Server Tinggi',
        summary: 'Penggunaan CPU melebihi 85%',
        rawMetadata: { alertname: 'HighCPUUsage', instance: 'prod-node-01:9100' },
      }),
    );

    expect(advice.source).toBe('runbook');
    expect(advice.safetyMode).toBe('advisory-only');
    expect(advice.headline).toContain('CPU');
    expect(advice.explanation).toContain('prod-node-01:9100');
    expect(advice.diagnosticCommands.length).toBeGreaterThan(0);
    expect(advice.diagnosticCommands.every((cmd) => cmd.risk === 'read-only')).toBe(true);
  });

  it('returns database runbook for PostgreSQL pool issues', () => {
    const advice = buildInstantRunbook(
      makeIncident({
        title: 'Connection Pool Penuh',
        service: 'Basis Data',
        summary: 'PostgreSQL max_connections hampir habis',
      }),
    );

    expect(advice.headline).toContain('Basis Data');
    expect(advice.rootCauses.length).toBeGreaterThanOrEqual(2);
    expect(advice.actionSteps.length).toBeGreaterThanOrEqual(2);
  });

  it('falls back cleanly for unrecognized alert titles', () => {
    const advice = buildInstantRunbook(
      makeIncident({
        title: 'Anomali Antrean Worker Khusus',
        service: 'Pembayaran',
        priority: 'Kritis',
        summary: 'Jumlah antrean tidak berkurang',
      }),
    );

    expect(advice.safetyMode).toBe('advisory-only');
    expect(advice.headline).toContain('Pembayaran');
    expect(advice.businessImpact).toContain('SLA');
  });
});
