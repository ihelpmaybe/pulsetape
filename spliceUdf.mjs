/**
 * UDF shim: real eHEX (CoinTrader) until Pulse fork, then real pHEX (PulseX subgraph).
 * Gecko OHLCV only keeps ~months — that left a fake-looking hole after May 2023.
 */
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FORK_TS = Math.floor(Date.UTC(2023, 4, 13) / 1000);
const FROM_FLOOR = 1_575_158_400;
const HEX = "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39";
const GRAPH =
  "https://graph.pulsechain.com/subgraphs/name/pulsechain/pulsex";

let cache = null;
let cacheAt = 0;

function utcDay(ts) {
  return Math.floor(Number(ts) / 86_400) * 86_400;
}

function aggregateBars(bars, bucketSec) {
  if (bars.length === 0) return [];
  const out = [];
  let bucket = null;
  for (const b of bars) {
    const key = Math.floor(b.t / bucketSec) * bucketSec;
    if (!bucket || bucket.t !== key) {
      if (bucket) out.push(bucket);
      bucket = { t: key, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 };
    } else {
      bucket.h = Math.max(bucket.h, b.h);
      bucket.l = Math.min(bucket.l, b.l);
      bucket.c = b.c;
      bucket.v += b.v || 0;
    }
  }
  if (bucket) out.push(bucket);
  return out;
}

function parseUdf(body) {
  if (body?.s !== "ok" || !Array.isArray(body.t)) return [];
  const { t, o, h, l, c, v } = body;
  const bars = [];
  for (let i = 0; i < t.length; i++) {
    const ti = t[i];
    const oi = o?.[i];
    const hi = h?.[i];
    const li = l?.[i];
    const ci = c?.[i];
    const vi = Array.isArray(v) && Number.isFinite(v[i]) ? v[i] : 0;
    if (![ti, oi, hi, li, ci].every((n) => Number.isFinite(n) && n > 0)) continue;
    bars.push({ t: utcDay(ti), o: oi, h: hi, l: li, c: ci, v: vi });
  }
  return bars;
}

/** graph.pulsechain.com currently serves an expired cert — pin bypass to that host only. */
function graphPost(query) {
  const payload = JSON.stringify({ query });
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: "graph.pulsechain.com",
        path: "/subgraphs/name/pulsechain/pulsex",
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": Buffer.byteLength(payload),
        },
        rejectUnauthorized: false,
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

/**
 * PulseX v1 tokenDayDatas — daily closes.
 * Synthetic OHLC from close-to-close (subgraph has no OHLC).
 * @param {string} token lowercase address
 * @param {{ sinceTs?: number, maxPages?: number }} [opts]
 */
async function loadTokenDayBars(token, opts = {}) {
  const sinceTs = opts.sinceTs ?? 0;
  const maxPages = opts.maxPages ?? 5;
  const out = new Map();
  for (let skip = 0; skip < maxPages * 1000; skip += 1000) {
    const query = `{ tokenDayDatas(first: 1000, skip: ${skip}, orderBy: date, orderDirection: asc, where: { token: "${token}" }) { date priceUSD dailyVolumeUSD } }`;
    const body = await graphPost(query);
    if (body.errors?.length) {
      throw new Error(body.errors[0]?.message || "subgraph error");
    }
    const rows = body.data?.tokenDayDatas || [];
    if (rows.length === 0) break;
    for (const row of rows) {
      const t = utcDay(row.date);
      const c = Number(row.priceUSD);
      const v = Number(row.dailyVolumeUSD) || 0;
      if (!Number.isFinite(t) || t < sinceTs) continue;
      if (!Number.isFinite(c) || c <= 0) continue;
      out.set(t, { t, c, v });
    }
    if (rows.length < 1000) break;
  }

  const days = [...out.values()].sort((a, b) => a.t - b.t);
  const bars = [];
  let prev = null;
  for (const d of days) {
    const open = prev && prev > 0 ? prev : d.c;
    bars.push({
      t: d.t,
      o: open,
      h: Math.max(open, d.c),
      l: Math.min(open, d.c),
      c: d.c,
      v: d.v,
    });
    prev = d.c;
  }
  return bars;
}

async function loadPhexFromSubgraph() {
  // Strictly after fork day — fork-day print stays CoinTrader (Ethereum HEX).
  return loadTokenDayBars(HEX, {
    sinceTs: FORK_TS + 86_400,
    maxPages: 5,
  });
}

