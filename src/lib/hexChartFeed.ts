/**
 * eHEX history — same CoinTrader / CoinMarketCap UDF as hexchart.com
 */
import type { FrameId } from "../data/coins";
import { IS_PAGES, dataUrl } from "./runtime";
import type { Bar } from "./types";

const FROM_FLOOR = 1_575_158_400;
const cache = new Map<string, Bar[]>();

type Udf = {
  s?: string;
  t?: number[];
  o?: number[];
  h?: number[];
  l?: number[];
  c?: number[];
  errmsg?: string;
};

function parseUdf(body: Udf): Bar[] {
  if (body.s !== "ok" || !Array.isArray(body.t)) return [];
  const { t, o, h, l, c } = body;
  if (![o, h, l, c].every((a) => Array.isArray(a) && a!.length === t.length)) {
    return [];
  }
  const bars: Bar[] = [];
  for (let i = 0; i < t.length; i++) {
    const ti = t[i]!;
    const oi = o![i]!;
    const hi = h![i]!;
    const li = l![i]!;
    const ci = c![i]!;
    if (![ti, oi, hi, li, ci].every((n) => Number.isFinite(n))) continue;
    bars.push({ t: ti, o: oi, h: hi, l: li, c: ci });
  }
  return bars;
}

function sliceFrame(bars: Bar[], frame: FrameId): Bar[] {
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

export async function loadHexChartBars(frame: FrameId): Promise<Bar[]> {
  const key = `HEX:USD|1D|${frame}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const fullKey = "HEX:USD|1D|full";
  let full = cache.get(fullKey);
  if (!full) {
    if (IS_PAGES) {
      const res = await fetch(dataUrl("ehex-bars.json"), {
        headers: { accept: "application/json" },
      });
      if (!res.ok) throw new Error(`ehex static ${res.status}`);
      const body = (await res.json()) as { bars?: Bar[] };
      full = Array.isArray(body.bars) ? body.bars : [];
    } else {
      const to = Math.floor(Date.now() / 1000);
      const qs = new URLSearchParams({
        symbol: "HEX:USD",
        resolution: "1D",
        from: String(FROM_FLOOR),
        to: String(to),
      });
      const res = await fetch(`/hexchart-api/api/history?${qs}`, {
        headers: { accept: "application/json" },
      });
      if (!res.ok) throw new Error(`hexchart ${res.status}`);
      const body = (await res.json()) as Udf;
      if (body.s === "error") throw new Error(body.errmsg || "hexchart error");
      full = parseUdf(body);
    }
    if (full.length < 2) throw new Error("hexchart empty");
    cache.set(fullKey, full);
  }

  const sliced = sliceFrame(full, frame);
  // Fork-truncated static history has nothing in recent windows — don't cache empty.
  if (sliced.length >= 2) {
    cache.set(key, sliced);
    return sliced;
  }
  if (full.length >= 2 && (frame === "atl" || frame === "all")) {
    cache.set(key, full);
    return full;
  }
  throw new Error("hexchart empty in frame");
}

export function clearHexChartCache(): void {
  cache.clear();
}
