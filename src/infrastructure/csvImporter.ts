import { getTodayIsoDate } from '../domain/incidentCalendar';
import {
  INCIDENT_PRIORITIES,
  INCIDENT_SERVICES,
  INCIDENT_STATUSES,
  type IncidentDraft,
  type IncidentPriority,
  type IncidentService,
  type IncidentStatus,
} from '../domain/incidentSchema';
import { hasValidationErrors, validateIncidentDraft } from '../domain/recordValidator';
import { parseCsvMatrix } from './csvParser';
import type { BulkUpsertIncidentInput } from './supabaseRecordRepository';

export interface CsvRowPreview {
  rowNumber: number;
  title: string;
  service: IncidentService;
  priority: IncidentPriority;
  status: IncidentStatus;
  occurredAt: string;
  durationMinutes: number;
  assignee: string;
  externalId: string | null;
}

export interface CsvRowValidationError {
  rowNumber: number;
  titlePreview: string;
  reasons: string[];
}

export interface CsvParseResult {
  validItems: BulkUpsertIncidentInput[];
  validPreviews: CsvRowPreview[];
  invalidRows: CsvRowValidationError[];
  totalRows: number;
  fatalError: string | null;
}

const TEMPLATE_HEADERS = [
  'Judul Insiden',
  'Layanan',
  'Prioritas',
  'Status',
  'Tanggal',
  'Durasi (Menit)',
  'Penanggung Jawab',
  'External ID',
  'Ringkasan Teknis',
];

const findHeaderIndex = (headers: string[], aliases: string[]): number =>
  headers.findIndex((header) => aliases.includes(header.toLowerCase()));

const matchEnumOrRaw = <T extends string>(raw: string, allowed: readonly T[], fallback: T): T => {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  const matched = allowed.find((item) => item.toLowerCase() === trimmed.toLowerCase());
  return (matched ?? trimmed) as T;
};

export const parseIncidentsCsv = (csvText: string): CsvParseResult => {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      validItems: [],
      validPreviews: [],
      invalidRows: [],
      totalRows: 0,
      fatalError: 'Berkas CSV kosong atau hanya berisi baris header.',
    };
  }

  const headers = matrix[0];
  const idx = {
    title: findHeaderIndex(headers, ['judul insiden', 'judul', 'title']),
    service: findHeaderIndex(headers, ['layanan', 'kategori', 'service', 'category']),
    priority: findHeaderIndex(headers, ['prioritas', 'priority']),
    status: findHeaderIndex(headers, ['status']),
    occurredAt: findHeaderIndex(headers, ['tanggal', 'occurred_at', 'date']),
    duration: findHeaderIndex(headers, ['durasi (menit)', 'durasi', 'duration_minutes']),
    assignee: findHeaderIndex(headers, ['penanggung jawab', 'pic', 'assignee']),
    summary: findHeaderIndex(headers, ['ringkasan teknis', 'ringkasan', 'summary']),
    externalId: findHeaderIndex(headers, ['external id', 'external_id']),
  };

  if (idx.title === -1) {
    return {
      validItems: [],
      validPreviews: [],
      invalidRows: [],
      totalRows: matrix.length - 1,
      fatalError: 'Header wajib "Judul Insiden" atau "title" tidak ditemukan.',
    };
  }

  const validItems: BulkUpsertIncidentInput[] = [];
  const validPreviews: CsvRowPreview[] = [];
  const invalidRows: CsvRowValidationError[] = [];

  matrix.slice(1).forEach((cells, rowOffset) => {
    const rowNumber = rowOffset + 2;
    const rawTitle = cells[idx.title] ?? '';
    const draft: IncidentDraft = {
      title: rawTitle,
      service: matchEnumOrRaw(
        idx.service >= 0 ? (cells[idx.service] ?? '') : '',
        INCIDENT_SERVICES,
        'Infrastruktur',
      ),
      priority: matchEnumOrRaw(
        idx.priority >= 0 ? (cells[idx.priority] ?? '') : '',
        INCIDENT_PRIORITIES,
        'Sedang',
      ),
      status: matchEnumOrRaw(
        idx.status >= 0 ? (cells[idx.status] ?? '') : '',
        INCIDENT_STATUSES,
        'Terbuka',
      ),
      occurredAt: (idx.occurredAt >= 0 && cells[idx.occurredAt]) || getTodayIsoDate(),
      durationMinutes: (idx.duration >= 0 && cells[idx.duration]) || '30',
      assignee: (idx.assignee >= 0 && cells[idx.assignee]) || 'Tim Operasional',
      summary: idx.summary >= 0 ? (cells[idx.summary] ?? '') : '',
    };

    const validationErrors = validateIncidentDraft(draft);
    if (hasValidationErrors(validationErrors)) {
      invalidRows.push({
        rowNumber,
        titlePreview: rawTitle.trim() || '(Judul kosong)',
        reasons: Object.values(validationErrors).filter(Boolean) as string[],
      });
      return;
    }

    const externalId =
      idx.externalId >= 0 && cells[idx.externalId] ? cells[idx.externalId] : null;
    validItems.push({ draft, source: 'csv_import', externalId });
    validPreviews.push({
      rowNumber,
      title: draft.title.trim(),
      service: draft.service,
      priority: draft.priority,
      status: draft.status,
      occurredAt: draft.occurredAt,
      durationMinutes: Number.parseInt(draft.durationMinutes, 10),
      assignee: draft.assignee.trim(),
      externalId,
    });
  });

  return {
    validItems,
    validPreviews,
    invalidRows,
    totalRows: matrix.length - 1,
    fatalError: null,
  };
};

export const downloadCsvImportTemplate = (): boolean => {
  try {
    const csvHeader = `\uFEFF${TEMPLATE_HEADERS.join(',')}\r\n`;
    const blob = new Blob([csvHeader], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'opspulse-template-import.csv';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
};
