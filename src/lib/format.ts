export function formatPrice(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1) return `$${n.toFixed(4)}`;
  if (n >= 0.01) return `$${n.toFixed(6)}`;
  if (n >= 0.0001) return `$${n.toFixed(7)}`;
  return `$${n.toPrecision(4)}`;
}

export function formatMoney(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n >= 1e12) return `$${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function formatPct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(2)}%`;
}

export function rangeChangePct(
  bars: { o: number; h?: number; l?: number; c: number }[],
): number | null {
  if (bars.length < 2) return null;
  const open = bars[0]!.o || bars[0]!.c;
  const close = bars[bars.length - 1]!.c;
  if (!(open > 0) || !Number.isFinite(close)) return null;
  const hi = Math.max(...bars.map((b) => b.h ?? Math.max(b.o, b.c)));
  const lo = Math.min(...bars.map((b) => b.l ?? Math.min(b.o, b.c)));
  const span = hi - lo;
  /* Flat / stub OHLC — hide until a real range exists */
  if (!Number.isFinite(span) || span / open < 0.0005) return null;
  return ((close - open) / open) * 100;
}
