# Security

## What this is

Unofficial PulseChain markets board + HEX lineage charts (PulseTape).  
Read-only public market data. Not the PulseChain team. Not financial advice.

## Threat model

- No wallet connect, seed phrases, or transaction signing
- Trade / Dex links open PulseX, Uniswap, or DexScreener in a new tab
- Browser reads DexScreener; Pages hosts static PulseX / CoinTrader snapshots refreshed at build
- Embed mode (`?embed=1`) skips the hub footer script so host sites do not load extra chrome
- If any page asks for a seed phrase or secret recovery words, it is a scam — leave

## Reporting

Open a private security advisory on https://github.com/ihelpmaybe/pulsetape
