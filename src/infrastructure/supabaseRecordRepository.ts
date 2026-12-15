import type {
  GrafanaSyncLog,
  IncidentDraft,
  IncidentRecord,
  IncidentSource,
} from '../domain/incidentSchema';
import {
  mapDbRowToIncident,
  mapDbRowToSyncLog,
  mapDraftToInsertRow,
  mapDraftToUpdateRow,
  type GrafanaSyncLogDbRow,
  type IncidentDbRow,
} from './recordMapper';
import { getSupabaseClient } from './supabaseClient';

export interface BulkUpsertIncidentInput {
  draft: IncidentDraft;
  source?: IncidentSource;
  externalId?: string | null;
  rawMetadata?: Record<string, unknown>;
}

export type RealtimeConnectionState = 'connecting' | 'connected' | 'disconnected';

export interface IncidentRealtimeCallbacks {
  onInsert: (record: IncidentRecord) => void;
  onUpdate: (record: IncidentRecord) => void;
  onDelete: (id: string) => void;
  onStatusChange?: (status: RealtimeConnectionState) => void;
}

const INCIDENTS_TABLE = 'incidents';
const SYNC_LOGS_TABLE = 'grafana_sync_logs';

const formatSupabaseError = (action: string, message: string): Error =>
  new Error(`Gagal ${action}: ${message}`);

export const supabaseRecordRepository = {
  fetchAll: async (): Promise<IncidentRecord[]> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from(INCIDENTS_TABLE)
      .select('*')
      .order('occurred_at', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw formatSupabaseError('memuat daftar insiden', error.message);
    return ((data ?? []) as IncidentDbRow[]).map(mapDbRowToIncident);
  },

  create: async (draft: IncidentDraft): Promise<IncidentRecord> => {
    const supabase = getSupabaseClient();
    const payload = mapDraftToInsertRow(draft, 'manual');
    const { data, error } = await supabase
      .from(INCIDENTS_TABLE)
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      throw formatSupabaseError('menyimpan insiden baru', error?.message ?? 'Respon kosong');
    }
    return mapDbRowToIncident(data as IncidentDbRow);
  },

  update: async (id: string, draft: IncidentDraft): Promise<IncidentRecord> => {
    const supabase = getSupabaseClient();
    const payload = mapDraftToUpdateRow(draft);
    const { data, error } = await supabase
      .from(INCIDENTS_TABLE)
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error || !data) {
      throw formatSupabaseError('memperbarui insiden', error?.message ?? 'Data tidak ditemukan');
    }
    return mapDbRowToIncident(data as IncidentDbRow);
  },

  remove: async (id: string): Promise<void> => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(INCIDENTS_TABLE).delete().eq('id', id);
    if (error) throw formatSupabaseError('menghapus insiden', error.message);
  },

  bulkUpsert: async (items: BulkUpsertIncidentInput[]): Promise<IncidentRecord[]> => {
    if (items.length === 0) return [];
    const supabase = getSupabaseClient();
    const withExternalId = items.filter((item) => Boolean(item.externalId?.trim()));
    const withoutExternalId = items.filter((item) => !item.externalId?.trim());
    const results: IncidentRecord[] = [];

    if (withExternalId.length > 0) {
      const rows = withExternalId.map((item) =>
        mapDraftToInsertRow(item.draft, item.source ?? 'csv_import', item.externalId, item.rawMetadata),
      );
      const { data, error } = await supabase
        .from(INCIDENTS_TABLE)
        .upsert(rows, { onConflict: 'external_id' })
        .select('*');
      if (error) throw formatSupabaseError('melakukan upsert massal', error.message);
      results.push(...((data ?? []) as IncidentDbRow[]).map(mapDbRowToIncident));
    }

    if (withoutExternalId.length > 0) {
      const rows = withoutExternalId.map((item) =>
        mapDraftToInsertRow(item.draft, item.source ?? 'csv_import', null, item.rawMetadata),
      );
      const { data, error } = await supabase.from(INCIDENTS_TABLE).insert(rows).select('*');
      if (error) throw formatSupabaseError('mengimpor data massal', error.message);
      results.push(...((data ?? []) as IncidentDbRow[]).map(mapDbRowToIncident));
    }

    return results;
  },

  fetchSyncLogs: async (limit = 8): Promise<GrafanaSyncLog[]> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from(SYNC_LOGS_TABLE)
      .select('*')
      .order('synced_at', { ascending: false })
      .limit(limit);

    if (error) throw formatSupabaseError('memuat log sinkronisasi Grafana', error.message);
    return ((data ?? []) as GrafanaSyncLogDbRow[]).map(mapDbRowToSyncLog);
  },

  triggerGrafanaPullSync: async (): Promise<{ recordsSynced: number }> => {
    const supabase = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (sessionError || !accessToken) {
      throw new Error('Sesi autentikasi tidak ditemukan. Silakan masuk kembali.');
    }

    const { data, error } = await supabase.functions.invoke('grafana-ingest', {
      body: { mode: 'pull' },
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (error) throw formatSupabaseError('menarik data dari Grafana', error.message);
    const payload = (data ?? {}) as { ok?: boolean; recordsSynced?: number; error?: string };
    if (payload.ok === false) {
      throw new Error(payload.error ?? 'Sinkronisasi Grafana gagal.');
    }
    return { recordsSynced: payload.recordsSynced ?? 0 };
  },

  subscribeToIncidents: (callbacks: IncidentRealtimeCallbacks): (() => void) => {
    const supabase = getSupabaseClient();
    callbacks.onStatusChange?.('connecting');

    const channel = supabase
      .channel('opspulse-incidents-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: INCIDENTS_TABLE },
        (payload) => {
          if (payload.new) callbacks.onInsert(mapDbRowToIncident(payload.new as IncidentDbRow));
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: INCIDENTS_TABLE },
        (payload) => {
          if (payload.new) callbacks.onUpdate(mapDbRowToIncident(payload.new as IncidentDbRow));
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: INCIDENTS_TABLE },
        (payload) => {
          const deletedId = (payload.old as { id?: string } | null)?.id;
          if (deletedId) callbacks.onDelete(deletedId);
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') callbacks.onStatusChange?.('connected');
        if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          callbacks.onStatusChange?.('disconnected');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
