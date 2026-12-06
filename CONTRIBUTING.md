# Contributing

## Local

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5180/

## Checks before a PR

```bash
npm run build
npm run lint
```

## Scope

- Markets board + lineage stay honest (two HEX eras, real fork gap)
- Prefer wrapping public APIs (DexScreener, PulseX subgraph, CoinTrader) — no new indexer
- Exact dependency pins (no `^` / `~`)
- Professional public voice only in this repo

## Embeds

Document new embed faces in the README. Keep `?embed=1` free of hub footer scripts.