const dayCache = new Map();

async function loadDayCached(token, limit) {
  const key = `${token}|${limit}`;
  const hit = dayCache.get(key);
  const now = Date.now();
  if (hit && now - hit.at < 60_000) return hit.bars;

  const bars = await loadTokenDayBars(token, { maxPages: 5 });
  const sliced = limit > 0 && bars.length > limit ? bars.slice(-limit) : bars;
  dayCache.set(key, { at: now, bars: sliced });
  return sliced;
}

/** Full Ethereum HEX history (CoinTrader) — board sparks need post-fork days too. */
async function loadEhexCoinTrader() {
  const to = Math.floor(Date.now() / 1000);
  const res = await fetch(
    `https://charts.cointrader.pro/api/history?symbol=HEX%3AUSD&resolution=1D&from=${FROM_FLOOR}&to=${to}`,
    { headers: { accept: "application/json" } },
  );
  if (!res.ok) throw new Error(`ehex ${res.status}`);
  return parseUdf(await res.json());
}

async function loadSplice() {
  const now = Date.now();
  if (cache && now - cacheAt < 60_000) return cache;

  const [ehexFull, phex] = await Promise.all([
    loadEhexCoinTrader(),
    loadPhexFromSubgraph(),
  ]);

  // Include fork day (May 13) from CoinTrader — cutting at < fork dropped that bar
  // and created a fake cliff into the first PulseX day.
  const ehex = ehexFull.filter((b) => b.t <= FORK_TS);
  const phexOnly = phex.filter((b) => b.t > FORK_TS);

  const byT = new Map();
  for (const b of ehex) byT.set(b.t, { ...b, era: "ehex" });
  for (const b of phexOnly) byT.set(b.t, { ...b, era: "phex" });
  const bars = [...byT.values()].sort((a, b) => a.t - b.t);

  cache = bars;
  cacheAt = now;
  // Stash full eHEX for static board export (recent frames).
  cache._ehexFull = ehexFull;
  return bars;
}

function sendJson(res, code, body) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

/** Normalize UDF symbol → ehex | phex (never a glued fake market). */
function eraOfSymbol(raw) {
  const s = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/^PULSETAPE[:/]/, "");
  if (s.includes("PHEX") || s === "HEX-PULSE" || s === "PULSEHEX") return "phex";
  if (s.includes("EHEX") || s === "HEX:USD" || s === "HEX-ETH") return "ehex";
  // Legacy HEX-SPLICE → eHEX only (overlay loads pHEX separately)
  if (s.includes("SPLICE") || s === "HEX") return "ehex";
  return "ehex";
}

function symbolMeta(era) {
  if (era === "phex") {
    return {
      currency_code: "crypto",
      description: "PulseChain HEX · PulseX after May 13 2023 fork",
      exchange: "PulseTape",
      has_intraday: false,
      listed_exchange: "PulseTape",
      minmov: 100,
      name: "PHEX",
      pricescale: 10_000_000_000,
      session: "24x7",
      ticker: "PHEX",
      timezone: "UTC",
      type: "crypto",
      has_no_volume: false,
      supported_resolutions: ["1D", "1W", "1M"],
    };
  }
  return {
    currency_code: "crypto",
    description: "Ethereum HEX · CoinTrader through May 13 2023 fork day",
    exchange: "PulseTape",
    has_intraday: false,
    listed_exchange: "PulseTape",
    minmov: 100,
    name: "EHEX",
    pricescale: 10_000_000_000,
    session: "24x7",
    ticker: "EHEX",
    timezone: "UTC",
    type: "crypto",
    has_no_volume: false,
    supported_resolutions: ["1D", "1W", "1M"],
  };
}

function eraBars(all, era) {
  return all.filter((b) => (era === "phex" ? b.t > FORK_TS : b.t <= FORK_TS));
}

async function barsForEra(era, from, to, resolution) {
  const all = eraBars(await loadSplice(), era);
  let bars = all.filter((b) => b.t >= from && b.t <= to);
  if (resolution === "1W" || resolution === "W") {
    bars = aggregateBars(bars, 7 * 86_400);
  } else if (resolution === "1M" || resolution === "M") {
    bars = aggregateBars(bars, 30 * 86_400);
  }
  return { bars, all };
}

