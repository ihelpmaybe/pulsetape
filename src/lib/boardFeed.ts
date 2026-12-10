import { BOARD_COINS, type FrameId, type TapeCoin } from "../data/coins";
import { loadDexSpots } from "./dexFeed";
import { clearGeckoCache, loadGeckoBars } from "./geckoFeed";
import { clearHexChartCache, loadHexChartBars } from "./hexChartFeed";
import { clearHexForkCache, loadHexForkSeries } from "./hexForkFeed";
import type { HexForkSeries } from "./hexForkFeed";
import {
  clearPulsexDayCache,
  loadPulsexDayBars,
} from "./pulsexDayFeed";
import type { CoinQuote, SparkKind } from "./types";

function spotQuote(
  spot:
    | {
        priceUsd: number | null;
        change24: number | null;
        liquidityUsd: number | null;
        marketCap: number | null;
        volume24: number | null;
      }
    | undefined,
): CoinQuote {
  return {
    priceUsd: spot?.priceUsd ?? null,
    change24: spot?.change24 ?? null,
    liquidityUsd: spot?.liquidityUsd ?? null,
    marketCap: spot?.marketCap ?? null,
    volume24: spot?.volume24 ?? null,
    bars: [],
    source: spot ? "live" : "empty",
    sparkKind: "none",
  };
}

/**
 * Prefer Gecko OHLCV when we need density or real candle wicks.
 * PulseX day is 1 close/day with synthetic OHLC — fine for long lines, weak for
 * 24h/7d/30d and candle mode.
 */
function preferGecko(frame: FrameId): boolean {
  return frame === "24h" || frame === "7d" || frame === "30d";
}

function minBarsForFrame(frame: FrameId): number {
  switch (frame) {
    case "24h":
      return 12;
    case "7d":
      return 24;
    default:
      return 2;
  }
}

async function loadBars(
  coin: TapeCoin,
  frame: FrameId,
): Promise<{ bars: Awaited<ReturnType<typeof loadGeckoBars>>; kind: SparkKind }> {
  /**
   * eHEX board card: prefer Gecko; Pages static `ehex-bars.json` is full
   * Ethereum HEX (CoinTrader) for offline / 429 fallback. Lineage still uses
   * fork-split `series.json`.
   */
  if (coin.chart === "hexchart") {
    try {
      const gecko = await loadGeckoBars(coin, frame);
      if (gecko.length >= minBarsForFrame(frame)) {
        return { bars: gecko, kind: "gecko" };
      }
    } catch {
      /* CoinTrader / static fallback */
    }
    const legacy = await loadHexChartBars(frame);
    if (legacy.length >= 2) return { bars: legacy, kind: "hexchart" };
    throw new Error("ehex spark empty");
  }

  if (preferGecko(frame)) {
    try {
      const gecko = await loadGeckoBars(coin, frame);
      if (gecko.length >= minBarsForFrame(frame)) {
        return { bars: gecko, kind: "gecko" };
      }
    } catch {
      /* fall through to PulseX day */
    }
  }

  let dayBars: Awaited<ReturnType<typeof loadPulsexDayBars>> | null = null;
  if (coin.token) {
    try {
      dayBars = await loadPulsexDayBars(coin, frame);
      if (dayBars.length >= minBarsForFrame(frame)) {
        return { bars: dayBars, kind: "pulsex" };
      }
    } catch {
      /* gecko fallback */
    }
  }

  try {
    const gecko = await loadGeckoBars(coin, frame);
    if (gecko.length >= 2) return { bars: gecko, kind: "gecko" };
  } catch {
    /* last resort: thin PulseX day */
  }

  if (dayBars && dayBars.length >= 2) {
    return { bars: dayBars, kind: "pulsex" };
  }

  throw new Error("spark empty");
}

async function withBars(
  coin: TapeCoin,
  frame: FrameId,
  base: CoinQuote,
): Promise<CoinQuote> {
  try {
    const { bars, kind } = await loadBars(coin, frame);
    return {
      ...base,
      priceUsd: base.priceUsd ?? bars.at(-1)?.c ?? null,
      bars,
      source: "live",
      sparkKind: kind,
      error: undefined,
    };
  } catch (e) {
    return {
      ...base,
      bars: [],
      source: base.priceUsd != null ? "live" : "empty",
      sparkKind: "none",
      error: e instanceof Error ? e.message : "spark failed",
    };
  }
}

/** One coin’s spot + spark — used by board load and quiet retries. */
export async function loadCoinQuote(
  coin: TapeCoin,
  frame: FrameId,
  spotBase?: CoinQuote,
): Promise<CoinQuote> {
  const base = spotBase ?? spotQuote(undefined);
  return withBars(coin, frame, base);
}

export async function loadBoard(
  frame: FrameId,
  onCoin?: (id: string, quote: CoinQuote) => void,
): Promise<Record<string, CoinQuote>> {
  const spots = await loadDexSpots(BOARD_COINS);
  const out: Record<string, CoinQuote> = {};

  for (const coin of BOARD_COINS) {
    const q = spotQuote(spots[coin.id]);
    out[coin.id] = q;
    onCoin?.(coin.id, q);
  }

  await Promise.all(
    BOARD_COINS.map(async (coin) => {
      const q = await loadCoinQuote(coin, frame, out[coin.id]!);
      out[coin.id] = q;
      onCoin?.(coin.id, q);
    }),
  );
  return out;
}

export async function loadForkPanel(frame: FrameId): Promise<HexForkSeries> {
  return loadHexForkSeries(frame);
}

export function clearBoardCache(): void {
  clearGeckoCache();
  clearHexChartCache();
  clearHexForkCache();
  clearPulsexDayCache();
}
