const GRAFANA_URL_STORAGE_KEY = 'opspulse:grafana-url:v1';
const DEFAULT_GRAFANA_URL = 'http://localhost:3000';

export const isSafeHttpUrl = (candidate: unknown): candidate is string => {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const loadGrafanaBaseUrl = (): string => {
  try {
    const saved = window.localStorage.getItem(GRAFANA_URL_STORAGE_KEY);
    if (isSafeHttpUrl(saved)) return saved.replace(/\/+$/, '');
    return DEFAULT_GRAFANA_URL;
  } catch {
    return DEFAULT_GRAFANA_URL;
  }
};

export const saveGrafanaBaseUrl = (url: string): boolean => {
  if (!isSafeHttpUrl(url)) return false;
  try {
    window.localStorage.setItem(GRAFANA_URL_STORAGE_KEY, url.trim().replace(/\/+$/, ''));
    return true;
  } catch {
    return false;
  }
};

export const resolveIncidentGrafanaUrl = (
  rawMetadata: Record<string, unknown>,
): string => {
  if (isSafeHttpUrl(rawMetadata.generatorURL)) {
    return rawMetadata.generatorURL.trim();
  }
  return `${loadGrafanaBaseUrl()}/d/opspulse-full-monitoring`;
};
