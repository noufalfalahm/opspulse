import type { IncidentRecord, IncidentService } from '../../domain/incidentSchema';

export interface ServiceNodeStats {
  total: number;
  open: number;
  hasCritical: boolean;
  items: IncidentRecord[];
}

export type TopologyBackdropTheme = 'angel' | 'ghost';

interface TopologyCityCanvasProps {
  selectedService: IncidentService;
  backdropTheme: TopologyBackdropTheme;
  statsByService: Map<IncidentService, ServiceNodeStats>;
  onSelectService: (service: IncidentService) => void;
}

const TOWERS: Array<{ service: IncidentService; cx: number; cy: number; baseH: number; w: number }> = [
  { service: 'Keamanan', cx: 450, cy: 125, baseH: 78, w: 26 },
  { service: 'Autentikasi', cx: 175, cy: 165, baseH: 82, w: 26 },
  { service: 'Basis Data', cx: 725, cy: 165, baseH: 86, w: 26 },
  { service: 'Aplikasi Web', cx: 115, cy: 345, baseH: 82, w: 26 },
  { service: 'API Gateway', cx: 450, cy: 340, baseH: 112, w: 34 },
  { service: 'Jaringan', cx: 785, cy: 345, baseH: 82, w: 26 },
  { service: 'Pembayaran', cx: 265, cy: 490, baseH: 82, w: 26 },
  { service: 'Infrastruktur', cx: 635, cy: 490, baseH: 88, w: 28 },
];

const BG_BLOCKS = [
  { cx: 55, cy: 235, h: 38, w: 15 },
  { cx: 305, cy: 115, h: 36, w: 15 },
  { cx: 595, cy: 115, h: 36, w: 15 },
  { cx: 855, cy: 235, h: 38, w: 15 },
  { cx: 450, cy: 525, h: 32, w: 16 },
];

const ROUTES: Array<{ id: string; d: string; from: IncidentService; to: IncidentService; dur: string }> = [
  { id: 'r1', d: 'M 450 340 L 450 232 L 450 125', from: 'API Gateway', to: 'Keamanan', dur: '2.2s' },
  { id: 'r2', d: 'M 450 340 L 312 252 L 175 165', from: 'API Gateway', to: 'Autentikasi', dur: '2.5s' },
  { id: 'r3', d: 'M 450 340 L 588 252 L 725 165', from: 'API Gateway', to: 'Basis Data', dur: '2.4s' },
  { id: 'r4', d: 'M 450 340 L 282 342 L 115 345', from: 'API Gateway', to: 'Aplikasi Web', dur: '2.6s' },
  { id: 'r5', d: 'M 450 340 L 618 342 L 785 345', from: 'API Gateway', to: 'Jaringan', dur: '2.3s' },
  { id: 'r6', d: 'M 450 340 L 358 415 L 265 490', from: 'API Gateway', to: 'Pembayaran', dur: '2.1s' },
  { id: 'r7', d: 'M 450 340 L 542 415 L 635 490', from: 'API Gateway', to: 'Infrastruktur', dur: '2.4s' },
];

const getPalette = (open: number, hasCritical: boolean) => {
  if (hasCritical) return { main: '#ef4444', light: '#fca5a5', glow: 'rgba(239,68,68,0.55)' };
  if (open > 0) return { main: '#f59e0b', light: '#fcd34d', glow: 'rgba(245,158,11,0.45)' };
  return { main: '#3b82f6', light: '#93c5fd', glow: 'rgba(59,130,246,0.42)' };
};

