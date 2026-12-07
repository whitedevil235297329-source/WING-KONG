import React from 'react';

export interface TrafficPoint {
  label: string;
  sessions: number;
  ordersPerMin: number;
}

export function TrafficChart({
  points,
  overloadThreshold,
}: {
  points: TrafficPoint[];
  overloadThreshold: number;
}) {
  const width = 640;
  const height = 140;
  const padX = 24;
  const padY = 18;

  const data = points.length > 0 ? points : [{ label: 'Now', sessions: 1, ordersPerMin: 0 }];
  const maxSessions = Math.max(
    overloadThreshold + 10,
    ...data.map((p) => p.sessions),
    10
  );

  const coords = data.map((pt, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const y =
      height - padY - (pt.sessions / maxSessions) * (height - padY * 2);
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} L ${coords[0].x.toFixed(1)} ${height - padY} Z`
      : '';

  const thresholdY =
    height - padY - (overloadThreshold / maxSessions) * (height - padY * 2);

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36"
        role="img"
        aria-label="Live traffic over the last 30 minutes"
      >
        <defs>
          <linearGradient id="wkTrafficFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EA580C" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#EA580C" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Baseline */}
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E5E5E5"
          strokeWidth="1"
        />

        {/* Overload threshold line */}
        <line
          x1={padX}
          y1={thresholdY}
          x2={width - padX}
          y2={thresholdY}
          stroke="#DC2626"
          strokeDasharray="4 4"
          strokeWidth="1"
          opacity="0.7"
        />
        <text
          x={width - padX}
          y={Math.max(12, thresholdY - 4)}
          textAnchor="end"
          fontSize="10"
          fill="#DC2626"
          fontFamily="JetBrains Mono, monospace"
        >
          Overload ({overloadThreshold})
        </text>

        {areaPath && <path d={areaPath} fill="url(#wkTrafficFill)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#EA580C"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map((c, idx) => (
          <g key={`${c.label}-${idx}`}>
            <circle cx={c.x} cy={c.y} r="3" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2" />
            <title>{`${c.label}: ${c.sessions} active, ${c.ordersPerMin} orders/min`}</title>
          </g>
        ))}
      </svg>
      <div className="flex items-center justify-between px-4 text-[11px] font-mono text-neutral-500">
        <span>{data[0]?.label}</span>
        <span>Last 30 minutes live traffic</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
}