export function attachSpliceUdf(middlewares) {
  middlewares.use(async (req, res, next) => {
    const url = req.url || "";
    if (!url.startsWith("/splice-api")) return next();

    try {
      const u = new URL(url, "http://127.0.0.1");
      const path = u.pathname.replace(/\/+$/, "") || "/";

      if (path === "/splice-api/config" || path === "/splice-api/api/config") {
        return sendJson(res, 200, {
          supported_resolutions: ["1D", "1W", "1M"],
          supports_group_request: false,
          supports_marks: false,
          supports_search: true,
          supports_timescale_marks: true,
        });
      }

      if (path === "/splice-api/time" || path === "/splice-api/api/time") {
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/plain");
        return res.end(String(Math.floor(Date.now() / 1000)));
      }

      if (path === "/splice-api/search" || path === "/splice-api/api/search") {
        const q = String(u.searchParams.get("query") || "")
          .trim()
          .toLowerCase();
        const all = [
          {
            symbol: "EHEX",
            full_name: "PulseTape:EHEX",
            description: "Ethereum HEX through fork (CoinTrader)",
            exchange: "PulseTape",
            ticker: "EHEX",
            type: "crypto",
          },
          {
            symbol: "PHEX",
            full_name: "PulseTape:PHEX",
            description: "PulseChain HEX after fork (PulseX)",
            exchange: "PulseTape",
            ticker: "PHEX",
            type: "crypto",
          },
        ];
        const hits = q
          ? all.filter(
              (x) =>
                x.symbol.toLowerCase().includes(q) ||
                x.description.toLowerCase().includes(q),
            )
          : all;
        return sendJson(res, 200, hits);
      }

      if (
        path === "/splice-api/symbols" ||
        path === "/splice-api/api/symbols"
      ) {
        const era = eraOfSymbol(u.searchParams.get("symbol"));
        return sendJson(res, 200, symbolMeta(era));
      }

      if (
        path === "/splice-api/timescale_marks" ||
        path === "/splice-api/api/timescale_marks"
      ) {
        const from = Number(u.searchParams.get("from") || 0);
        const to = Number(
          u.searchParams.get("to") || Math.floor(Date.now() / 1000),
        );
        if (FORK_TS < from || FORK_TS > to) return sendJson(res, 200, []);
        return sendJson(res, 200, [
          {
            id: "pulse-fork",
            time: FORK_TS,
            color: "#e879f9",
            label: "F",
            tooltip: [
              "PulseChain fork May 13 2023",
              "Pink EHEX = Ethereum / CoinTrader through fork day",
              "Purple PHEX = PulseX after fork — separate market",
            ],
          },
        ]);
      }

      if (
        path === "/splice-api/history" ||
        path === "/splice-api/api/history"
      ) {
        const from = Number(u.searchParams.get("from") || 0);
        const to = Number(
          u.searchParams.get("to") || Math.floor(Date.now() / 1000),
        );
        const resolution = String(u.searchParams.get("resolution") || "1D");
        const era = eraOfSymbol(u.searchParams.get("symbol"));
        const { bars, all } = await barsForEra(era, from, to, resolution);
        if (bars.length === 0) {
          // eHEX ends at fork — recent windows must point TV at last real bar
          if (all.length === 0) return sendJson(res, 200, { s: "no_data" });
          const first = all[0].t;
          const last = all[all.length - 1].t;
          if (from > last) {
            return sendJson(res, 200, { s: "no_data", nextTime: last });
          }
          if (to < first) {
            return sendJson(res, 200, { s: "no_data", nextTime: first });
          }
          return sendJson(res, 200, { s: "no_data", nextTime: last });
        }
        return sendJson(res, 200, {
          s: "ok",
          t: bars.map((b) => b.t),
          o: bars.map((b) => b.o),
          h: bars.map((b) => b.h),
          l: bars.map((b) => b.l),
          c: bars.map((b) => b.c),
          v: bars.map((b) => b.v || 0),
        });
      }

      // Board preview: same truth, split eras (gap after fork day is real — two markets)
      if (path === "/splice-api/series") {
        const bars = await loadSplice();
        const ehex = bars.filter((b) => b.t <= FORK_TS);
        const phex = bars.filter((b) => b.t > FORK_TS);
        const lastE = ehex[ehex.length - 1];
        const firstP = phex[0];
        return sendJson(res, 200, {
          forkTs: FORK_TS,
          ehex,
          phex,
          handoff: {
            ehexLast: lastE
              ? { t: lastE.t, c: lastE.c }
              : null,
            phexFirst: firstP
              ? { t: firstP.t, c: firstP.c }
              : null,
            note:
              "Left = Ethereum HEX (CoinTrader) through fork day. Right = PulseChain HEX (PulseX). Not one continuous market.",
          },
        });
      }

      // Board sparks: PulseX tokenDayDatas (avoids Gecko 429 / empty OHLC)
      if (path === "/splice-api/day") {
        const token = String(u.searchParams.get("token") || "")
          .trim()
          .toLowerCase();
        if (!/^0x[a-f0-9]{40}$/.test(token)) {
          return sendJson(res, 400, { error: "bad token" });
        }
        const limit = Math.min(
          2000,
          Math.max(2, Number(u.searchParams.get("limit") || 400) || 400),
        );
        const bars = await loadDayCached(token, limit);
        return sendJson(res, 200, { bars });
      }

      return sendJson(res, 404, { s: "error", errmsg: "unknown udf route" });
    } catch (e) {
      return sendJson(res, 500, {
        s: "error",
        errmsg: e instanceof Error ? e.message : "splice udf failed",
      });
    }
  });
}