export const TopologyCityCanvas = ({
  selectedService,
  backdropTheme,
  statsByService,
  onSelectService,
}: TopologyCityCanvasProps) => {
  const isGhost = backdropTheme === 'ghost';

  return (
    <div
      className="relative overflow-hidden rounded-[8px] border"
      style={{ backgroundColor: '#07080c', borderColor: 'var(--border-subtle)' }}
    >
      <img
        src={isGhost ? '/assets/topology-ghost.jpg' : '/assets/topology-angel.jpg'}
        alt=""
        aria-hidden="true"
        className="topo-backdrop-breathe pointer-events-none absolute inset-0 h-full w-full object-cover object-center mix-blend-screen select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isGhost
            ? 'radial-gradient(circle at 50% 45%, rgba(239,68,68,0.14) 0%, rgba(7,8,12,0.55) 72%)'
            : 'radial-gradient(circle at 50% 45%, rgba(59,130,246,0.14) 0%, rgba(7,8,12,0.52) 72%)',
        }}
      />

      <svg
        viewBox="0 0 900 565"
        className="relative z-10 h-[430px] w-full sm:h-[490px]"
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
          {Array.from({ length: 15 }).map((_, i) => (
            <line key={`g1-${i}`} x1={-80 + i * 74} y1={565} x2={260 + i * 74} y2={0} />
          ))}
          {Array.from({ length: 15 }).map((_, i) => (
            <line key={`g2-${i}`} x1={-80 + i * 74} y1={0} x2={260 + i * 74} y2={565} />
          ))}
        </g>

        {BG_BLOCKS.map((b, idx) => {
          const d = b.w * 0.52;
          const ty = b.cy - b.h;
          return (
            <g key={`bg-${idx}`} opacity={0.4}>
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
          return (
            <g key={route.id}>
              <path d={route.d} fill="none" stroke={strokeColor} strokeOpacity={0.22} strokeWidth={4} />
              <path
                d={route.d}
                fill="none"
                stroke={strokeColor}
                strokeOpacity={0.85}
                strokeWidth={1.6}
                strokeDasharray="7 7"
                className="topo-flow-line"
              />
              <circle r="3.2" fill={packetColor} filter="url(#neonBlur)">
                <animateMotion dur={route.dur} repeatCount="indefinite" path={route.d} />
              </circle>
            </g>
          );
        })}

        {TOWERS.map((tower) => {
          const stat = statsByService.get(tower.service) ?? { total: 0, open: 0, hasCritical: false, items: [] };
          const pal = getPalette(stat.open, stat.hasCritical);
          const h = Math.min(130, tower.baseH + stat.open * 3);
          const w = tower.w;
          const d = Math.round(w * 0.52);
          const topY = tower.cy - h;
          const isSelected = selectedService === tower.service;

          return (
            <g
              key={tower.service}
              onClick={() => onSelectService(tower.service)}
              className={`cursor-pointer ${isSelected ? 'topo-tower-active' : ''}`}
            >
              <ellipse cx={tower.cx} cy={tower.cy + d + 4} rx={w + 18} ry={d + 6} fill={pal.glow} className="topo-beacon" />
              <polygon
                points={`${tower.cx - w},${topY} ${tower.cx},${topY + d} ${tower.cx},${tower.cy + d} ${tower.cx - w},${tower.cy}`}
                fill="url(#leftWall)"
                stroke={isSelected ? pal.light : 'rgba(255,255,255,0.16)'}
                strokeWidth={isSelected ? 1.5 : 1}
              />
              <polygon
                points={`${tower.cx},${topY + d} ${tower.cx + w},${topY} ${tower.cx + w},${tower.cy} ${tower.cx},${tower.cy + d}`}
                fill="url(#rightWall)"
                stroke={isSelected ? pal.light : 'rgba(255,255,255,0.16)'}
                strokeWidth={isSelected ? 1.5 : 1}
              />
              {[0.22, 0.42, 0.62, 0.8].map((ratio) => {
                const wy = topY + h * ratio;
                return (
                  <g key={ratio} stroke={pal.light} strokeOpacity={0.38} strokeWidth="2">
                    <line x1={tower.cx - w + 7} y1={wy} x2={tower.cx - 7} y2={wy + d * 0.65} />
                    <line x1={tower.cx + 7} y1={wy + d * 0.65} x2={tower.cx + w - 7} y2={wy} />
                  </g>
                );
              })}
              <polygon
                points={`${tower.cx},${topY - d} ${tower.cx + w},${topY} ${tower.cx},${topY + d} ${tower.cx - w},${topY}`}
                fill={pal.main}
                filter="url(#neonBlur)"
              />
              <polygon
                points={`${tower.cx},${topY - d + 5} ${tower.cx + w - 9},${topY} ${tower.cx},${topY + d - 5} ${tower.cx - w + 9},${topY}`}
                fill={pal.light}
                fillOpacity={0.9}
              />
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
  );
};
