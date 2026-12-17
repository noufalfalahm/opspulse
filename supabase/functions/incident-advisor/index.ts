import { GoogleGenAI } from 'npm:@google/genai';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import {
  ADVISOR_RESPONSE_SCHEMA,
  ADVISOR_SYSTEM_INSTRUCTION,
  buildAdvisorUserInput,
} from './advisorPrompt.ts';
import {
  evaluateCors,
  validateAdvisorPayload,
  verifyAuthenticatedUser,
} from './advisorSecurity.ts';

const DEFAULT_MODEL = 'gemini-4-hydrogen';

const jsonResponse = (
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  status = 200,
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const parseStructuredOutput = (rawText: string): Record<string, unknown> => {
  const trimmed = rawText.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const parsed: unknown = JSON.parse(trimmed);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Format JSON dari model tidak sesuai.');
  }
  return parsed as Record<string, unknown>;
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

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ error: 'Konfigurasi Supabase server belum lengkap.' }, cors.headers, 500);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const authCheck = await verifyAuthenticatedUser(request, supabase);
  if (!authCheck.ok) {
    return jsonResponse({ error: authCheck.error }, cors.headers, authCheck.status);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: 'Payload JSON tidak valid.' }, cors.headers, 400);
  }

  const validated = validateAdvisorPayload(rawBody);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, cors.headers, 400);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    return jsonResponse(
      {
        configured: false,
        error:
          'GEMINI_API_KEY belum ditambahkan di Supabase Edge Function Secrets. Gunakan Instant Runbook lokal atau tambahkan secret GEMINI_API_KEY untuk mengaktifkan Analisis AI.',
      },
      cors.headers,
      503,
    );
  }

  const model = Deno.env.get('GEMINI_MODEL')?.trim() || DEFAULT_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model,
      system_instruction: ADVISOR_SYSTEM_INSTRUCTION,
      input: buildAdvisorUserInput(validated.data),
      store: false,
      response_format: {
        type: 'json_object',
        schema: ADVISOR_RESPONSE_SCHEMA,
      },
    });

    const outputText = interaction.output_text;
    if (!outputText) {
      throw new Error('Model AI tidak mengembalikan teks diagnosis.');
    }

    const parsed = parseStructuredOutput(outputText);
    return jsonResponse(
      {
        ok: true,
        advice: {
          ...parsed,
          source: 'ai',
          model,
          safetyMode: 'advisory-only',
        },
      },
      cors.headers,
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gagal menghubungi layanan Gemini AI.';
    return jsonResponse({ ok: false, error: message }, cors.headers, 502);
  }
});
