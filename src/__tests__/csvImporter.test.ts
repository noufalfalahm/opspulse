import { describe, expect, it } from 'vitest';
import { parseIncidentsCsv } from '../infrastructure/csvImporter';

describe('parseIncidentsCsv', () => {
  it('parses RFC 4180 quoted commas and escaped quotes accurately', () => {
    const csv = [
      'Judul Insiden,Layanan,Prioritas,Status,Tanggal,Durasi (Menit),Penanggung Jawab,External ID,Ringkasan Teknis',
      '"Error 502, gateway ""jkt-01""",API Gateway,Kritis,Terbuka,2026-12-10,45,Raka,ext-001,"Dampak, perlu restart"',
    ].join('\r\n');

    const result = parseIncidentsCsv(csv);
    expect(result.fatalError).toBeNull();
    expect(result.validItems).toHaveLength(1);
    expect(result.invalidRows).toHaveLength(0);
    expect(result.validItems[0].draft.title).toBe('Error 502, gateway "jkt-01"');
    expect(result.validItems[0].externalId).toBe('ext-001');
  });

  it('reports invalid rows with exact row numbers and reasons', () => {
    const csv = [
      'Judul Insiden,Layanan,Prioritas,Status,Tanggal,Durasi (Menit),Penanggung Jawab',
      'AB,API Gateway,Kritis,Terbuka,2026-12-10,0,Raka',
      'Database replika lag,Basis Data,Tinggi,Investigasi,2026-12-11,60,Dina',
    ].join('\n');

    const result = parseIncidentsCsv(csv);
    expect(result.validItems).toHaveLength(1);
    expect(result.invalidRows).toHaveLength(1);
    expect(result.invalidRows[0].rowNumber).toBe(2);
    expect(result.invalidRows[0].reasons.length).toBeGreaterThan(0);
  });

  it('returns fatalError when required title header is missing', () => {
    const result = parseIncidentsCsv('Layanan,Status\nAPI Gateway,Terbuka');
    expect(result.fatalError).toBeTruthy();
    expect(result.validItems).toHaveLength(0);
  });
});
