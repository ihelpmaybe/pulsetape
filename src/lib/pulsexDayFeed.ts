/**
 * Board sparks via PulseX subgraph tokenDayDatas (/splice-api/day).
 * Skips Gecko OHLCV — that path 429s and empties cards.
 */
import type { FrameId, TapeCoin } from "../data/coins";
import { IS_PAGES, dataUrl } from "./runtime";
import type { Bar } from "./types";

function dayLimit(frame: FrameId): number {
  switch (frame) {
    case "24h":
      return 2;
    case "7d":
      return 7;
    case "30d":
      return 30;
    case "3m":
      return 90;
    case "6m":
      return 180;
    case "1y":
      return 365;
    case "atl":
    case "all":
      return 1000;
  }
}

const cache = new Map<string, Bar[]>();

export async function loadPulsexDayBars(
  coin: TapeCoin,
  frame: FrameId,
): Promise<Bar[]> {
  const token = coin.token?.toLowerCase();
  if (!token) throw new Error("no token");

  const limit = dayLimit(frame);
  const key = `${token}|${limit}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const url = IS_PAGES
    ? dataUrl(`day/${token}.json`)
    : `/splice-api/day?token=${encodeURIComponent(token)}&limit=${limit}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`pulsex-day ${res.status}`);
  const body = (await res.json()) as { bars?: Bar[] };
  let bars = Array.isArray(body.bars) ? body.bars : [];
  if (IS_PAGES && limit > 0 && bars.length > limit) bars = bars.slice(-limit);
  if (bars.length < 2) throw new Error("pulsex-day empty");
  cache.set(key, bars);
  return bars;
}

export function clearPulsexDayCache(): void {
  cache.clear();
}
