import { ExternalLink } from 'lucide-react';
import {
  isSafeHttpUrl,
  resolveIncidentGrafanaUrl,
} from '../../infrastructure/grafanaUrlRepository';

interface GrafanaMetadataSectionProps {
  rawMetadata: Record<string, unknown>;
}

export const GrafanaMetadataSection = ({ rawMetadata }: GrafanaMetadataSectionProps) => {
  const entries = ['alertname', 'instance', 'severity']
    .map((key): [string, string] | null => {
      const value = rawMetadata[key];
      return typeof value === 'string' && value.trim() ? [key, value] : null;
    })
    .filter((entry): entry is [string, string] => entry !== null);

  const hasExactAlertLink = isSafeHttpUrl(rawMetadata.generatorURL);
  const grafanaTargetUrl = resolveIncidentGrafanaUrl(rawMetadata);

  return (
    <div className="space-y-3">
      {entries.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-[var(--text-secondary)]">Metadata Grafana</h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entries.map(([key, value]) => (
              <span
                key={key}
                className="font-mono-tabular rounded-[6px] border px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                {key}={value}
              </span>
            ))}
          </div>
        </div>
      )}

      <a
        href={grafanaTargetUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-[6px] border px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.98]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <ExternalLink size={14} strokeWidth={1.75} style={{ color: 'var(--accent-stroke)' }} />
        <span>{hasExactAlertLink ? 'Buka alert ini di Grafana' : 'Buka dashboard Grafana'}</span>
      </a>
    </div>
  );
};
