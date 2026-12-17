import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

const readEnvValue = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

export const isSupabaseConfigured = (): boolean => {
  const url = readEnvValue(import.meta.env.VITE_SUPABASE_URL);
  const anonKey = readEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);
  return Boolean(url && anonKey);
};

export const getSupabasePublicConfig = (): { url: string; anonKey: string } => {
  const url = readEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
  const anonKey = readEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);
  if (!url || !anonKey) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap: pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terisi pada file .env.',
    );
  }
  return { url, anonKey };
};

export const getGrafanaWebhookEndpoint = (): string => {
  const url = readEnvValue(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '');
  if (!url) return 'https://<project-ref>.supabase.co/functions/v1/grafana-ingest';
  return `${url}/functions/v1/grafana-ingest`;
};

export const getSupabaseClient = (): SupabaseClient => {
  if (cachedClient) return cachedClient;

  const url = readEnvValue(import.meta.env.VITE_SUPABASE_URL);
  const anonKey = readEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

  if (!url || !anonKey) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap: pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY terisi pada file .env.',
    );
  }

  cachedClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
    realtime: { params: { eventsPerSecond: 10 } },
  });

  return cachedClient;
};
