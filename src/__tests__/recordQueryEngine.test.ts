import { describe, expect, it } from 'vitest';
import { getIsoDateDaysAgo } from '../domain/incidentCalendar';
import type { IncidentRecord } from '../domain/incidentSchema';
import {
  filterIncidentsByTable,
  paginateIncidents,
  sortIncidents,
} from '../domain/recordQueryEngine';

const sampleRecords: IncidentRecord[] = [
  {
    id: '1',
    code: 'INC-1001',
    title: 'Gateway timeout',
    service: 'API Gateway',
    priority: 'Kritis',
    status: 'Terbuka',
    occurredAt: getIsoDateDaysAgo(1),
    durationMinutes: 40,
    assignee: 'Raka',
    summary: '',
    externalId: null,
    source: 'manual',
    rawMetadata: {},
    createdAt: '',
    updatedAt: '',
  },
  {
    id: '2',
    code: 'INC-1002',
    title: 'DB backup selesai',
    service: 'Basis Data',
    priority: 'Rendah',
    status: 'Ditutup',
    occurredAt: getIsoDateDaysAgo(2),
    durationMinutes: 120,
    assignee: 'Dina',
    summary: '',
    externalId: null,
    source: 'grafana',
    rawMetadata: {},
    createdAt: '',
    updatedAt: '',
  },
];

describe('recordQueryEngine', () => {
  it('filters active-only incidents (Terbuka & Investigasi)', () => {
    const filtered = filterIncidentsByTable(sampleRecords, '', 'active');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].code).toBe('INC-1001');
  });

  it('sorts incidents by duration descending and paginates safely', () => {
    const sorted = sortIncidents(sampleRecords, 'durationMinutes', 'desc');
    expect(sorted[0].durationMinutes).toBe(120);

    const page = paginateIncidents(sorted, 99, 1);
    expect(page.currentPage).toBe(2);
    expect(page.items).toHaveLength(1);
  });
});
