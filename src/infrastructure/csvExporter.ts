import { getTodayIsoDate } from '../domain/incidentCalendar';
import {
  INCIDENT_SOURCE_LABELS,
  isIncidentWithinSla,
  type IncidentRecord,
} from '../domain/incidentSchema';

export interface CsvExportResult {
  ok: boolean;
  filename: string;
  rowCount: number;
  errorMessage: string | null;
}

const CSV_HEADERS = [
  'ID',
  'Judul Insiden',
  'Layanan',
  'Prioritas',
  'Status',
  'Tanggal',
  'Durasi (Menit)',
  'Kepatuhan SLA',
  'Penanggung Jawab',
  'Sumber',
  'External ID',
  'Ringkasan Teknis',
];

const escapeCsvField = (rawValue: string | number): string => {
  const text = String(rawValue);
  const requiresQuotes = /[",\r\n]/.test(text);
  if (!requiresQuotes) return text;
  return `"${text.replace(/"/g, '""')}"`;
};

export const serializeIncidentsToCsv = (records: IncidentRecord[]): string => {
  const headerLine = CSV_HEADERS.map(escapeCsvField).join(',');
  const dataLines = records.map((record) =>
    [
      record.code,
      record.title,
      record.service,
      record.priority,
      record.status,
      record.occurredAt,
      record.durationMinutes,
      isIncidentWithinSla(record) ? 'Memenuhi SLA' : 'Melewati SLA',
      record.assignee,
      INCIDENT_SOURCE_LABELS[record.source],
      record.externalId ?? '',
      record.summary,
    ]
      .map(escapeCsvField)
      .join(','),
  );

  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
};

export const exportIncidentsCsv = (records: IncidentRecord[]): CsvExportResult => {
  const filename = `opspulse-insiden-${getTodayIsoDate()}.csv`;

  if (records.length === 0) {
    return {
      ok: false,
      filename,
      rowCount: 0,
      errorMessage: 'Tidak ada data terfilter untuk diekspor.',
    };
  }

  try {
    const csvContent = serializeIncidentsToCsv(records);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = window.URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(objectUrl);

    return { ok: true, filename, rowCount: records.length, errorMessage: null };
  } catch {
    return {
      ok: false,
      filename,
      rowCount: 0,
      errorMessage: 'Gagal membuat berkas CSV. Coba ulangi beberapa saat lagi.',
    };
  }
};
