import { useId } from "react";
import type { Bar } from "../lib/types";

export function SparkLine({
  bars,
  color,
  height = 140,
}: {
  bars: Bar[];
  color: string;
  height?: number;
}) {
  const gid = useId().replace(/:/g, "");

  if (bars.length < 2) {
    return <div className="spark empty" style={{ height }} />;
  }

  const w = 640;
  const padY = 14;
  const padX = 52;
  const hi = Math.max(...bars.map((b) => b.h));
  const lo = Math.min(...bars.map((b) => b.l));
  const span = hi - lo || Math.abs(hi) * 0.02 || 1;
  const y = (v: number) => padY + (1 - (v - lo) / span) * (height - padY * 2 - 12);
  const x = (i: number) => padX + (i / (bars.length - 1)) * (w - padX - 8);

  let d = `M ${x(0).toFixed(1)} ${y(bars[0]!.c).toFixed(1)}`;
  for (let i = 1; i < bars.length; i++) {
    d += ` L ${x(i).toFixed(1)} ${y(bars[i]!.c).toFixed(1)}`;
  }
  const area =
    `${d} L ${x(bars.length - 1).toFixed(1)} ${(height - 12).toFixed(1)}` +
    ` L ${x(0).toFixed(1)} ${(height - 12).toFixed(1)} Z`;

  const ticks = [hi, (hi + lo) / 2, lo];
  const fmt = (n: number) => {
    if (n >= 1) return n.toFixed(2);
    if (n >= 0.01) return n.toFixed(4);
    return n.toPrecision(3);
  };

  const t0 = bars[0]!.t;
  const t1 = bars[bars.length - 1]!.t;
  const mid = Math.floor((t0 + t1) / 2);
  const timeLabel = (t: number) => {
    const dte = new Date(t * 1000);
    if (t1 - t0 < 86_400 * 3) {
      return dte.toLocaleTimeString(undefined, { hour: "numeric" });
    }
    return dte.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  return (
    <svg
      className="spark"
      viewBox={`0 0 ${w} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`stroke-${gid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </linearGradient>
        <linearGradient id={`fill-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((v, i) => (
        <text key={i} x={4} y={y(v) + 3} className="spark-y">
          {fmt(v)}
        </text>
      ))}
      <path d={area} fill={`url(#fill-${gid})`} stroke="none" />
      <path
        d={d}
        fill="none"
        stroke={`url(#stroke-${gid})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <text x={padX} y={height - 2} className="spark-x">
        {timeLabel(t0)}
      </text>
      <text x={w / 2} y={height - 2} textAnchor="middle" className="spark-x">
        {timeLabel(mid)}
      </text>
      <text x={w - 4} y={height - 2} textAnchor="end" className="spark-x">
        {timeLabel(t1)}
      </text>
    </svg>
  );
}
