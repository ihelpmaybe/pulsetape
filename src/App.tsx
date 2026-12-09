import { useMemo } from "react";
import { applyEmbedChrome, readEmbed } from "./lib/embed";
import { Board } from "./ui/Board";
import { SiteDonate } from "./ui/SiteDonate";

export default function App() {
  const { embed, view } = useMemo(() => {
    const mode = readEmbed();
    applyEmbedChrome(mode.embed);
    return mode;
  }, []);

  return (
    <div className={embed ? "app embed-app" : "app"}>
      <main>
        <Board embed={embed} view={view} />
      </main>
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
        <>
          <nav className="site-foot" aria-label="About this board">
            <p>
              Unofficial. Prices from DexScreener + PulseX. eHEX history from
              CoinTrader (hexchart.com). Not financial advice.
            </p>
          </nav>
          <SiteDonate />
        </>
      )}
    </div>
  );
}
