/**
 * eHEX → pHEX splice — same series as /tv.html (via /splice-api/series).
 * Pre-fork: CoinTrader eHEX. Post-fork: PulseX subgraph pHEX (not truncated Gecko).
 */
import type { FrameId } from "../data/coins";
import { clearHexChartCache } from "./hexChartFeed";
import { IS_PAGES, dataUrl } from "./runtime";
import type { Bar } from "./types";

/** PulseChain mainnet — HEX state forked here. */
export const PULSE_FORK_TS = Math.floor(Date.UTC(2023, 4, 13) / 1000);

export type ForkBar = Bar & { era: "ehex" | "phex" };

export type HexForkSeries = {
  ehex: ForkBar[];
  phex: ForkBar[];
  forkTs: number;
  frame: FrameId;
};

const cache = new Map<string, HexForkSeries>();

function sliceFrame(bars: ForkBar[], frame: FrameId): ForkBar[] {
  if (frame === "atl" || frame === "all") return bars;
  const now = Math.floor(Date.now() / 1000);
  const days: Record<Exclude<FrameId, "atl" | "all">, number> = {
    "24h": 1,
    "7d": 7,
    "30d": 30,
    "3m": 90,
    "6m": 180,
    "1y": 365,
  };
  const cut = now - days[frame] * 86_400;
  return bars.filter((b) => b.t >= cut);
}

type WireBar = { t: number; o: number; h: number; l: number; c: number };

/** Full spliced series for the board frame — same feed as the TradingView desk. */
export async function loadHexForkSeries(frame: FrameId): Promise<HexForkSeries> {
  const key = `fork|${frame}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const res = await fetch(IS_PAGES ? dataUrl("series.json") : "/splice-api/series", {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`splice series ${res.status}`);
  const body = (await res.json()) as {
    forkTs?: number;
    ehex?: WireBar[];
    phex?: WireBar[];
    errmsg?: string;
  };
  if (!Array.isArray(body.ehex) && !Array.isArray(body.phex)) {
    throw new Error(body.errmsg || "splice series empty");
  }

  const forkTs = body.forkTs || PULSE_FORK_TS;
  // Keep fork-day CoinTrader bar on the left; Pulse days strictly after.
  const ehex: ForkBar[] = (body.ehex ?? [])
    .filter((b) => b.t <= forkTs)
    .map((b) => ({ ...b, era: "ehex" as const }));
  const phex: ForkBar[] = (body.phex ?? [])
    .filter((b) => b.t > forkTs)
    .map((b) => ({ ...b, era: "phex" as const }));

  const series: HexForkSeries = {
    ehex: sliceFrame(ehex, frame),
    phex: sliceFrame(phex, frame),
    forkTs,
    frame,
  };
  cache.set(key, series);
  return series;
}

export function flattenForkBars(series: HexForkSeries): Bar[] {
  return [...series.ehex, ...series.phex].sort((a, b) => a.t - b.t);
}

export function clearHexForkCache(): void {
  cache.clear();
  clearHexChartCache();
}
