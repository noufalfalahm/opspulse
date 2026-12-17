import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

export interface ValidatedAdvisorRequest {
  incident: {
    code: string;
    title: string;
    service: string;
    priority: string;
    status: string;
    durationMinutes: number;
    assignee: string;
    summary: string;
    source: string;
    rawMetadata: Record<string, unknown> | null;
  };
  question?: string;
}

export interface CorsEvaluation {
  allowed: boolean;
  headers: Record<string, string>;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseAllowedOrigins = (): string[] =>
  (Deno.env.get('ALLOWED_ORIGIN') ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const evaluateCors = (request: Request): CorsEvaluation => {
  const allowedOrigins = parseAllowedOrigins();
  const requestOrigin = request.headers.get('origin')?.trim().replace(/\/+$/, '') ?? '';

  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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

export const verifyAuthenticatedUser = async (
  request: Request,
  supabase: SupabaseClient,
): Promise<{ ok: true; userId: string } | { ok: false; status: number; error: string }> => {
  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    return {
      ok: false,
      status: 401,
      error: 'Autentikasi diperlukan untuk menggunakan Asisten Insiden AI.',
    };
  }

  const { data, error } = await supabase.auth.getUser(match[1]);
  if (error || !data.user) {
    return {
      ok: false,
      status: 401,
      error: 'Sesi autentikasi tidak valid atau telah kedaluwarsa.',
    };
  }

  return { ok: true, userId: data.user.id };
};

const clipString = (value: unknown, maxLen: number, fallback = ''): string => {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
};

export const validateAdvisorPayload = (
  raw: unknown,
): { ok: true; data: ValidatedAdvisorRequest } | { ok: false; error: string } => {
  if (!isPlainObject(raw) || !isPlainObject(raw.incident)) {
    return { ok: false, error: 'Payload harus menyertakan objek `incident` yang valid.' };
  }

  const inc = raw.incident;
  const title = clipString(inc.title, 200);
  const service = clipString(inc.service, 80);
  if (!title || !service) {
    return { ok: false, error: 'Field `incident.title` dan `incident.service` wajib diisi.' };
  }

  const question =
    typeof raw.question === 'string' && raw.question.trim()
      ? raw.question.trim().slice(0, 400)
      : undefined;

  const durationRaw = typeof inc.durationMinutes === 'number' && Number.isFinite(inc.durationMinutes)
    ? Math.max(0, Math.min(10080, Math.round(inc.durationMinutes)))
    : 0;

  return {
    ok: true,
    data: {
      incident: {
        code: clipString(inc.code, 40, 'INC-UNKNOWN'),
        title,
        service,
        priority: clipString(inc.priority, 30, 'Sedang'),
        status: clipString(inc.status, 30, 'Terbuka'),
        durationMinutes: durationRaw,
        assignee: clipString(inc.assignee, 80, 'On-Call SRE'),
        summary: clipString(inc.summary, 1200),
        source: clipString(inc.source, 30, 'grafana'),
        rawMetadata: isPlainObject(inc.rawMetadata) ? inc.rawMetadata : null,
      },
      question,
    },
  };
};
