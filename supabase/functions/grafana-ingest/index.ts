import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import {
  mapGrafanaAlertToIncident,
  mapGrafanaAnnotationToIncident,
  type GrafanaAlertPayload,
  type GrafanaAnnotationPayload,
  type IncidentUpsertRow,
} from './grafanaMapper.ts';
import {
  evaluateCors,
  validateIngestPayload,
  verifyAdminJwt,
  verifyWebhookSecret,
} from './grafanaSecurity.ts';

const jsonResponse = (
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  status = 200,
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const createServiceClient = (): SupabaseClient => {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi.');
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
};

const writeSyncLog = async (
  supabase: SupabaseClient,
  triggerType: 'webhook' | 'pull',
  recordsSynced: number,
  status: 'success' | 'partial' | 'error',
  errorMessage: string | null,
): Promise<void> => {
  await supabase.from('grafana_sync_logs').insert({
    trigger_type: triggerType,
    records_synced: recordsSynced,
    status,
    error_message: errorMessage,
  });
};

const deduplicateRows = (rows: IncidentUpsertRow[]): IncidentUpsertRow[] => {
  const byExternalId = new Map<string, IncidentUpsertRow>();
  for (const row of rows) {
    const existing = byExternalId.get(row.external_id);
    if (!existing || row.status === 'Selesai') {
      byExternalId.set(row.external_id, row);
    }
  }
  return Array.from(byExternalId.values());
};

const upsertIncidents = async (
  supabase: SupabaseClient,
  rows: IncidentUpsertRow[],
): Promise<number> => {
  const uniqueRows = deduplicateRows(rows);
  if (uniqueRows.length === 0) return 0;
  const { data, error } = await supabase
    .from('incidents')
    .upsert(uniqueRows, { onConflict: 'external_id' })
    .select('id');

  if (error) throw new Error(`Gagal upsert ke tabel incidents: ${error.message}`);
  return data?.length ?? uniqueRows.length;
};

const autoResolveClearedGrafanaAlerts = async (
  supabase: SupabaseClient,
  activeExternalIds: Set<string>,
): Promise<number> => {
  const { data: openRows, error } = await supabase
    .from('incidents')
    .select('id, external_id')
    .eq('source', 'grafana')
    .in('status', ['Terbuka', 'Investigasi']);

  if (error || !openRows) return 0;

  const clearedIds = openRows
    .filter((row) => row.external_id && !activeExternalIds.has(row.external_id))
    .map((row) => row.id);

  if (clearedIds.length === 0) return 0;

  const { error: updateError } = await supabase
    .from('incidents')
    .update({ status: 'Selesai' })
    .in('id', clearedIds);

  if (updateError) return 0;
  return clearedIds.length;
};

const pullFromGrafanaApi = async (): Promise<IncidentUpsertRow[]> => {
  const baseUrl = Deno.env.get('GRAFANA_URL')?.replace(/\/+$/, '');
  const apiToken = Deno.env.get('GRAFANA_API_TOKEN');
  if (!baseUrl || !apiToken) {
    throw new Error('GRAFANA_URL atau GRAFANA_API_TOKEN belum dikonfigurasi pada server.');
  }

  const headers = { Authorization: `Bearer ${apiToken}`, Accept: 'application/json' };
  const alertsRes = await fetch(`${baseUrl}/api/alertmanager/grafana/api/v2/alerts`, { headers });
  if (alertsRes.ok) {
    const rawAlerts: unknown = await alertsRes.json();
    if (Array.isArray(rawAlerts) && rawAlerts.length > 0) {
      return (rawAlerts as GrafanaAlertPayload[]).map((alert) =>
        mapGrafanaAlertToIncident(alert, 'firing'),
      );
    }
  }

  const annRes = await fetch(`${baseUrl}/api/annotations?type=alert&limit=50`, { headers });
  if (!annRes.ok) {
    throw new Error(`Grafana API mengembalikan status HTTP ${annRes.status}.`);
  }

  const rawAnnotations: unknown = await annRes.json();
  if (!Array.isArray(rawAnnotations)) return [];
  return (rawAnnotations as GrafanaAnnotationPayload[]).map(mapGrafanaAnnotationToIncident);
};

Deno.serve(async (request: Request): Promise<Response> => {
  const cors = evaluateCors(request);
  if (!cors.allowed) {
    return jsonResponse({ error: 'Origin tidak diizinkan oleh kebijakan CORS.' }, cors.headers, 403);
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors.headers });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak didukung. Gunakan POST.' }, cors.headers, 405);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: 'Payload JSON tidak valid.' }, cors.headers, 400);
  }

  const validated = validateIngestPayload(rawBody);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, cors.headers, 400);
  }

  let supabase: SupabaseClient;
  try {
    supabase = createServiceClient();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Konfigurasi server tidak lengkap.';
    return jsonResponse({ error: message }, cors.headers, 500);
  }

  const { payload } = validated;

  if (payload.mode === 'pull') {
    const adminCheck = await verifyAdminJwt(request, supabase);
    if (!adminCheck.ok) {
      return jsonResponse({ error: adminCheck.error }, cors.headers, adminCheck.status);
    }
  } else {
    const secretCheck = await verifyWebhookSecret(request);
    if (!secretCheck.ok) {
      return jsonResponse({ error: secretCheck.error }, cors.headers, secretCheck.status);
    }
  }

  try {
    const rows =
      payload.mode === 'pull'
        ? await pullFromGrafanaApi()
        : payload.alerts.map((alert) => mapGrafanaAlertToIncident(alert, payload.status));

    const syncedCount = await upsertIncidents(supabase, rows);
    const autoResolvedCount =
      payload.mode === 'pull'
        ? await autoResolveClearedGrafanaAlerts(
            supabase,
            new Set(rows.filter((r) => r.status !== 'Selesai').map((r) => r.external_id)),
          )
        : 0;

    await writeSyncLog(supabase, payload.mode, syncedCount + autoResolvedCount, 'success', null);

    return jsonResponse(
      {
        ok: true,
        mode: payload.mode,
        recordsSynced: syncedCount,
        autoResolved: autoResolvedCount,
      },
      cors.headers,
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses data Grafana.';
    await writeSyncLog(supabase, payload.mode, 0, 'error', message).catch(() => undefined);
    return jsonResponse(
      { ok: false, error: message },
      cors.headers,
      payload.mode === 'pull' ? 502 : 500,
    );
  }
});
