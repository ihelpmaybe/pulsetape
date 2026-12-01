import type { TapeCoin, TapeSide } from "../data/coins";
import { dexApiUrl } from "./runtime";

type DexPair = {
  pairAddress?: string;
  chainId?: string;
  priceUsd?: string;
  priceNative?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
  fdv?: number;
  marketCap?: number;
};

export type DexSpot = {
  priceUsd: number | null;
  change24: number | null;
  liquidityUsd: number | null;
  marketCap: number | null;
  volume24: number | null;
};

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function priceForSide(pair: DexPair, side: TapeSide): number | null {
  const base = num(pair.priceUsd);
  if (base == null) return null;
  if (side === "base") return base;
  const native = num(pair.priceNative);
  if (native == null || native === 0) return null;
  return base / native;
}

function toSpot(pair: DexPair, side: TapeSide): DexSpot {
  return {
    priceUsd: priceForSide(pair, side),
    change24: num(pair.priceChange?.h24),
    liquidityUsd: num(pair.liquidity?.usd),
    marketCap: num(pair.marketCap) ?? num(pair.fdv),
    volume24: num(pair.volume?.h24),
  };
}

/** Batch DexScreener lookups for the board. */
export async function loadDexSpots(
  coins: readonly TapeCoin[],
): Promise<Record<string, DexSpot>> {
  const byChain = new Map<string, TapeCoin[]>();
  for (const c of coins) {
    const list = byChain.get(c.chain) ?? [];
    list.push(c);
    byChain.set(c.chain, list);
  }

  const out: Record<string, DexSpot> = {};
  await Promise.all(
    [...byChain.entries()].map(async ([chain, group]) => {
      const pairs = [...new Set(group.map((c) => c.pair))];
      const res = await fetch(
        dexApiUrl(`/latest/dex/pairs/${chain}/${pairs.join(",")}`),
        { headers: { accept: "application/json" } },
      );
      if (!res.ok) throw new Error(`dex ${chain} ${res.status}`);
      const body = (await res.json()) as { pair?: DexPair; pairs?: DexPair[] };
      const rows = body.pairs ?? (body.pair ? [body.pair] : []);
      const map = new Map<string, DexPair>();
      for (const row of rows) {
        const addr = row.pairAddress?.toLowerCase();
        if (addr) map.set(addr, row);
      }
      for (const coin of group) {
        const row = map.get(coin.pair.toLowerCase());
        out[coin.id] = row
          ? toSpot(row, coin.side)
          : {
              priceUsd: null,
              change24: null,
              liquidityUsd: null,
              marketCap: null,
              volume24: null,
            };
      }
    }),
  );
  return out;
}
