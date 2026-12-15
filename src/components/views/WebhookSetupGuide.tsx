import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { getGrafanaWebhookEndpoint } from '../../infrastructure/supabaseClient';

const WEBHOOK_SECRET_HEADER = 'x-grafana-webhook-secret';

export const WebhookSetupGuide = () => {
  const [copiedField, setCopiedField] = useState<'url' | 'header' | null>(null);
  const endpointUrl = getGrafanaWebhookEndpoint();

  const handleCopy = async (field: 'url' | 'header', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setCopiedField(null);
    }
  };

  return (
    <div
      className="mt-5 rounded-[8px] border p-4"
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <h3 className="text-xs font-semibold text-[var(--text-primary)]">
        Panduan Contact Point Webhook Grafana
      </h3>
      <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
        Pada Grafana Alerting → Contact points → Webhook (metode <span className="font-mono-tabular">POST</span>), gunakan endpoint dan nama custom HTTP header berikut. Isi nilai header dengan secret yang diatur pada server Supabase.
      </p>

      <div className="mt-3 space-y-2.5">
        <div>
          <span className="block text-[11px] font-medium text-[var(--text-muted)]">
            URL Webhook Endpoint
          </span>
          <div className="mt-1 flex items-center gap-2">
            <code
              className="font-mono-tabular min-w-0 flex-1 truncate rounded-[6px] border px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {endpointUrl}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy('url', endpointUrl)}
              aria-label="Salin URL Webhook Endpoint"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {copiedField === 'url' ? (
                <Check size={13} strokeWidth={1.75} style={{ color: 'var(--sem-success-text)' }} />
              ) : (
                <Copy size={13} strokeWidth={1.75} />
              )}
              <span>{copiedField === 'url' ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-medium text-[var(--text-muted)]">
            Nama Header Secret
          </span>
          <div className="mt-1 flex items-center gap-2">
            <code
              className="font-mono-tabular min-w-0 flex-1 truncate rounded-[6px] border px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {WEBHOOK_SECRET_HEADER}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy('header', WEBHOOK_SECRET_HEADER)}
              aria-label="Salin nama header secret Grafana"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-hover)] active:scale-[0.97]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {copiedField === 'header' ? (
                <Check size={13} strokeWidth={1.75} style={{ color: 'var(--sem-success-text)' }} />
              ) : (
                <Copy size={13} strokeWidth={1.75} />
              )}
              <span>{copiedField === 'header' ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
