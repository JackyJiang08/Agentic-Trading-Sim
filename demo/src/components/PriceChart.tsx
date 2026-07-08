/* Minute-bar close line + session VWAP + opening-range band + trade markers.
   Same SVG conventions as the Quant-Interface charts: hairline grid,
   non-scaling 2px strokes, ink-token text. */

import { useMemo } from "react";
import type { Bar } from "../types";

const W = 900;
const H = 320;
const PAD = { l: 54, r: 14, t: 12, b: 26 };

export function PriceChart({
  bars,
  orHigh,
  orLow,
  markers,
}: {
  bars: Bar[];
  orHigh: number | null;
  orLow: number | null;
  markers: { time: string; kind: string }[];
}) {
  const { path, vwapPath, ticks, y, x, orY } = useMemo(() => {
    const values = bars.flatMap((b) => [b.c, b.vwap]);
    if (orHigh != null) values.push(orHigh);
    if (orLow != null) values.push(orLow);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const x = (i: number) =>
      PAD.l + (i / Math.max(bars.length - 1, 1)) * (W - PAD.l - PAD.r);
    const y = (v: number) =>
      PAD.t + (1 - (v - min) / span) * (H - PAD.t - PAD.b);
    const line = (pick: (b: Bar) => number) =>
      bars.map((b, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(pick(b)).toFixed(1)}`).join("");
    const step = span / 4;
    const ticks = [0, 1, 2, 3, 4].map((i) => min + i * step);
    return {
      path: line((b) => b.c),
      vwapPath: line((b) => b.vwap),
      ticks,
      y,
      x,
      orY: { high: orHigh != null ? y(orHigh) : null, low: orLow != null ? y(orLow) : null },
    };
  }, [bars, orHigh, orLow]);

  const markerPoints = useMemo(() => {
    return markers
      .map((m) => {
        const hhmm = m.time.slice(0, 5);
        const i = bars.findIndex((b) => b.t.slice(11, 16) >= hhmm);
        return i >= 0 ? { i, kind: m.kind } : null;
      })
      .filter((p): p is { i: number; kind: string } => p !== null);
  }, [markers, bars]);

  if (!bars.length) return <div className="empty">no bars for this session</div>;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img"
         aria-label="delayed minute bars with VWAP and opening range">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)}
                stroke="var(--grid)" strokeWidth={1} />
          <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11}
                fill="var(--ink-muted)">{t.toFixed(2)}</text>
        </g>
      ))}
      {orY.high != null && orY.low != null && (
        <rect x={PAD.l} width={W - PAD.l - PAD.r}
              y={Math.min(orY.high, orY.low)}
              height={Math.abs(orY.low - orY.high)}
              fill="rgba(57,135,229,0.07)" stroke="rgba(57,135,229,0.3)"
              strokeDasharray="4 4" strokeWidth={1} />
      )}
      <path d={vwapPath} fill="none" stroke="var(--series-3)" strokeWidth={1.6}
            strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
      <path d={path} fill="none" stroke="var(--series-1)" strokeWidth={2}
            vectorEffect="non-scaling-stroke" />
      {markerPoints.map((m, k) => (
        <g key={k} transform={`translate(${x(m.i)},${y(bars[m.i].c)})`}>
          <circle r={5}
                  fill={m.kind === "CLOSE" ? "var(--bad)" : "var(--good)"}
                  stroke="var(--page)" strokeWidth={1.5} />
          <text y={-9} textAnchor="middle" fontSize={10} fill="var(--ink-secondary)">
            {m.kind}
          </text>
        </g>
      ))}
      <g fontSize={11} fill="var(--ink-muted)">
        <text x={PAD.l} y={H - 8}>{bars[0].t.slice(11, 16)}</text>
        <text x={W - PAD.r} y={H - 8} textAnchor="end">
          {bars[bars.length - 1].t.slice(11, 16)}
        </text>
      </g>
      <g fontSize={11}>
        <text x={W - PAD.r} y={PAD.t + 10} textAnchor="end" fill="var(--series-3)">
          VWAP ┄
        </text>
        <text x={W - PAD.r} y={PAD.t + 26} textAnchor="end" fill="var(--series-1)">
          close —
        </text>
      </g>
    </svg>
  );
}
