/**
 * GeckoTerminal OHLCV — polite single-flight queue (avoids 429 storms).
 */
import type { FrameId, TapeCoin } from "../data/coins";
import { geckoApiUrl } from "./runtime";
import type { Bar } from "./types";

function chartSpec(frame: FrameId): { hourly: boolean; limit: number } {
  switch (frame) {
    case "24h":
      return { hourly: true, limit: 24 };
    case "7d":
      return { hourly: true, limit: 168 };
    case "30d":
      return { hourly: false, limit: 30 };
    case "3m":
      return { hourly: false, limit: 90 };
    case "6m":
      return { hourly: false, limit: 180 };
    case "1y":
      return { hourly: false, limit: 365 };
    case "atl":
    case "all":
      // Sparks don't need 1000 days — lighter + fewer 429s
      return { hourly: false, limit: 400 };
  }
}

function parseOhlcv(body: unknown): Bar[] {
  const list = (
    body as { data?: { attributes?: { ohlcv_list?: number[][] } } }
  ).data?.attributes?.ohlcv_list;
  if (!Array.isArray(list)) return [];
  const bars: Bar[] = [];
  for (const row of list) {
    if (!Array.isArray(row) || row.length < 5) continue;
    const [t, o, h, l, c] = row;
    if (
      ![t, o, h, l, c].every((n) => typeof n === "number" && Number.isFinite(n))
    ) {
      continue;
    }
    bars.push({ t, o, h, l, c });
  }
  bars.sort((a, b) => a.t - b.t);
  return bars;
}

const cache = new Map<string, Bar[]>();

let queue: Promise<unknown> = Promise.resolve();

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Serialize gecko hits so the board doesn't stampede into 429. */
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => sleep(450),
    () => sleep(450),
  );
  return run;
}

async function fetchOhlcv(url: string): Promise<Response> {
  let res = await fetch(url, { headers: { accept: "application/json" } });
  if (res.status === 429) {
    await sleep(2000);
    res = await fetch(url, { headers: { accept: "application/json" } });
  }
  if (res.status === 429) {
    await sleep(4500);
    res = await fetch(url, { headers: { accept: "application/json" } });
  }
  if (res.status === 429) {
    await sleep(8000);
    res = await fetch(url, { headers: { accept: "application/json" } });
  }
  return res;
}

export async function loadGeckoBars(
  coin: TapeCoin,
  frame: FrameId,
): Promise<Bar[]> {
  const pool = (coin.chartPair ?? coin.pair).toLowerCase();
  const key = `${coin.geckoNetwork}|${pool}|${frame}|${coin.side}`;
  const hit = cache.get(key);
  if (hit) return hit;

  return enqueue(async () => {
    const again = cache.get(key);
    if (again) return again;

    const spec = chartSpec(frame);
    const path = spec.hourly ? "hour" : "day";
    const url = geckoApiUrl(
      `/api/v2/networks/${coin.geckoNetwork}/pools/${pool}` +
        `/ohlcv/${path}?aggregate=1&limit=${spec.limit}&currency=usd&token=${coin.side}`,
    );

    const res = await fetchOhlcv(url);
    if (!res.ok) throw new Error(`gecko ${res.status}`);
    const bars = parseOhlcv(await res.json());
    cache.set(key, bars);
    return bars;
  });
}

export function clearGeckoCache(): void {
  cache.clear();
}
