import type { TapeCoin } from "../data/coins";
import {
  formatMoney,
  formatPct,
  formatPrice,
  rangeChangePct,
} from "../lib/format";
import type { CoinQuote } from "../lib/types";
import { SparkLine } from "./SparkLine";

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
}: {
  coin: TapeCoin;
  quote: CoinQuote | undefined;
}) {
  const bars = quote?.bars ?? [];
  const range = rangeChangePct(bars);
  const change = range ?? quote?.change24 ?? null;
  const up = change != null && change >= 0;
  const sparkGone = Boolean(quote?.error) && bars.length === 0;
  const src = sparkLabel(quote?.sparkKind);
  const chartExternal = coin.chartUrl.startsWith("http");

  return (
    <article
      className="coin-card"
      style={{ ["--accent" as string]: coin.accent }}
    >
      <header className="coin-head">
        <div className="coin-id">
          <img src={coin.logo} alt="" width={36} height={36} />
          <div>
            <strong>{coin.symbol}</strong>
            <span>{coin.role}</span>
          </div>
        </div>
        <div className="coin-px">
          <strong>{formatPrice(quote?.priceUsd)}</strong>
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
        <SparkLine bars={bars} color={coin.accent} />
        {src && bars.length >= 2 ? (
          <span className="coin-spark-src">{src}</span>
        ) : null}
        {sparkGone ? (
          <p className="coin-err">spark paused — hit Refresh</p>
        ) : null}
      </div>

      <footer className="coin-foot">
        <a href={coin.tradeUrl} target="_blank" rel="noopener noreferrer">
          Trade
        </a>
        <a
          href={coin.chartUrl}
          {...(chartExternal
            ? { target: "_blank", rel: "noopener noreferrer" }
            : {})}
        >
          Chart
        </a>
        <a href={coin.dexUrl} target="_blank" rel="noopener noreferrer">
          Dex
        </a>
      </footer>
    </article>
  );
}
