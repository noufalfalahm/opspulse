import type { IncidentAdvice } from '../domain/incidentAdvisor';
import type { IncidentRecord } from '../domain/incidentSchema';
import { getSupabaseClient, getSupabasePublicConfig } from './supabaseClient';

export interface AiAdvisorResponse {
  ok: true;
  advice: IncidentAdvice;
}

export interface AiAdvisorFailure {
  ok: false;
  configured: boolean;
  error: string;
}

export const incidentAdvisorRepository = {
  async analyzeWithAi(
    incident: IncidentRecord,
    question?: string,
  ): Promise<AiAdvisorResponse | AiAdvisorFailure> {
    const { url, anonKey } = getSupabasePublicConfig();
    const supabase = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (sessionError || !accessToken) {
      return {
        ok: false,
        configured: true,
        error: 'Sesi login Anda telah berakhir. Silakan masuk kembali untuk menggunakan Analisis AI.',
      };
    }

    const endpoint = `${url.replace(/\/+$/, '')}/functions/v1/incident-advisor`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        incident: {
          code: incident.code,
          title: incident.title,
          service: incident.service,
          priority: incident.priority,
          status: incident.status,
          durationMinutes: incident.durationMinutes,
          assignee: incident.assignee,
          summary: incident.summary,
          source: incident.source,
          rawMetadata: incident.rawMetadata,
        },
        question: question?.trim() || undefined,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      configured?: boolean;
      advice?: IncidentAdvice;
      error?: string;
    };

    if (!response.ok || !payload.advice) {
      return {
        ok: false,
        configured: payload.configured !== false,
        error:
          payload.error ??
          `Layanan Asisten AI mengembalikan status HTTP ${response.status}.`,
      };
    }

    return { ok: true, advice: payload.advice };
  },
};
