import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { applyEmbedChrome, readEmbed } from "./lib/embed";
import { loadForkPanel } from "./lib/boardFeed";
import type { HexForkSeries } from "./lib/hexForkFeed";
import { HexForkCandles } from "./ui/HexForkCandles";
import { SiteDonate } from "./ui/SiteDonate";

type Mode = "lineage" | "ehex";

function initialMode(): Mode {
  const q = new URLSearchParams(window.location.search).get("mode");
  return q === "ehex" ? "ehex" : "lineage";
}

function TvApp() {
  const { embed } = useMemo(() => {
    const mode = readEmbed();
    applyEmbedChrome(mode.embed);
    return mode;
  }, []);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [focusFork, setFocusFork] = useState(true);
  const [series, setSeries] = useState<HexForkSeries | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (mode === "ehex") url.searchParams.set("mode", "ehex");
    else url.searchParams.delete("mode");
    if (embed) url.searchParams.set("embed", "1");
    window.history.replaceState(null, "", url);
  }, [mode, embed]);

  useEffect(() => {
    if (mode !== "lineage") return;
    let cancelled = false;
    setLoading(true);
    setErr(null);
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
  }, [mode]);

  const lastE = series?.ehex[series.ehex.length - 1];
  const firstP = series?.phex[0];

  return (
    <div className={embed ? "tv-page embed-page" : "tv-page"}>
      <header className={embed ? "tv-bar embed-bar" : "tv-bar"}>
        {!embed ? (
          <a className="tv-back" href="./">
            ← PulseTape
          </a>
        ) : null}
        <div>
          <strong>HEX chart</strong>
          <span>
            {mode === "lineage"
              ? "eHEX through the fork, then pHEX — one chart, real gap"
              : "eHEX only · CoinTrader / hexchart tools"}
          </span>
        </div>
        <div className="tv-actions">
          <div className="pills" role="group" aria-label="Chart mode">
            <button
              type="button"
              aria-pressed={mode === "lineage"}
              className={mode === "lineage" ? "on" : undefined}
              onClick={() => setMode("lineage")}
            >
              Fork lineage
            </button>
            <button
              type="button"
              aria-pressed={mode === "ehex"}
              className={mode === "ehex" ? "on" : undefined}
              onClick={() => setMode("ehex")}
            >
              eHEX only
            </button>
          </div>
          {mode === "lineage" ? (
            <div className="pills" role="group" aria-label="Lineage zoom">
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
          ) : null}
          {!embed ? (
            <a
              className="tv-ext"
              href="https://hexchart.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Open hexchart
            </a>
          ) : null}
        </div>
      </header>

      {mode === "lineage" && lastE && firstP ? (
        <p className="lineage-hand tv-hand">
          Handoff {new Date(lastE.t * 1000).toISOString().slice(0, 10)} eHEX $
          {lastE.c.toPrecision(3)} → gap →{" "}
          {new Date(firstP.t * 1000).toISOString().slice(0, 10)} pHEX $
          {firstP.c.toPrecision(3)}
        </p>
      ) : null}

      <div className="tv-stage">
        {mode === "lineage" ? (
          <>
            {loading ? (
              <p className="board-trust tv-stage-msg" aria-live="polite">
                Loading lineage…
              </p>
            ) : null}
            {err ? (
              <p className="board-err tv-stage-msg" role="alert">
                {err}
              </p>
            ) : null}
            <HexForkCandles
              series={series}
              height={embed ? 480 : 560}
              logScale
              focusFork={focusFork}
              openOnClick={false}
            />
          </>
        ) : (
          <iframe
            className="tv-advanced"
            title="HEX chart — eHEX dark"
            src="./hex-dark.html?coin=HEX%3AUSD"
            allow="clipboard-write; fullscreen"
          />
        )}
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
          <span>Unofficial · not financial advice</span>
          <SiteDonate />
        </footer>
      )}
    </div>
  );
}

const el = document.getElementById("root")!;
const existing = (
  window as unknown as { __pulsetapeTvRoot?: ReturnType<typeof createRoot> }
).__pulsetapeTvRoot;
const root = existing ?? createRoot(el);
(
  window as unknown as { __pulsetapeTvRoot?: ReturnType<typeof createRoot> }
).__pulsetapeTvRoot = root;
root.render(
  <StrictMode>
    <TvApp />
  </StrictMode>,
);
