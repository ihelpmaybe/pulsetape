import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { applyEmbedChrome, readEmbed } from "./lib/embed";
import { loadForkPanel } from "./lib/boardFeed";
import type { HexForkSeries } from "./lib/hexForkFeed";
import { HexForkCandles } from "./ui/HexForkCandles";
import { SiteDonate } from "./ui/SiteDonate";

function LineageApp() {
  const { embed } = useMemo(() => {
    const mode = readEmbed();
    applyEmbedChrome(mode.embed);
    return mode;
  }, []);

  const [series, setSeries] = useState<HexForkSeries | null>(null);
  const [focusFork, setFocusFork] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void loadForkPanel("all")
      .then((s) => {
        if (!cancelled) setSeries(s);
      })
      .catch((e) => {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "lineage failed");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const lastE = series?.ehex[series.ehex.length - 1];
  const firstP = series?.phex[0];

  return (
    <div className={embed ? "lineage-page embed-page" : "lineage-page"}>
      {!embed ? (
        <header className="lineage-bar">
          <a className="tv-back" href="./">
            ← PulseTape
          </a>
          <div className="lineage-title">
            <strong>HEX lineage</strong>
            <span>
              Pink eHEX (CoinTrader) through fork day · purple pHEX (PulseX)
              after · gap is real
            </span>
          </div>
          <div className="lineage-actions">
            <div className="pills" role="group" aria-label="Zoom">
              <button
                type="button"
                aria-pressed={focusFork}
                className={focusFork ? "on" : undefined}
                onClick={() => setFocusFork(true)}
              >
                Fork week
              </button>
              <button
                type="button"
                aria-pressed={!focusFork}
                className={!focusFork ? "on" : undefined}
                onClick={() => setFocusFork(false)}
              >
                Full history
              </button>
            </div>
            <a className="fork-open" href="./hex-dark.html?coin=HEX%3AUSD">
              TV · eHEX
            </a>
            <a className="fork-open" href="./hex-phex.html">
              TV · pHEX
            </a>
          </div>
        </header>
      ) : (
        <header className="lineage-bar embed-bar">
          <div className="lineage-title">
            <strong>HEX lineage</strong>
            <span>eHEX → pHEX · real fork gap</span>
          </div>
          <div className="pills" role="group" aria-label="Zoom">
            <button
              type="button"
              aria-pressed={focusFork}
              className={focusFork ? "on" : undefined}
              onClick={() => setFocusFork(true)}
            >
              Fork week
            </button>
            <button
              type="button"
              aria-pressed={!focusFork}
              className={!focusFork ? "on" : undefined}
              onClick={() => setFocusFork(false)}
            >
              Full history
            </button>
          </div>
        </header>
      )}

      {lastE && firstP ? (
        <p className="lineage-hand">
          Handoff {new Date(lastE.t * 1000).toISOString().slice(0, 10)} eHEX $
          {lastE.c.toPrecision(3)} → gap →{" "}
          {new Date(firstP.t * 1000).toISOString().slice(0, 10)} pHEX $
          {firstP.c.toPrecision(3)}
        </p>
      ) : null}

      {loading ? (
        <p className="board-trust" aria-live="polite">
          Loading lineage…
        </p>
      ) : null}

      {err ? (
        <p className="board-err" role="alert">
          {err}
        </p>
      ) : null}

      <div className="lineage-stage">
        <HexForkCandles
          series={series}
          height={embed ? 480 : 520}
          logScale
          focusFork={focusFork}
          openOnClick={false}
        />
      </div>

      {embed ? (
        <p className="embed-credit">
          <a
            href="https://ihelpmaybe.github.io/pulsetape/"
            target="_blank"
            rel="noopener noreferrer"
          >
            PulseTape
          </a>
          {" · unofficial · not financial advice"}
        </p>
      ) : (
        <footer className="tv-foot">
          <span>Unofficial · two markets · not financial advice</span>
          <SiteDonate />
        </footer>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LineageApp />
  </StrictMode>,
);
