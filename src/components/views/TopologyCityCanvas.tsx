import { useState } from 'react';
import { formatDurationMinutes } from '../../domain/incidentCalendar';
import type { IncidentRecord, IncidentService } from '../../domain/incidentSchema';
import { TopologyAlertOverlay } from './TopologyAlertOverlay';

export interface ServiceNodeStats {
  total: number;
  open: number;
  hasCritical: boolean;
  avgMttr: number;
  slaRate: number;
  items: IncidentRecord[];
}

interface TopologyCityCanvasProps {
  selectedService: IncidentService;
  isHighAlert: boolean;
  focusFaultyOnly: boolean;
  statsByService: Map<IncidentService, ServiceNodeStats>;
  onSelectService: (service: IncidentService) => void;
}

const TOWERS: Array<{ service: IncidentService; cx: number; cy: number; baseH: number; w: number }> = [
  { service: 'Keamanan', cx: 460, cy: 132, baseH: 72, w: 24 },
  { service: 'Autentikasi', cx: 195, cy: 178, baseH: 72, w: 24 },
  { service: 'Basis Data', cx: 725, cy: 178, baseH: 72, w: 24 },
  { service: 'Aplikasi Web', cx: 105, cy: 388, baseH: 72, w: 24 },
  { service: 'API Gateway', cx: 460, cy: 368, baseH: 96, w: 32 },
  { service: 'Jaringan', cx: 815, cy: 388, baseH: 72, w: 24 },
  { service: 'Pembayaran', cx: 275, cy: 525, baseH: 72, w: 24 },
  { service: 'Infrastruktur', cx: 645, cy: 525, baseH: 72, w: 24 },
];

const BG_BLOCKS = [
  { cx: 52, cy: 255, h: 34, w: 14 },
  { cx: 322, cy: 122, h: 32, w: 14 },
  { cx: 598, cy: 122, h: 32, w: 14 },
  { cx: 868, cy: 255, h: 34, w: 14 },
  { cx: 460, cy: 556, h: 28, w: 15 },
];

const ROUTES: Array<{ id: string; d: string; from: IncidentService; to: IncidentService; dur: string }> = [
  { id: 'r1', d: 'M 460 368 L 460 250 L 460 132', from: 'API Gateway', to: 'Keamanan', dur: '2.2s' },
  { id: 'r2', d: 'M 460 368 L 328 273 L 195 178', from: 'API Gateway', to: 'Autentikasi', dur: '2.5s' },
  { id: 'r3', d: 'M 460 368 L 592 273 L 725 178', from: 'API Gateway', to: 'Basis Data', dur: '2.4s' },
  { id: 'r4', d: 'M 460 368 L 282 378 L 105 388', from: 'API Gateway', to: 'Aplikasi Web', dur: '2.6s' },
  { id: 'r5', d: 'M 460 368 L 638 378 L 815 388', from: 'API Gateway', to: 'Jaringan', dur: '2.3s' },
  { id: 'r6', d: 'M 460 368 L 368 446 L 275 525', from: 'API Gateway', to: 'Pembayaran', dur: '2.1s' },
  { id: 'r7', d: 'M 460 368 L 552 446 L 645 525', from: 'API Gateway', to: 'Infrastruktur', dur: '2.4s' },
];

const getPalette = (open: number, hasCritical: boolean) => {
  if (hasCritical) return { main: '#ef4444', light: '#fca5a5', glow: 'rgba(239,68,68,0.55)', label: 'Firing Kritis' };
  if (open > 0) return { main: '#f59e0b', light: '#fcd34d', glow: 'rgba(245,158,11,0.45)', label: 'Firing Aktif' };
  return { main: '#3b82f6', light: '#93c5fd', glow: 'rgba(59,130,246,0.42)', label: 'Normal' };
};

