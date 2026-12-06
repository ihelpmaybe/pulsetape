# PulseTape

**Canonical chart-matrix boilerplate** for PulseChain sites: markets board + honest eHEX → pHEX lineage.

**Live:** https://ihelpmaybe.github.io/pulsetape/

## Product role

1. **Inherit here** — useful tape UX from site clones (line/candle, USD/PLS quote, sort, matrix charts) lands in this repo.
2. **Ship once** — PulseTape owns the matrix + lineage story.
3. **Reuse everywhere** — future websites (and the PulseChain.com clone) embed or link this kit; do not fork a second board.

Anyone can recycle faces via iframe embeds (`?embed=1`).

## Embed (recycle on your page)

Add `?embed=1` to strip PulseTape chrome / hub footer. Optional `view=`:

| Face | URL |
|---|---|
| Full board + lineage | `https://ihelpmaybe.github.io/pulsetape/?embed=1` |
| Markets grid only | `https://ihelpmaybe.github.io/pulsetape/?embed=1&view=board` |
| HEX lineage only | `https://ihelpmaybe.github.io/pulsetape/?embed=1&view=lineage` |
| Lineage desk | `https://ihelpmaybe.github.io/pulsetape/lineage.html?embed=1` |
| Chart tools shell | `https://ihelpmaybe.github.io/pulsetape/tv.html?embed=1` |

Board controls (range · line/candle · USD/PLS · sort · filter · watchlist) ship inside the embed — hosts do not reimplement them.

Example:

```html
<iframe
  src="https://ihelpmaybe.github.io/pulsetape/?embed=1&view=board"
  title="PulseTape markets"
  loading="lazy"
  style="width:100%;height:720px;border:0;background:#000"
></iframe>
```

Lineage example (eHEX until the fork, then PulseChain HEX — real gap, not one blended trail):

```html
<iframe
  src="https://ihelpmaybe.github.io/pulsetape/lineage.html?embed=1"
  title="HEX lineage"
  loading="lazy"
  style="width:100%;height:560px;border:0;background:#000"
></iframe>
```

Unofficial. Not financial advice. Keep a visible credit link when you embed.

## Docs

- [SECURITY.md](./SECURITY.md) — threat model (read-only)
- [CONTRIBUTING.md](./CONTRIBUTING.md) — local + PR checks
- [teach/COURSE.md](./teach/COURSE.md) — short class + slides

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
- **Donate** — hub footer on full (non-embed) faces only

```bash
npm run export:data   # refresh public/data
npm run build         # export + typecheck + vite
npm run preview
```

Pages deploys from `.github/workflows/pages.yml` (push + hourly cron for static spark refresh).
