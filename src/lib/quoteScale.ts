import type { Bar } from "./types";

export type QuoteUnit = "usd" | "pls";
export type DrawStyle = "line" | "candle";
export type BoardSort = "board" | "gainers" | "losers" | "volume";

/** Reprice OHLC into PLS using the PLS/USD series (aligned by timestamp). */
export function scaleBarsToPls(
  bars: Bar[],
  pls: Bar[],
  isPls: boolean,
): Bar[] {
  if (isPls) return bars.map(({ t }) => ({ t, o: 1, h: 1, l: 1, c: 1 }));
  const reference = new Map(pls.map((bar) => [bar.t, bar]));
  return bars.flatMap((bar) => {
    const px = reference.get(bar.t);
    if (!px || !(px.o > 0 && px.c > 0)) return [];
    const o = bar.o / px.o;
    const c = bar.c / px.c;
    return [{ t: bar.t, o, h: Math.max(o, c), l: Math.min(o, c), c }];
  });
}

export function formatQuote(n: number, unit: QuoteUnit): string {
  if (!(n > 0) || !Number.isFinite(n)) return "—";
  if (unit === "pls") {
    if (n >= 1000) return `${n.toLocaleString(undefined, { maximumFractionDigits: 0 })} PLS`;
    if (n >= 1) return `${n.toFixed(2)} PLS`;
    if (n >= 0.01) return `${n.toFixed(4)} PLS`;
    return `${n.toPrecision(4)} PLS`;
  }
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  if (n >= 0.01) return `$${n.toFixed(6)}`;
  if (n >= 0.0001) return `$${n.toFixed(7)}`;
  return `$${n.toPrecision(4)}`;
}
