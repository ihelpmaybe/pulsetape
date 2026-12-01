# PulseTape

PulseChain markets board (3×2) + honest eHEX / pHEX lineage desk.

**Live:** https://ihelpmaybe.github.io/pulsetape/

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5180/

| Surface | URL |
|---|---|
| Markets board | `/` |
| Fork lineage | `/tv.html` or `/lineage.html` |
| eHEX TV tools | `/tv.html?mode=ehex` |
| pHEX TV tools | `/hex-phex.html` |

## Stack

- **Spots** — DexScreener (live in browser on Pages)
- **Sparks** — PulseX day bars (dev: subgraph middleware · Pages: CI-exported `public/data`)
- **Lineage** — CoinTrader eHEX through May 13 2023, then PulseX pHEX (two markets, real gap)
- **Donate** — signed `donate.json` → bunker tip jar

```bash
npm run export:data   # refresh public/data
npm run build         # export + typecheck + vite
npm run preview
```

Unofficial. Not financial advice.
