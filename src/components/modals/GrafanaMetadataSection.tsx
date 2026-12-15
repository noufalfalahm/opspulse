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

  if (entries.length === 0) return null;

  return (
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
  );
};
