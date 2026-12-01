export type Bar = {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
};

export type SparkKind = "pulsex" | "hexchart" | "gecko" | "none";

export type CoinQuote = {
  priceUsd: number | null;
  change24: number | null;
  liquidityUsd: number | null;
  marketCap: number | null;
  volume24: number | null;
  bars: Bar[];
  source: "live" | "empty";
  sparkKind?: SparkKind;
  error?: string;
};
