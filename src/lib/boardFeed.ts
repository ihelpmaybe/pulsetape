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

async function loadBars(
  coin: TapeCoin,
  frame: FrameId,
): Promise<{ bars: Awaited<ReturnType<typeof loadGeckoBars>>; kind: SparkKind }> {
  if (coin.chart === "hexchart") {
    return { bars: await loadHexChartBars(frame), kind: "hexchart" };
  }
  if (coin.token) {
    try {
      return { bars: await loadPulsexDayBars(coin, frame), kind: "pulsex" };
    } catch {
      /* gecko fallback */
    }
  }
  return { bars: await loadGeckoBars(coin, frame), kind: "gecko" };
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
