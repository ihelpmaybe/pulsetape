import { useState } from "react";
import type { TapeCoin } from "../data/coins";
import { formatMoney, formatPct, rangeChangePct } from "../lib/format";
import {
  formatQuote,
  type DrawStyle,
  type QuoteUnit,
} from "../lib/quoteScale";
import { assetUrl } from "../lib/runtime";
import type { Bar, CoinQuote } from "../lib/types";
import { MatrixChart } from "./MatrixChart";

function sparkLabel(kind: CoinQuote["sparkKind"]): string | null {
  switch (kind) {
    case "pulsex":
      return "PulseX";
    case "hexchart":
      return "CoinTrader";
    case "gecko":
      return "Gecko";
    default:
      return null;
  }
}

export function CoinCard({
  coin,
  quote,
  bars,
  draw,
  quoteUnit,
  markAtl,
  featured = false,
  onRetrySpark,
  retryBusy = false,
}: {
  coin: TapeCoin;
  quote: CoinQuote | undefined;
  bars: Bar[];
  draw: DrawStyle;
  quoteUnit: QuoteUnit;
  markAtl?: boolean;
  featured?: boolean;
  onRetrySpark?: () => void;
  retryBusy?: boolean;
}) {
  const [logoOk, setLogoOk] = useState(true);
  const range = rangeChangePct(bars);
  const change = range ?? (quoteUnit === "usd" ? quote?.change24 : null) ?? null;
  const up = change != null && change >= 0;
  const sparkGone = Boolean(quote?.error) && bars.length === 0;
  const src = sparkLabel(quote?.sparkKind);
  const chartExternal = coin.chartUrl.startsWith("http");
  const priceLabel =
    quoteUnit === "pls" && coin.id === "pls"
      ? "1 PLS"
      : quoteUnit === "pls" && quote?.priceUsd != null && bars.length >= 2
        ? formatQuote(bars[bars.length - 1]!.c, "pls")
        : quoteUnit === "pls"
          ? "—"
          : formatQuote(quote?.priceUsd ?? bars.at(-1)?.c ?? 0, "usd");

  return (
    <article
      className={`coin-card${featured ? " featured" : ""}`}
      style={{ ["--accent" as string]: coin.accent }}
    >
      <header className="coin-head">
        <div className="coin-id">
          {logoOk ? (
            <img
              src={assetUrl(coin.logo)}
              alt=""
              width={36}
              height={36}
              onError={() => setLogoOk(false)}
            />
          ) : (
            <span className="coin-logo-fallback" aria-hidden="true">
              {coin.symbol.slice(0, 1)}
            </span>
          )}
          <div>
            <strong>{coin.symbol}</strong>
            <span>{coin.role}</span>
          </div>
        </div>
        <div className="coin-px">
          <strong>{priceLabel}</strong>
          <em className={up ? "up" : "down"}>{formatPct(change)}</em>
        </div>
      </header>

      <dl className="coin-stats">
        <div>
          <dt>MCap</dt>
          <dd>{formatMoney(quote?.marketCap)}</dd>
        </div>
        <div>
          <dt>Liq</dt>
          <dd>{formatMoney(quote?.liquidityUsd)}</dd>
        </div>
        <div>
          <dt>Vol 24h</dt>
          <dd>{formatMoney(quote?.volume24)}</dd>
        </div>
      </dl>

      <div className="coin-chart">
        <MatrixChart
          bars={bars}
          draw={quoteUnit === "pls" ? "line" : draw}
          height={featured ? 220 : 140}
          color={coin.accent}
          markAtl={markAtl}
          inspectQuote={featured ? quoteUnit : undefined}
        />
        {src && bars.length >= 2 ? (
          <span className="coin-spark-src">{src}</span>
        ) : null}
        {sparkGone ? (
          <div className="coin-err-row">
            <p className="coin-err">Chart empty</p>
            {onRetrySpark ? (
              <button
                type="button"
                className="coin-retry"
                disabled={retryBusy}
                onClick={onRetrySpark}
              >
                {retryBusy ? "…" : "Retry"}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <footer className="coin-foot">
        <a
          href={coin.tradeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Trade ${coin.symbol}`}
        >
          Trade
        </a>
        <a
          href={coin.chartUrl}
          aria-label={`Chart ${coin.symbol}`}
          {...(chartExternal
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          Chart
        </a>
        <a
          href={coin.dexUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`DexScreener ${coin.symbol}`}
        >
          Dex
        </a>
      </footer>
    </article>
  );
}
