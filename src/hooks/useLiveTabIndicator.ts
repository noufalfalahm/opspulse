import { useEffect } from 'react';

const DEFAULT_TITLE = 'OpsPulse — Monitoring Insiden & Operasional IT';

type AlertSeverity = 'normal' | 'warning' | 'critical';

const buildFaviconDataUrl = (severity: AlertSeverity): string => {
  const badgeColor =
    severity === 'critical' ? '#ef4444' : severity === 'warning' ? '#f59e0b' : null;
  const bgFill = severity === 'critical' ? '#18181b' : '#1d4ed8';
  const strokeColor = severity === 'critical' ? '#ef4444' : '#60a5fa';

  const badgeMarkup = badgeColor
    ? `<circle cx="25.5" cy="6.5" r="5.5" fill="${badgeColor}" stroke="#09090b" stroke-width="1.6"/>`
    : '';

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">',
    `<rect x="2" y="2" width="28" height="28" rx="7" fill="${bgFill}"/>`,
    `<rect x="2.75" y="2.75" width="26.5" height="26.5" rx="6.25" fill="none" stroke="${strokeColor}" stroke-opacity="0.65" stroke-width="1.3"/>`,
    '<path d="M6.5 17H11L13.5 9.5L17.5 22.5L20.5 14L22.5 17H25.5" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    badgeMarkup,
    '</svg>',
  ].join('');

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const ensureFaviconLink = (): HTMLLinkElement => {
  const existing = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (existing) return existing;
  const link = document.createElement('link');
  link.rel = 'icon';
  link.type = 'image/svg+xml';
  document.head.appendChild(link);
  return link;
};

export const useLiveTabIndicator = (openCount: number, criticalCount: number): void => {
  useEffect(() => {
    const severity: AlertSeverity =
      criticalCount > 0 ? 'critical' : openCount > 0 ? 'warning' : 'normal';

    const link = ensureFaviconLink();
    link.type = 'image/svg+xml';
    link.href = buildFaviconDataUrl(severity);

    if (criticalCount > 0) {
      document.title = `(${openCount}) FIRING — OpsPulse`;
    } else if (openCount > 0) {
      document.title = `(${openCount}) Alert — OpsPulse`;
    } else {
      document.title = DEFAULT_TITLE;
    }

    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [openCount, criticalCount]);
};
