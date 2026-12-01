import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { SiteDonate } from "./ui/SiteDonate";

type Mode = "lineage" | "ehex";

function initialMode(): Mode {
  const q = new URLSearchParams(window.location.search).get("mode");
  return q === "ehex" ? "ehex" : "lineage";
}

function TvApp() {
  const [mode, setMode] = useState<Mode>(initialMode);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (mode === "ehex") url.searchParams.set("mode", "ehex");
    else url.searchParams.delete("mode");
    window.history.replaceState(null, "", url);
  }, [mode]);

  const src =
    mode === "ehex"
      ? "./hex-dark.html?coin=HEX%3AUSD"
      : "./lineage.html";

  return (
    <div className="tv-page">
      <header className="tv-bar">
        <a className="tv-back" href="./">
          ← PulseTape
        </a>
        <div>
          <strong>HEX chart</strong>
          <span>
            {mode === "lineage"
              ? "Pink EHEX + purple PHEX overlay · real gap at fork · log · tools"
              : "eHEX only · CoinTrader / hexchart · log · tools"}
          </span>
        </div>
        <div className="tv-actions">
          <div className="pills" role="tablist" aria-label="Chart mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "lineage"}
              className={mode === "lineage" ? "on" : undefined}
              onClick={() => setMode("lineage")}
            >
              Fork lineage
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "ehex"}
              className={mode === "ehex" ? "on" : undefined}
              onClick={() => setMode("ehex")}
            >
              eHEX only
            </button>
          </div>
          <a
            className="tv-ext"
            href="https://hexchart.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open hexchart
          </a>
        </div>
      </header>
      <div className="tv-stage">
        <iframe
          key={src}
          className="tv-advanced"
          title={
            mode === "ehex"
              ? "HEX chart — eHEX dark"
              : "HEX chart — splice dark"
          }
          src={src}
          allow="clipboard-write; fullscreen"
        />
      </div>
      <footer className="tv-foot">
        <span>Unofficial · not financial advice</span>
        <SiteDonate />
      </footer>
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
