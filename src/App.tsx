import { Board } from "./ui/Board";
import { SiteDonate } from "./ui/SiteDonate";

export default function App() {
  return (
    <div className="app">
      <Board />
      <footer className="site-foot">
        <p>
          Unofficial. Prices from DexScreener + PulseX. eHEX history from
          CoinTrader (hexchart.com). Not financial advice.
        </p>
        <SiteDonate />
      </footer>
    </div>
  );
}
