/** Six-coin PulseTape board — 3×2 home. */

export type TapeSide = "base" | "quote";
export type ChartSource = "gecko" | "hexchart";

function pulseXSwap(token?: string): string {
  if (!token) return "https://app.pulsex.com/swap";
  return `https://app.pulsex.com/swap?outputCurrency=${token}`;
}

function dexPair(chain: "pulsechain" | "ethereum", pair: string): string {
  return `https://dexscreener.com/${chain}/${pair}`;
}

function geckoPool(network: "pulsechain" | "eth", pair: string): string {
  return `https://www.geckoterminal.com/${network}/pools/${pair.toLowerCase()}`;
}

export type TapeCoin = {
  id: string;
  symbol: string;
  role: string;
  /** DexScreener pair address */
  pair: string;
  chain: "pulsechain" | "ethereum";
  /** Network slug for GeckoTerminal */
  geckoNetwork: "pulsechain" | "eth";
  side: TapeSide;
  /** Prefer this pool for OHLC when set */
  chartPair?: string;
  /** ERC-20 for PulseX tokenDayDatas sparks (WPLS for PLS) */
  token?: string;
  chart: ChartSource;
  logo: string;
  accent: string;
  /** Trade → PulseX (eHEX → Uniswap) */
  tradeUrl: string;
  /** Chart / pair page on DexScreener */
  dexUrl: string;
  /** Full chart desk or pool chart */
  chartUrl: string;
};

/** Classic 3×2: Pulse majors + eHEX. Fork candles are a separate panel. */
export const BOARD_COINS: readonly TapeCoin[] = [
  {
    id: "pls",
    symbol: "PLS",
    role: "Gas Token",
    pair: "0x6753560538ECa67617A9Ce605178F788bE7E524E",
    chain: "pulsechain",
    geckoNetwork: "pulsechain",
    side: "base",
    token: "0xA1077a294dDE1B09bB078844df40758a5D0f9a27",
    chart: "gecko",
    logo: "/tokens/pls.png",
    accent: "#7c6cff",
    tradeUrl: pulseXSwap(),
    dexUrl: dexPair(
      "pulsechain",
      "0x6753560538ECa67617A9Ce605178F788bE7E524E",
    ),
    chartUrl: geckoPool(
      "pulsechain",
      "0x6753560538ECa67617A9Ce605178F788bE7E524E",
    ),
  },
  {
    id: "plsx",
    symbol: "PLSX",
    role: "Buy & Burn",
    pair: "0x1b45b9148791d3a104184Cd5DFE5CE57193a3ee9",
    chain: "pulsechain",
    geckoNetwork: "pulsechain",
    side: "base",
    token: "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab",
    chart: "gecko",
    logo: "/tokens/plsx.png",
    accent: "#34d399",
    tradeUrl: pulseXSwap("0x95B303987A60C71504D99Aa1b13B4DA07b0790ab"),
    dexUrl: dexPair(
      "pulsechain",
      "0x1b45b9148791d3a104184Cd5DFE5CE57193a3ee9",
    ),
    chartUrl: geckoPool(
      "pulsechain",
      "0x1b45b9148791d3a104184Cd5DFE5CE57193a3ee9",
    ),
  },
  {
    id: "hex",
    symbol: "HEX",
    role: "Mining Protocol",
    pair: "0x19BB45a7270177e303DEe6eAA6F5Ad700812bA98",
    chartPair: "0xf1f4ee610b2babb05c635f726ef8b0c568c8dc65",
    chain: "pulsechain",
    geckoNetwork: "pulsechain",
    side: "base",
    token: "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    chart: "gecko",
    logo: "/tokens/hex.png",
    accent: "#e879f9",
    tradeUrl: pulseXSwap("0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39"),
    dexUrl: dexPair(
      "pulsechain",
      "0x19BB45a7270177e303DEe6eAA6F5Ad700812bA98",
    ),
    chartUrl: "./tv.html",
  },
  {
    id: "prvx",
    symbol: "PRVX",
    role: "Bank to Crypto",
    pair: "0x7f681a5aD615238357bA148C281E2EAEfd2DE55A",
    chain: "pulsechain",
    geckoNetwork: "pulsechain",
    side: "base",
    token: "0xF6f8Db0aBa00007681F8fAF16A0FDa1c9B030b11",
    chart: "gecko",
    logo: "/tokens/prvx.png",
    accent: "#f5c16c",
    tradeUrl: pulseXSwap("0xF6f8Db0aBa00007681F8fAF16A0FDa1c9B030b11"),
    dexUrl: dexPair(
      "pulsechain",
      "0x7f681a5aD615238357bA148C281E2EAEfd2DE55A",
    ),
    chartUrl: geckoPool(
      "pulsechain",
      "0x7f681a5aD615238357bA148C281E2EAEfd2DE55A",
    ),
  },
  {
    id: "inc",
    symbol: "INC",
    role: "Incentive",
    pair: "0xf808Bb6265e9Ca27002c0A04562Bf50d4FE37EAA",
    chain: "pulsechain",
    geckoNetwork: "pulsechain",
    side: "base",
    token: "0x2fa878Ab3F87CC1C9737Fc071108F904c0B0C95d",
    chart: "gecko",
    logo: "/tokens/inc.png",
    accent: "#4ade80",
    tradeUrl: pulseXSwap("0x2fa878Ab3F87CC1C9737Fc071108F904c0B0C95d"),
    dexUrl: dexPair(
      "pulsechain",
      "0xf808Bb6265e9Ca27002c0A04562Bf50d4FE37EAA",
    ),
    chartUrl: geckoPool(
      "pulsechain",
      "0xf808Bb6265e9Ca27002c0A04562Bf50d4FE37EAA",
    ),
  },
  {
    id: "ehex",
    symbol: "eHEX",
    role: "Ethereum HEX",
    pair: "0x55D5c232D921B9eAA6b37b5845E439aCD04b4DBa",
    chain: "ethereum",
    geckoNetwork: "eth",
    side: "base",
    chart: "hexchart",
    logo: "/tokens/ehex.png",
    accent: "#ff6b9d",
    tradeUrl:
      "https://app.uniswap.org/swap?chain=mainnet&outputCurrency=0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    dexUrl: dexPair(
      "ethereum",
      "0x55D5c232D921B9eAA6b37b5845E439aCD04b4DBa",
    ),
    chartUrl: "./tv.html?mode=ehex",
  },
];

export type FrameId =
  | "24h"
  | "7d"
  | "30d"
  | "3m"
  | "6m"
  | "1y"
  | "atl"
  | "all";

export const FRAMES: readonly { id: FrameId; label: string }[] = [
  { id: "24h", label: "24H" },
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "3m", label: "3M" },
  { id: "6m", label: "6M" },
  { id: "1y", label: "1Y" },
  { id: "atl", label: "ATL" },
  { id: "all", label: "All" },
];
