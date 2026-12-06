import { useCallback, useEffect, useMemo, useState } from "react";
import { BOARD_COINS, FRAMES, type FrameId } from "../data/coins";
import type { EmbedView } from "../lib/embed";
import {
  clearBoardCache,
  loadBoard,
  loadCoinQuote,
  loadForkPanel,
} from "../lib/boardFeed";
import { rangeChangePct } from "../lib/format";
import type { HexForkSeries } from "../lib/hexForkFeed";
import {
  scaleBarsToPls,
  type BoardSort,
  type DrawStyle,
  type QuoteUnit,
} from "../lib/quoteScale";
import type { CoinQuote } from "../lib/types";
import { CoinCard } from "./CoinCard";
import { HexForkCandles } from "./HexForkCandles";

const WATCH_KEY = "pulsetape-watch";

function sparkFailed(q: CoinQuote | undefined): boolean {
  return Boolean(q?.error) && !(q && q.bars.length >= 2);
}

type Props = {
  embed?: boolean;
  view?: EmbedView;
};

function readWatch(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(WATCH_KEY) ?? "[]");
    if (!Array.isArray(ids)) return [];
    return BOARD_COINS.filter((c) => ids.includes(c.id)).map((c) => c.id);
  } catch {
    return [];
  }
}

export function Board({ embed = false, view = "all" }: Props) {
  const showBoard = view === "all" || view === "board";
  const showLineage = view === "all" || view === "lineage";

  const [frame, setFrame] = useState<FrameId>("1y");
  const [draw, setDraw] = useState<DrawStyle>("line");
  const [quoteUnit, setQuoteUnit] = useState<QuoteUnit>("usd");
  const [sort, setSort] = useState<BoardSort>("board");
  const [filter, setFilter] = useState("");
  const [watch, setWatch] = useState<string[]>(() => readWatch());
  const [watchOnly, setWatchOnly] = useState(false);
  const [quotes, setQuotes] = useState<Record<string, CoinQuote>>({});
  const [fork, setFork] = useState<HexForkSeries | null>(null);
  const [forkFocus, setForkFocus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const patchQuote = useCallback((id: string, quote: CoinQuote) => {
    setQuotes((prev) => ({ ...prev, [id]: quote }));
  }, []);

  /** Quiet second pass for empty charts — no board wipe, no refresh loop. */
  const retryPaused = useCallback(
    async (
      f: FrameId,
      ids: string[],
      bases: Record<string, CoinQuote | undefined> = {},
    ) => {
      if (!ids.length) return;
      setRetrying(true);
      try {
        await Promise.all(
          ids.map(async (id) => {
            const coin = BOARD_COINS.find((c) => c.id === id);
            if (!coin) return;
            await new Promise((r) => setTimeout(r, 200 + Math.random() * 400));
            const next = await loadCoinQuote(coin, f, bases[id]);
            patchQuote(id, next);
          }),
        );
        setUpdatedAt(Date.now());
      } finally {
        setRetrying(false);
      }
    },
    [patchQuote],
  );

  const refresh = useCallback(
    async (f: FrameId, bust = false) => {
      setBusy(true);
      setErr(null);
      if (bust) {
        // Drop caches but keep last good paints — strangers hate a blank board.
        clearBoardCache();
      }
      try {
        const forkP = showLineage
          ? loadForkPanel("all")
              .then(setFork)
              .catch(() => {
                /* keep prior fork if any */
              })
          : Promise.resolve();

        let nextQuotes: Record<string, CoinQuote> = {};
        if (showBoard) {
          nextQuotes = await loadBoard(f, (id, quote) => {
            patchQuote(id, quote);
          });
        }
        await forkP;
        setUpdatedAt(Date.now());

        if (showBoard) {
          const paused = BOARD_COINS.filter((c) =>
            sparkFailed(nextQuotes[c.id]),
          ).map((c) => c.id);
          if (paused.length) {
            // One automatic recovery pass — matches “Refresh usually fixes it”.
            const snapshot = { ...nextQuotes };
            window.setTimeout(() => {
              void retryPaused(f, paused, snapshot);
            }, 600);
          }
        }
      } catch (e) {
        setErr(e instanceof Error ? e.message : "board failed");
      } finally {
        setBusy(false);
      }
    },
    [patchQuote, retryPaused, showBoard, showLineage],
  );

  useEffect(() => {
    void refresh(frame);
  }, [frame, refresh]);

  const retryOne = useCallback(
    (id: string) => {
      void retryPaused(frame, [id], { [id]: quotes[id] });
    },
    [frame, quotes, retryPaused],
  );

  const plsBars = quotes.pls?.bars ?? [];
  const q = filter.trim().toLowerCase();

  const ordered = useMemo(() => {
    let list = [...BOARD_COINS];
    if (watchOnly) list = list.filter((coin) => watch.includes(coin.id));
    if (q) {
      list = list.filter(
        (c) =>
          c.symbol.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q),
      );
    }
    if (sort === "board") return list;
    const scored = list.map((coin) => {
      const raw = quotes[coin.id]?.bars ?? [];
      const bars =
        quoteUnit === "pls"
          ? scaleBarsToPls(raw, plsBars, coin.id === "pls")
          : raw;
      return {
        coin,
        range: rangeChangePct(bars),
        vol: quotes[coin.id]?.volume24 ?? -Infinity,
      };
    });
    if (sort === "volume") scored.sort((a, b) => b.vol - a.vol);
    else if (sort === "gainers")
      scored.sort((a, b) => (b.range ?? -Infinity) - (a.range ?? -Infinity));
    else scored.sort((a, b) => (a.range ?? Infinity) - (b.range ?? Infinity));
    return scored.map(({ coin }) => coin);
  }, [plsBars, q, quoteUnit, quotes, sort, watch, watchOnly]);

  const trust = useMemo(() => {
    const list = BOARD_COINS.map((c) => quotes[c.id]);
    const sparks = list.filter((qote) => (qote?.bars.length ?? 0) >= 2).length;
    const failed = list.filter(
      (qote) => qote?.error && !(qote.bars.length >= 2),
    ).length;
    const kinds = new Set(
      list.map((qote) => qote?.sparkKind).filter((k) => k && k !== "none"),
    );
    const when = updatedAt
      ? new Date(updatedAt).toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })
      : null;
    return { sparks, failed, kinds: [...kinds], when };
  }, [quotes, updatedAt]);

  const toggleWatch = (id: string, on: boolean) => {
    const next = on ? [...watch, id] : watch.filter((x) => x !== id);
    setWatch(next);
    try {
      localStorage.setItem(WATCH_KEY, JSON.stringify(next));
    } catch {
      /* session only */
    }
  };

  return (
    <section className="board">
      {showBoard ? (
        <>
          <div className="board-head">
            <div>
              <h1>PulseTape</h1>
              <p>
                {embed
                  ? "Pulse markets · embed kit · unofficial"
                  : "Pulse markets · reusable matrix · unofficial"}
              </p>
            </div>
            <div className="board-tools">
              <div className="pills" role="group" aria-label="Range">
                {FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={frame === f.id}
                    className={frame === f.id ? "on" : undefined}
                    onClick={() => setFrame(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="pills" role="group" aria-label="Chart style">
                <button
                  type="button"
                  aria-pressed={draw === "line"}
                  className={draw === "line" ? "on" : undefined}
                  onClick={() => setDraw("line")}
                >
                  Line
                </button>
                <button
                  type="button"
                  aria-pressed={draw === "candle"}
                  className={draw === "candle" ? "on" : undefined}
                  onClick={() => setDraw("candle")}
                >
                  Candle
                </button>
              </div>
              <div className="pills" role="group" aria-label="Quote">
                <button
                  type="button"
                  aria-pressed={quoteUnit === "usd"}
                  className={quoteUnit === "usd" ? "on" : undefined}
                  onClick={() => setQuoteUnit("usd")}
                >
                  USD
                </button>
                <button
                  type="button"
                  aria-pressed={quoteUnit === "pls"}
                  className={quoteUnit === "pls" ? "on" : undefined}
                  onClick={() => setQuoteUnit("pls")}
                >
                  PLS
                </button>
              </div>
              <div className="pills" role="group" aria-label="Sort">
                {(
                  [
                    ["board", "Board"],
                    ["gainers", "Gainers"],
                    ["losers", "Losers"],
                    ["volume", "Volume"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={sort === id}
                    className={sort === id ? "on" : undefined}
                    onClick={() => setSort(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                className="board-filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter coins"
                aria-label="Filter coins"
              />
              <button
                type="button"
                className={watchOnly ? "refresh on" : "refresh"}
                aria-pressed={watchOnly}
                title="Show only coins on your watchlist"
                onClick={() => setWatchOnly((v) => !v)}
              >
                Watched{watch.length ? ` · ${watch.length}` : ""}
              </button>
              <button
                type="button"
                className="refresh"
                disabled={busy}
                onClick={() => void refresh(frame, true)}
              >
                {busy ? "…" : "Refresh"}
              </button>
            </div>
          </div>

          <div className="board-trust" aria-live="polite">
            <span>
              {busy
                ? "Loading…"
                : retrying
                  ? "Retrying empty charts…"
                  : trust.when
                    ? `Updated ${trust.when}`
                    : "Waiting…"}
            </span>
            <span>
              Charts {trust.sparks}/{BOARD_COINS.length}
              {trust.failed ? ` · ${trust.failed} empty` : ""}
            </span>
            <span>
              {trust.kinds.length
                ? trust.kinds.join(" · ")
                : "sources pending"}
            </span>
            {showLineage ? (
              <span>{fork ? "Lineage live" : "Lineage…"}</span>
            ) : null}
          </div>

          {err ? (
            <p className="board-err" role="alert">
              {err}
            </p>
          ) : null}

          {ordered.length === 0 ? (
            <p role="status" className="board-trust">
              {q
                ? `No coins match “${filter.trim()}”.`
                : watchOnly
                  ? "No watched coins yet — open Edit watchlist below, or turn off Watched."
                  : "No coins to show."}
            </p>
          ) : (
            <div className="board-grid">
              {ordered.map((coin) => {
                const raw = quotes[coin.id]?.bars ?? [];
                const bars =
                  quoteUnit === "pls"
                    ? scaleBarsToPls(raw, plsBars, coin.id === "pls")
                    : raw;
                return (
                  <CoinCard
                    key={coin.id}
                    coin={coin}
                    quote={quotes[coin.id]}
                    bars={bars}
                    draw={draw}
                    quoteUnit={quoteUnit}
                    markAtl={frame === "atl"}
                    featured={
                      coin.id === "pls" &&
                      sort === "board" &&
                      quoteUnit === "usd" &&
                      !q &&
                      !watchOnly
                    }
                    onRetrySpark={
                      sparkFailed(quotes[coin.id])
                        ? () => retryOne(coin.id)
                        : undefined
                    }
                    retryBusy={retrying && sparkFailed(quotes[coin.id])}
                  />
                );
              })}
            </div>
          )}

          <details className="board-watch" open={watchOnly && ordered.length === 0}>
            <summary>
              Edit watchlist ({watch.length || "none"})
            </summary>
            <p className="board-watch-hint">
              Tip: use <strong>Watched</strong> in the toolbar to filter the
              board. Check coins here to save them.
            </p>
            <div className="board-watch-grid">
              {BOARD_COINS.map((coin) => (
                <label key={coin.id} className="board-watch-row">
                  <input
                    type="checkbox"
                    checked={watch.includes(coin.id)}
                    onChange={(e) => toggleWatch(coin.id, e.target.checked)}
                  />
                  {coin.symbol}
                </label>
              ))}
            </div>
          </details>
        </>
      ) : null}

      {showLineage ? (
        <article className="fork-panel">
          <header className="fork-panel-head">
            <div>
              <h2>HEX lineage</h2>
              <p>
                Ethereum HEX through May 13 2023, then PulseChain HEX — two
                markets, real gap at the fork
              </p>
            </div>
            <div className="fork-panel-actions">
              <div className="pills" role="group" aria-label="Lineage zoom">
                <button
                  type="button"
                  aria-pressed={forkFocus}
                  className={forkFocus ? "on" : undefined}
                  onClick={() => setForkFocus(true)}
                >
                  Fork week
                </button>
                <button
                  type="button"
                  aria-pressed={!forkFocus}
                  className={!forkFocus ? "on" : undefined}
                  onClick={() => setForkFocus(false)}
                >
                  Full history
                </button>
              </div>
              {!embed ? (
                <a className="fork-open" href="./tv.html">
                  Open full chart
                </a>
              ) : (
                <a
                  className="fork-open"
                  href="https://ihelpmaybe.github.io/pulsetape/tv.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open full chart
                </a>
              )}
            </div>
          </header>
          {!fork && !err ? (
            <p className="board-trust" aria-live="polite">
              Loading lineage…
            </p>
          ) : null}
          <HexForkCandles
            series={fork}
            height={embed && view === "lineage" ? 360 : 280}
            logScale
            focusFork={forkFocus}
            openOnClick={!embed}
          />
        </article>
      ) : null}
    </section>
  );
}
