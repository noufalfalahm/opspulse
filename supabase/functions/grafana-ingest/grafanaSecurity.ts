import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import type { GrafanaAlertPayload } from './grafanaMapper.ts';

export interface ValidatedWebhookPayload {
  mode: 'webhook';
  status?: string;
  alerts: GrafanaAlertPayload[];
}

export interface ValidatedPullPayload {
  mode: 'pull';
}

export type ValidatedIngestPayload = ValidatedWebhookPayload | ValidatedPullPayload;

export interface CorsEvaluation {
  allowed: boolean;
  headers: Record<string, string>;
}

const MAX_ALERTS_PER_REQUEST = 200;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isStringRecord = (value: unknown): value is Record<string, string> => {
  if (!isPlainObject(value)) return false;
  return Object.values(value).every((entry) => typeof entry === 'string');
};

const parseAllowedOrigins = (): string[] =>
  (Deno.env.get('ALLOWED_ORIGIN') ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const evaluateCors = (request: Request): CorsEvaluation => {
  const allowedOrigins = parseAllowedOrigins();
  const requestOrigin = request.headers.get('origin')?.trim().replace(/\/+$/, '') ?? '';

  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-grafana-webhook-secret',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };

  if (!requestOrigin) {
    if (allowedOrigins[0]) baseHeaders['Access-Control-Allow-Origin'] = allowedOrigins[0];
    return { allowed: true, headers: baseHeaders };
  }

  if (allowedOrigins.includes(requestOrigin)) {
    return {
      allowed: true,
      headers: { ...baseHeaders, 'Access-Control-Allow-Origin': requestOrigin },
    };
  }

  return { allowed: false, headers: baseHeaders };
};

const sha256Bytes = async (input: string): Promise<Uint8Array> => {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(digest);
};

export const constantTimeEquals = async (left: string, right: string): Promise<boolean> => {
  const [leftHash, rightHash] = await Promise.all([sha256Bytes(left), sha256Bytes(right)]);
  let diff = left.length === right.length ? 0 : 1;
  for (let i = 0; i < leftHash.length; i += 1) {
    diff |= leftHash[i] ^ rightHash[i];
  }
  return diff === 0;
};

export const verifyWebhookSecret = async (
  request: Request,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> => {
  const configuredSecret = Deno.env.get('GRAFANA_WEBHOOK_SECRET')?.trim();
  if (!configuredSecret) {
    return {
      ok: false,
      status: 500,
      error: 'GRAFANA_WEBHOOK_SECRET belum dikonfigurasi pada server.',
    };
  }

  const customHeader = request.headers.get('x-grafana-webhook-secret')?.trim();
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization')?.trim() ?? '');
  const providedSecret = customHeader || bearerMatch?.[1]?.trim();

  if (!providedSecret) {
    return {
      ok: false,
      status: 401,
      error: 'Header x-grafana-webhook-secret atau Authorization Bearer secret wajib disertakan.',
    };
  }

  const matched = await constantTimeEquals(providedSecret, configuredSecret);
  if (!matched) {
    return {
      ok: false,
      status: 401,
      error: 'Kredensial webhook Grafana tidak valid.',
    };
  }

  return { ok: true };
};

export const verifyAdminJwt = async (
  request: Request,
  supabase: SupabaseClient,
): Promise<{ ok: true; userId: string } | { ok: false; status: number; error: string }> => {
  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return {
      ok: false,
      status: 401,
      error: 'Header Authorization Bearer JWT wajib disertakan untuk mode pull.',
    };
  }

  const { data: authData, error: authError } = await supabase.auth.getUser(match[1]);
  if (authError || !authData.user) {
    return {
      ok: false,
      status: 401,
      error: 'Token autentikasi tidak valid atau sesi telah kedaluwarsa.',
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Akses ditolak: hanya pengguna dengan role admin yang dapat menarik data Grafana.',
    };
  }

  return { ok: true, userId: authData.user.id };
};

const isValidAlertItem = (candidate: unknown): candidate is GrafanaAlertPayload => {
  if (!isPlainObject(candidate)) return false;
  if (candidate.status !== undefined && typeof candidate.status !== 'string') return false;
  if (candidate.fingerprint !== undefined && typeof candidate.fingerprint !== 'string') return false;
  if (candidate.startsAt !== undefined && typeof candidate.startsAt !== 'string') return false;
  if (candidate.endsAt !== undefined && typeof candidate.endsAt !== 'string') return false;
  if (candidate.labels !== undefined && !isStringRecord(candidate.labels)) return false;
  if (candidate.annotations !== undefined && !isStringRecord(candidate.annotations)) return false;

  const labels = (candidate.labels ?? {}) as Record<string, string>;
  const annotations = (candidate.annotations ?? {}) as Record<string, string>;
  const hasIdentity = Boolean(
    candidate.fingerprint?.trim() || labels.alertname?.trim() || annotations.summary?.trim(),
  );
  return hasIdentity;
};

export const validateIngestPayload = (
  raw: unknown,
): { ok: true; payload: ValidatedIngestPayload } | { ok: false; error: string } => {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Payload harus berupa objek JSON yang valid.' };
  }

  if (raw.mode === 'pull') {
    return { ok: true, payload: { mode: 'pull' } };
  }

  if (raw.mode !== undefined && raw.mode !== 'webhook') {
    return { ok: false, error: 'Nilai `mode` harus berupa "webhook" atau "pull".' };
  }

  if (!Array.isArray(raw.alerts) || raw.alerts.length === 0) {
    return { ok: false, error: 'Payload webhook wajib menyertakan array `alerts` non-kosong.' };
  }

  if (raw.alerts.length > MAX_ALERTS_PER_REQUEST) {
    return {
      ok: false,
      error: `Jumlah alert melebihi batas maksimal ${MAX_ALERTS_PER_REQUEST} item per permintaan.`,
    };
  }

  if (raw.status !== undefined && typeof raw.status !== 'string') {
    return { ok: false, error: 'Field `status` tingkat atas harus berupa string.' };
  }

  const invalidIndex = raw.alerts.findIndex((item) => !isValidAlertItem(item));
  if (invalidIndex !== -1) {
    return {
      ok: false,
      error: `Skema alert pada indeks ke-${invalidIndex} tidak valid.`,
    };
  }

  return {
    ok: true,
    payload: {
      mode: 'webhook',
      status: raw.status,
      alerts: raw.alerts as GrafanaAlertPayload[],
    },
  };
};