export const TopologyCityCanvas = ({
  selectedService,
  isHighAlert,
  focusFaultyOnly,
  statsByService,
  onSelectService,
}: TopologyCityCanvasProps) => {
  const [hoveredService, setHoveredService] = useState<IncidentService | null>(null);
  const hoveredTower = TOWERS.find((item) => item.service === hoveredService) ?? null;
  const hoveredStat = hoveredService ? statsByService.get(hoveredService) : null;
  const firingServices = TOWERS.flatMap((tower) => {
    const stat = statsByService.get(tower.service);
    return stat && stat.open > 0
      ? [{ service: tower.service, open: stat.open, hasCritical: stat.hasCritical }]
      : [];
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[8px] border"
        style={{ backgroundColor: '#07080c', borderColor: 'var(--border-subtle)' }}
      >
        <TopologyAlertOverlay
          firingServices={firingServices}
          onFocusService={onSelectService}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isHighAlert
              ? 'radial-gradient(circle at 50% 48%, rgba(239,68,68,0.14) 0%, rgba(7,8,12,0) 68%)'
              : 'radial-gradient(circle at 50% 48%, rgba(29,78,216,0.16) 0%, rgba(7,8,12,0) 68%)',
          }}
        />

        {hoveredTower && hoveredStat && (
          <div
            className="pointer-events-none absolute right-3 top-3 z-20 w-52 rounded-[6px] border p-3 text-xs shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(18, 18, 21, 0.92)',
              borderColor: 'var(--border-hover)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#fafafa]">{hoveredTower.service}</span>
              <span
                className="font-mono-tabular text-[10px] font-medium"
                style={{ color: getPalette(hoveredStat.open, hoveredStat.hasCritical).light }}
              >
                {getPalette(hoveredStat.open, hoveredStat.hasCritical).label}
              </span>
            </div>
            <div className="mt-2 space-y-1 text-[11px] text-[#a1a1aa]">
              <div className="flex justify-between">
                <span>Firing / Total</span>
                <span className="font-mono-tabular text-[#fafafa]">
                  {hoveredStat.open} / {hoveredStat.total}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Rata-rata MTTR</span>
                <span className="font-mono-tabular text-[#fafafa]">
                  {formatDurationMinutes(hoveredStat.avgMttr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Kepatuhan SLA</span>
                <span className="font-mono-tabular text-[#fafafa]">
                  {hoveredStat.slaRate.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        )}

        <svg
          viewBox="0 -28 920 622"
          preserveAspectRatio="xMidYMid meet"
          className="relative z-10 h-[380px] w-full sm:h-[430px] lg:h-full lg:max-h-full"
          role="img"
          aria-label="Topologi 3D layanan OpsPulse dengan animasi aliran data"
        >
          <defs>
            <linearGradient id="leftWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e2230" />
              <stop offset="100%" stopColor="#0d0f16" />
            </linearGradient>
            <linearGradient id="rightWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#282d3f" />
              <stop offset="100%" stopColor="#12151f" />
            </linearGradient>
            <filter id="neonBlur" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g stroke="rgba(255,255,255,0.045)" strokeWidth="1">
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`g1-${i}`} x1={-80 + i * 74} y1={594} x2={260 + i * 74} y2={-28} />
            ))}
            {Array.from({ length: 16 }).map((_, i) => (
              <line key={`g2-${i}`} x1={-80 + i * 74} y1={-28} x2={260 + i * 74} y2={594} />
            ))}
          </g>

          {BG_BLOCKS.map((b, idx) => {
            const d = b.w * 0.52;
            const ty = b.cy - b.h;
            return (
              <g key={`bg-${idx}`} opacity={focusFaultyOnly ? 0.16 : 0.4}>
                <polygon points={`${b.cx - b.w},${ty} ${b.cx},${ty + d} ${b.cx},${b.cy + d} ${b.cx - b.w},${b.cy}`} fill="#11131a" stroke="rgba(255,255,255,0.05)" />
                <polygon points={`${b.cx},${ty + d} ${b.cx + b.w},${ty} ${b.cx + b.w},${b.cy} ${b.cx},${b.cy + d}`} fill="#171a24" stroke="rgba(255,255,255,0.05)" />
                <polygon points={`${b.cx},${ty - d} ${b.cx + b.w},${ty} ${b.cx},${ty + d} ${b.cx - b.w},${ty}`} fill="#1f2433" />
              </g>
            );
          })}

          {ROUTES.map((route) => {
            const hot =
              (statsByService.get(route.from)?.open ?? 0) > 0 ||
              (statsByService.get(route.to)?.open ?? 0) > 0;
            const strokeColor = hot ? '#ef4444' : '#3b82f6';
            const packetColor = hot ? '#fca5a5' : '#93c5fd';
            const dimmed = focusFaultyOnly && !hot;
            return (
              <g key={route.id} opacity={dimmed ? 0.18 : 1}>
                <path d={route.d} fill="none" stroke={strokeColor} strokeOpacity={0.22} strokeWidth={4} />
                <path d={route.d} fill="none" stroke={strokeColor} strokeOpacity={0.85} strokeWidth={1.6} strokeDasharray="7 7" className="topo-flow-line" />
                <circle r="3.2" fill={packetColor} filter="url(#neonBlur)">
                  <animateMotion dur={route.dur} repeatCount="indefinite" path={route.d} />
                </circle>
              </g>
            );
          })}

          {TOWERS.map((tower) => {
            const stat = statsByService.get(tower.service) ?? { total: 0, open: 0, hasCritical: false, avgMttr: 0, slaRate: 0, items: [] };
            const pal = getPalette(stat.open, stat.hasCritical);
            const h = Math.min(tower.baseH + 14, tower.baseH + Math.min(stat.open, 7) * 2);
            const w = tower.w;
            const d = Math.round(w * 0.52);
            const topY = tower.cy - h;
            const pillW = stat.open >= 100 ? 58 : 50;
            const isSelected = selectedService === tower.service;
            const dimmed = focusFaultyOnly && stat.open === 0;

            return (
              <g
                key={tower.service}
                opacity={dimmed ? 0.24 : 1}
                onClick={() => onSelectService(tower.service)}
                onMouseEnter={() => setHoveredService(tower.service)}
                onMouseLeave={() => setHoveredService(null)}
                className={`cursor-pointer ${isSelected ? 'topo-tower-active' : ''}`}
              >
                <ellipse cx={tower.cx} cy={tower.cy + d + 4} rx={w + 18} ry={d + 6} fill={pal.glow} className="topo-beacon" />
                <polygon points={`${tower.cx - w},${topY} ${tower.cx},${topY + d} ${tower.cx},${tower.cy + d} ${tower.cx - w},${tower.cy}`} fill="url(#leftWall)" stroke={isSelected ? pal.light : 'rgba(255,255,255,0.16)'} strokeWidth={isSelected ? 1.5 : 1} />
                <polygon points={`${tower.cx},${topY + d} ${tower.cx + w},${topY} ${tower.cx + w},${tower.cy} ${tower.cx},${tower.cy + d}`} fill="url(#rightWall)" stroke={isSelected ? pal.light : 'rgba(255,255,255,0.16)'} strokeWidth={isSelected ? 1.5 : 1} />
                {[0.22, 0.42, 0.62, 0.8].map((ratio) => {
                  const wy = topY + h * ratio;
                  return (
                    <g key={ratio} stroke={pal.light} strokeOpacity={0.38} strokeWidth="2">
                      <line x1={tower.cx - w + 7} y1={wy} x2={tower.cx - 7} y2={wy + d * 0.65} />
                      <line x1={tower.cx + 7} y1={wy + d * 0.65} x2={tower.cx + w - 7} y2={wy} />
                    </g>
                  );
                })}
                <polygon points={`${tower.cx},${topY - d} ${tower.cx + w},${topY} ${tower.cx},${topY + d} ${tower.cx - w},${topY}`} fill={pal.main} filter="url(#neonBlur)" />
                <polygon points={`${tower.cx},${topY - d + 5} ${tower.cx + w - 9},${topY} ${tower.cx},${topY + d - 5} ${tower.cx - w + 9},${topY}`} fill={pal.light} fillOpacity={0.9} />
                {stat.open > 0 && (
                  <g>
                    <ellipse
                      cx={tower.cx}
                      cy={topY}
                      rx={w + 10}
                      ry={d + 6}
                      fill="none"
                      stroke={pal.main}
                      strokeWidth="2"
                      className="topo-alert-ring"
                    />
                    <g className="topo-alert-pill">
                      <line
                        x1={tower.cx}
                        y1={topY - d}
                        x2={tower.cx}
                        y2={topY - d - 13}
                        stroke={pal.light}
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                      />
                      <rect
                        x={tower.cx - pillW / 2}
                        y={topY - d - 34}
                        width={pillW}
                        height={21}
                        rx={10.5}
                        fill={pal.main}
                        stroke={pal.light}
                        strokeWidth="1.2"
                        filter="url(#neonBlur)"
                      />
                      <g transform={`translate(${tower.cx - pillW / 2 + 7}, ${topY - d - 29.5})`}>
                        <path
                          d="M6 1.2a3.2 3.2 0 0 0-3.2 3.2v1.9L1.7 7.6c-.2.2-.05.6.25.6h8.1c.3 0 .45-.4.25-.6L9.2 6.3V4.4A3.2 3.2 0 0 0 6 1.2Z"
                          fill="#ffffff"
                        />
                        <path
                          d="M4.8 9.2a1.3 1.3 0 0 0 2.4 0"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.1"
                          strokeLinecap="round"
                        />
                      </g>
                      <text
                        x={tower.cx + 7}
                        y={topY - d - 20}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="JetBrains Mono"
                      >
                        {stat.open}
                      </text>
                    </g>
                  </g>
                )}
                <text x={tower.cx} y={tower.cy + d + 24} textAnchor="middle" fill="#f4f4f5" fontSize="11.5" fontWeight="600">
                  {tower.service}
                </text>
                <text x={tower.cx} y={tower.cy + d + 38} textAnchor="middle" fill={pal.light} fontSize="10" fontFamily="JetBrains Mono">
                  {stat.open} firing · {stat.total} total
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#3b82f6]" /> Normal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#f59e0b]" /> Firing aktif
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> Firing kritis
          </span>
        </div>
        <span className="font-mono-tabular text-[var(--text-muted)]">
          Arahkan kursor untuk metrik · Klik gedung untuk rincian
        </span>
      </div>
    </div>
  );
};
