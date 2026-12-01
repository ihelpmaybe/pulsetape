import { useCallback, useEffect, useMemo, useState } from "react";
import { BOARD_COINS, FRAMES, type FrameId } from "../data/coins";
import { clearBoardCache, loadBoard, loadForkPanel } from "../lib/boardFeed";
import type { HexForkSeries } from "../lib/hexForkFeed";
import type { CoinQuote } from "../lib/types";
import { CoinCard } from "./CoinCard";
import { HexForkCandles } from "./HexForkCandles";

export function Board() {
  const [frame, setFrame] = useState<FrameId>("1y");
  const [quotes, setQuotes] = useState<Record<string, CoinQuote>>({});
  const [fork, setFork] = useState<HexForkSeries | null>(null);
  const [forkFocus, setForkFocus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  const refresh = useCallback(async (f: FrameId, bust = false) => {
    setBusy(true);
    setErr(null);
    if (bust) {
      clearBoardCache();
      setQuotes({});
    }
    try {
      const forkP = loadForkPanel("all")
        .then(setFork)
        .catch(() => {
          /* keep prior fork if any */
        });

      await loadBoard(f, (id, quote) => {
        setQuotes((prev) => ({ ...prev, [id]: quote }));
      });
      await forkP;
      setUpdatedAt(Date.now());
    } catch (e) {
      setErr(e instanceof Error ? e.message : "board failed");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refresh(frame);
  }, [frame, refresh]);

  const trust = useMemo(() => {
    const list = BOARD_COINS.map((c) => quotes[c.id]);
    const sparks = list.filter((q) => (q?.bars.length ?? 0) >= 2).length;
    const failed = list.filter((q) => q?.error && !(q.bars.length >= 2)).length;
    const kinds = new Set(
      list.map((q) => q?.sparkKind).filter((k) => k && k !== "none"),
    );
    const when = updatedAt
      ? new Date(updatedAt).toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })
      : null;
    return { sparks, failed, kinds: [...kinds], when };
  }, [quotes, updatedAt]);

  return (
    <section className="board">
      <div className="board-head">
        <div>
          <h1>PulseTape</h1>
          <p>Pulse markets · unofficial · 3×2</p>
        </div>
        <div className="board-tools">
          <div className="pills" role="tablist" aria-label="Range">
            {FRAMES.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={frame === f.id}
                className={frame === f.id ? "on" : undefined}
                onClick={() => setFrame(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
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
            : trust.when
              ? `Updated ${trust.when}`
              : "Waiting…"}
        </span>
        <span>
          Sparks {trust.sparks}/{BOARD_COINS.length}
          {trust.failed ? ` · ${trust.failed} paused` : ""}
        </span>
        <span>
          {trust.kinds.length
            ? trust.kinds.join(" · ")
            : "sources pending"}
        </span>
        <span>{fork ? "Lineage live" : "Lineage…"}</span>
      </div>

      {err ? <p className="board-err">{err}</p> : null}

      <div className="board-grid">
        {BOARD_COINS.map((coin) => (
          <CoinCard key={coin.id} coin={coin} quote={quotes[coin.id]} />
        ))}
      </div>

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
            <div className="pills" role="tablist" aria-label="Lineage zoom">
              <button
                type="button"
                role="tab"
                aria-selected={forkFocus}
                className={forkFocus ? "on" : undefined}
                onClick={() => setForkFocus(true)}
              >
                Fork week
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!forkFocus}
                className={!forkFocus ? "on" : undefined}
                onClick={() => setForkFocus(false)}
              >
                Full history
              </button>
            </div>
            <a className="fork-open" href="./tv.html">
              Open full chart
            </a>
          </div>
        </header>
        <HexForkCandles
          series={fork}
          height={280}
          logScale
          focusFork={forkFocus}
        />
      </article>
    </section>
  );
}
