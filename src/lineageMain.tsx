import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { loadForkPanel } from "./lib/boardFeed";
import type { HexForkSeries } from "./lib/hexForkFeed";
import { HexForkCandles } from "./ui/HexForkCandles";
import { SiteDonate } from "./ui/SiteDonate";

function LineageApp() {
  const [series, setSeries] = useState<HexForkSeries | null>(null);
  const [focusFork, setFocusFork] = useState(true);
  const [err, setErr] = useState<string | null>(null);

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
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const lastE = series?.ehex[series.ehex.length - 1];
  const firstP = series?.phex[0];

  return (
    <div className="lineage-page">
      <header className="lineage-bar">
        <a className="tv-back" href="./">
          ← PulseTape
        </a>
        <div className="lineage-title">
          <strong>HEX lineage</strong>
          <span>
            Pink eHEX (CoinTrader) through fork day · purple pHEX (PulseX) after
            · gap is real
          </span>
        </div>
        <div className="lineage-actions">
          <div className="pills" role="tablist" aria-label="Zoom">
            <button
              type="button"
              role="tab"
              className={focusFork ? "on" : undefined}
              aria-selected={focusFork}
              onClick={() => setFocusFork(true)}
            >
              Fork week
            </button>
            <button
              type="button"
              role="tab"
              className={!focusFork ? "on" : undefined}
              aria-selected={!focusFork}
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

      {lastE && firstP ? (
        <p className="lineage-hand">
          Handoff {new Date(lastE.t * 1000).toISOString().slice(0, 10)} eHEX $
          {lastE.c.toPrecision(3)} → gap →{" "}
          {new Date(firstP.t * 1000).toISOString().slice(0, 10)} pHEX $
          {firstP.c.toPrecision(3)}
        </p>
      ) : null}

      {err ? <p className="board-err">{err}</p> : null}

      <div className="lineage-stage">
        <HexForkCandles
          series={series}
          height={520}
          logScale
          focusFork={focusFork}
          openOnClick={false}
        />
      </div>

      <footer className="tv-foot">
        <span>Unofficial · two markets · not financial advice</span>
        <SiteDonate />
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LineageApp />
  </StrictMode>,
);