/** Board pulse tokens for static Pages export (sparks without Vite middleware). */
const STATIC_DAY_TOKENS = [
  "0xa1077a294dde1b09bb078844df40758a5d0f9a27", // WPLS
  "0x95b303987a60c71504d99aa1b13b4da07b0790ab", // PLSX
  "0x2b591e99afe9f32eaa6214f7b7629768c40eeb39", // HEX
  "0xf6f8db0aba00007681f8faf16a0fda1c9b030b11", // PRVX
  "0x2fa878ab3f87cc1c9737fc071108f904c0b0c95d", // INC
  "0x02dcdd04e3f455d838cd1249292c58f3b79e3c3c", // WETH (bridged)
  "0x15d38573d2feeb82e7ad5187ab8c1d52810b1f07", // USDC (bridged)
  "0xefd766ccb38eaf1dfd701853bfce31359239f305", // DAI (bridged)
  "0x0cb6f5a34ad42ec934882a05265a7d5f59b51a2f", // USDT (bridged)
  "0xb17d901469b9208b17d916112988a3fed19b5ca1", // WBTC (BTC-priced on Pulse)
];

/** Write public/data for GitHub Pages (no Node middleware there). */
export async function writeStaticData(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.join(outDir, "day"), { recursive: true });

  const bars = await loadSplice();
  const ehex = bars.filter((b) => b.t <= FORK_TS);
  const phex = bars.filter((b) => b.t > FORK_TS);
  const ehexFull = cache?._ehexFull?.length
    ? cache._ehexFull
    : await loadEhexCoinTrader();
  const lastE = ehex[ehex.length - 1];
  const firstP = phex[0];

  fs.writeFileSync(
    path.join(outDir, "series.json"),
    JSON.stringify({
      forkTs: FORK_TS,
      exportedAt: new Date().toISOString(),
      ehex,
      phex,
      handoff: {
        ehexLast: lastE ? { t: lastE.t, c: lastE.c } : null,
        phexFirst: firstP ? { t: firstP.t, c: firstP.c } : null,
        note:
          "Left = Ethereum HEX (CoinTrader) through fork day. Right = PulseChain HEX (PulseX). Not one continuous market.",
      },
    }),
  );

  // Board eHEX spark: full Ethereum HEX trail (not fork-truncated) so 1y/30d work offline.
  fs.writeFileSync(
    path.join(outDir, "ehex-bars.json"),
    JSON.stringify({ bars: ehexFull }),
  );
  fs.writeFileSync(
    path.join(outDir, "phex-bars.json"),
    JSON.stringify({ bars: phex }),
  );

  for (const token of STATIC_DAY_TOKENS) {
    const dayBars = await loadTokenDayBars(token, { maxPages: 5 });
    fs.writeFileSync(
      path.join(outDir, "day", `${token}.json`),
      JSON.stringify({ bars: dayBars }),
    );
  }

  return { ehex: ehex.length, phex: phex.length, days: STATIC_DAY_TOKENS.length };
}

const isCli =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isCli && process.argv.includes("--export")) {
  const out =
    process.argv[process.argv.indexOf("--export") + 1] ||
    path.join(path.dirname(fileURLToPath(import.meta.url)), "public", "data");
  writeStaticData(out)
    .then((r) => {
      console.log("exported static data", out, r);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
