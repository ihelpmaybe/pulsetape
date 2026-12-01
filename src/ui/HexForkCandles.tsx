/**
 * Two honest eras on one time axis: eHEX (CoinTrader) through fork day,
 * then pHEX (PulseX). Gap after May 13 is real — not one fake candle trail.
 */
import { useEffect, useRef, useState } from "react";
import {
  ColorType,
  CrosshairMode,
  LineSeries,
  PriceScaleMode,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import {
  PULSE_FORK_TS,
  type HexForkSeries,
} from "../lib/hexForkFeed";

export const TV_HEX_CHART_URL = "./tv.html";
export const LINEAGE_CHART_URL = "./lineage.html";

type Props = {
  series: HexForkSeries | null;
  height?: number;
  logScale?: boolean;
  focusFork?: boolean;
  openOnClick?: boolean;
};

function toLine(bars: { t: number; c: number }[]) {
  return bars.map((b) => ({
    time: b.t as UTCTimestamp,
    value: b.c,
  }));
}

function forkMarkTime(series: HexForkSeries): number {
  const forkTs = series.forkTs || PULSE_FORK_TS;
  const firstP = series.phex[0];
  if (firstP) return firstP.t;
  const lastE = series.ehex[series.ehex.length - 1];
  return lastE?.t ?? forkTs;
}

function openLineageChart() {
  window.location.href = TV_HEX_CHART_URL;
}

export function HexForkCandles({
  series,
  height = 200,
  logScale = false,
  focusFork = false,
  openOnClick = true,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const ehexRef = useRef<ISeriesApi<"Line"> | null>(null);
  const phexRef = useRef<ISeriesApi<"Line"> | null>(null);
  const [forkX, setForkX] = useState<number | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const chart = createChart(el, {
      autoSize: true,
      height: openOnClick ? height : el.clientHeight || height,
      layout: {
        background: { type: ColorType.Solid, color: "#000000" },
        textColor: "#9aa3b5",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.06)" },
        horzLines: { color: "rgba(255,255,255,0.06)" },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.2)" },
        horzLine: { color: "rgba(255,255,255,0.2)" },
      },
      rightPriceScale: {
        borderVisible: false,
        mode: logScale ? PriceScaleMode.Logarithmic : PriceScaleMode.Normal,
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
    });

    if (openOnClick) {
      chart.subscribeClick(() => openLineageChart());
    }

    const ehex = chart.addSeries(LineSeries, {
      color: "#ff6b9d",
      lineWidth: 2,
      priceFormat: { type: "price", precision: 8, minMove: 1e-8 },
      title: "eHEX",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    const phex = chart.addSeries(LineSeries, {
      color: "#c084fc",
      lineWidth: 2,
      priceFormat: { type: "price", precision: 8, minMove: 1e-8 },
      title: "pHEX",
      lastValueVisible: true,
      priceLineVisible: false,
    });

    chartRef.current = chart;
    ehexRef.current = ehex;
    phexRef.current = phex;

    return () => {
      chart.remove();
      chartRef.current = null;
      ehexRef.current = null;
      phexRef.current = null;
    };
  }, [height, logScale, openOnClick]);

  useEffect(() => {
    const chart = chartRef.current;
    const ehex = ehexRef.current;
    const phex = phexRef.current;
    if (!chart || !ehex || !phex || !series) return;

    ehex.setData(toLine(series.ehex));
    phex.setData(toLine(series.phex));

    const markT = forkMarkTime(series);
    const forkTs = series.forkTs || PULSE_FORK_TS;

    const placeLine = () => {
      const x = chart.timeScale().timeToCoordinate(markT as UTCTimestamp);
      setForkX(typeof x === "number" ? x : null);
    };

    if (focusFork) {
      // Bias after fork so pHEX prints are on-screen, not just the eHEX cliff
      const before = 60 * 86_400;
      const after = 180 * 86_400;
      chart.timeScale().setVisibleRange({
        from: (forkTs - before) as UTCTimestamp,
        to: (forkTs + after) as UTCTimestamp,
      });
    } else {
      chart.timeScale().fitContent();
    }

    requestAnimationFrame(() => {
      placeLine();
      requestAnimationFrame(placeLine);
    });

    const onRange = () => placeLine();
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange);
    };
  }, [series, focusFork]);

  const lastE = series?.ehex[series.ehex.length - 1];
  const firstP = series?.phex[0];
  const handoff =
    lastE && firstP
      ? `Handoff: eHEX $${lastE.c.toPrecision(3)} → gap → pHEX $${firstP.c.toPrecision(3)} (two markets)`
      : null;

  return (
    <div className={openOnClick ? "fork-chart" : "fork-chart fork-chart-full"}>
      {openOnClick ? (
        <div className="fork-legend">
          <span className="ehex" aria-hidden="true">
            eHEX
          </span>
          <span className="arrow" aria-hidden="true">
            →
          </span>
          <span className="phex" aria-hidden="true">
            pHEX
          </span>
          <span className="muted" aria-hidden="true">
            {handoff ?? "pink = Ethereum · purple = Pulse · line = fork"}
          </span>
        </div>
      ) : null}
      <div className="fork-canvas-wrap">
        <div
          ref={hostRef}
          className={
            openOnClick ? "fork-canvas fork-canvas-click" : "fork-canvas"
          }
          style={
            openOnClick
              ? { height }
              : { flex: 1, minHeight: 0, height: "100%" }
          }
          role={openOnClick ? "link" : "img"}
          tabIndex={openOnClick ? 0 : undefined}
          aria-label="Ethereum HEX until fork, then PulseChain HEX"
          title={openOnClick ? "Click to open full chart" : undefined}
          onKeyDown={
            openOnClick
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openLineageChart();
                  }
                }
              : undefined
          }
        />
        {forkX != null ? (
          <div className="fork-vline" style={{ left: forkX }} aria-hidden="true">
            <span>fork</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
