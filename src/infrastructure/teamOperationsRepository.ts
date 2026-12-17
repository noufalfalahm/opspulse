import type { IncidentRecord } from '../domain/incidentSchema';
import { mapDbRowToIncident, type IncidentDbRow } from './recordMapper';
import { getSupabaseClient } from './supabaseClient';

export interface AutoClosePolicyConfig {
  daysThreshold: number;
  includeOpen: boolean;
  autoRunOnLoad: boolean;
}

export interface AutoCloseLogEntry {
  id: string;
  executedAt: string;
  executedBy: string;
  daysThreshold: number;
  includeOpen: boolean;
  closedCount: number;
  closedCodes: string[];
  note: string;
}

export interface AutoCloseRunResult {
  closedCount: number;
  closedCodes: string[];
  daysThreshold: number;
  includeOpen: boolean;
  note: string;
}

interface AutoCloseLogDbRow {
  id: string;
  executed_at: string;
  executed_by: string;
  days_threshold: number;
  include_open: boolean;
  closed_count: number;
  closed_codes: string[] | null;
  note: string | null;
}

const POLICY_STORAGE_KEY = 'opspulse:autoclose-policy:v1';

const DEFAULT_POLICY: AutoClosePolicyConfig = {
  daysThreshold: 14,
  includeOpen: false,
  autoRunOnLoad: true,
};

export const loadAutoClosePolicy = (): AutoClosePolicyConfig => {
  try {
    const raw = window.localStorage.getItem(POLICY_STORAGE_KEY);
    if (!raw) return DEFAULT_POLICY;
    const parsed = JSON.parse(raw) as Partial<AutoClosePolicyConfig>;
    const days =
      typeof parsed.daysThreshold === 'number' && Number.isFinite(parsed.daysThreshold)
        ? Math.max(1, Math.min(365, Math.round(parsed.daysThreshold)))
        : 14;
    return {
      daysThreshold: days,
      includeOpen: Boolean(parsed.includeOpen),
      autoRunOnLoad: parsed.autoRunOnLoad !== false,
    };
  } catch {
    return DEFAULT_POLICY;
  }
};

export const saveAutoClosePolicy = (policy: AutoClosePolicyConfig): void => {
  try {
    window.localStorage.setItem(POLICY_STORAGE_KEY, JSON.stringify(policy));
  } catch {
    // Ignore storage quota restrictions
  }
};

const escapeCsvCell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const exportAutoCloseLogsCsv = (logs: AutoCloseLogEntry[]): { ok: boolean; filename?: string } => {
  if (logs.length === 0) return { ok: false };
  const headers = [
    'Waktu Eksekusi',
    'Pelaksana',
    'Batas Hari',
    'Sertakan Terbuka/Investigasi',
    'Jumlah Ditutup',
    'Daftar Kode Insiden',
    'Catatan',
  ];

  const rows = logs.map((entry) => [
    entry.executedAt,
    entry.executedBy,
    String(entry.daysThreshold),
    entry.includeOpen ? 'Ya' : 'Tidak (Hanya Selesai)',
    String(entry.closedCount),
    entry.closedCodes.join(' | '),
    entry.note,
  ]);

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((cells) => cells.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `opspulse-log-autoclose-${dateStamp}.csv`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return { ok: true, filename };
};

export const teamOperationsRepository = {
  async claimIncident(incidentId: string): Promise<IncidentRecord> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('claim_incident', {
      p_incident_id: incidentId,
    });
    if (error || !data) {
      throw new Error(
        error?.message ||
          'Gagal mengambil alih insiden. Pastikan migrasi SQL 005 sudah dijalankan di Supabase.',
      );
    }
    return mapDbRowToIncident(data as IncidentDbRow);
  },

  async releaseIncident(incidentId: string): Promise<IncidentRecord> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('release_incident', {
      p_incident_id: incidentId,
    });
    if (error || !data) {
      throw new Error(
        error?.message ||
          'Gagal melepas insiden. Pastikan migrasi SQL 005 sudah dijalankan di Supabase.',
      );
    }
    return mapDbRowToIncident(data as IncidentDbRow);
  },

  async runAutoClose(
    daysThreshold: number,
    includeOpen: boolean,
    logEmpty = true,
  ): Promise<AutoCloseRunResult> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('auto_close_old_incidents', {
      p_days: daysThreshold,
      p_include_open: includeOpen,
      p_log_empty: logEmpty,
    });
    if (error || !data) {
      throw new Error(
        error?.message ||
          'Gagal menjalankan auto-close. Pastikan migrasi SQL 005 sudah dijalankan di Supabase.',
      );
    }
    const payload = data as {
      closed_count?: number;
      closed_codes?: string[];
      days_threshold?: number;
      include_open?: boolean;
      note?: string;
    };
    return {
      closedCount: payload.closed_count ?? 0,
      closedCodes: Array.isArray(payload.closed_codes) ? payload.closed_codes : [],
      daysThreshold: payload.days_threshold ?? daysThreshold,
      includeOpen: Boolean(payload.include_open),
      note: payload.note ?? '',
    };
  },

  async fetchAutoCloseLogs(limit = 30): Promise<AutoCloseLogEntry[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_autoclose_logs')
      .select('id, executed_at, executed_by, days_threshold, include_open, closed_count, closed_codes, note')
      .order('executed_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Gagal memuat log auto-close: ${error.message}`);
    }

    return ((data ?? []) as AutoCloseLogDbRow[]).map((row) => ({
      id: row.id,
      executedAt: row.executed_at,
      executedBy: row.executed_by,
      daysThreshold: row.days_threshold,
      includeOpen: row.include_open,
      closedCount: row.closed_count,
      closedCodes: Array.isArray(row.closed_codes) ? row.closed_codes : [],
      note: row.note ?? '',
    }));
  },
};
