import { getSupabaseClient } from './supabaseClient';

export interface IncidentActivityItem {
  id: string;
  incidentId: string;
  actorName: string;
  action: string;
  note: string;
  createdAt: string;
}

interface ActivityDbRow {
  id: string;
  incident_id: string;
  actor_name: string | null;
  action: string;
  note: string | null;
  created_at: string;
}

const mapActivityRow = (row: ActivityDbRow): IncidentActivityItem => ({
  id: row.id,
  incidentId: row.incident_id,
  actorName: row.actor_name?.trim() || 'Sistem',
  action: row.action,
  note: row.note ?? '',
  createdAt: row.created_at,
});

export const incidentActivityRepository = {
  fetchByIncident: async (incidentId: string): Promise<IncidentActivityItem[]> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_activity_logs')
      .select('id, incident_id, actor_name, action, note, created_at')
      .eq('incident_id', incidentId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw new Error(`Gagal memuat riwayat insiden: ${error.message}`);
    return ((data ?? []) as ActivityDbRow[]).map(mapActivityRow);
  },

  addNote: async (
    incidentId: string,
    actorName: string,
    note: string,
  ): Promise<IncidentActivityItem> => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('incident_activity_logs')
      .insert({
        incident_id: incidentId,
        actor_name: actorName.trim() || 'Admin',
        action: 'Catatan progres',
        note: note.trim(),
      })
      .select('id, incident_id, actor_name, action, note, created_at')
      .single();

    if (error || !data) {
      throw new Error(`Gagal menyimpan catatan: ${error?.message ?? 'Respon kosong'}`);
    }
    return mapActivityRow(data as ActivityDbRow);
  },
};
