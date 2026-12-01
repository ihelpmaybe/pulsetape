/**
 * Tiny UDF for GitHub Pages — serves pre-exported bars (no CoinTrader CORS).
 * Expects window.__STATIC_UDF_BARS_URL (JSON { bars: [...] }).
 */
(function (global) {
  function StaticUdf(barsUrl) {
    this._barsUrl = barsUrl;
    this._bars = null;
  }

  StaticUdf.prototype._load = function () {
    var self = this;
    if (this._bars) return Promise.resolve(this._bars);
    return fetch(this._barsUrl, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("static udf " + r.status);
        return r.json();
      })
      .then(function (body) {
        self._bars = Array.isArray(body.bars) ? body.bars : [];
        return self._bars;
      });
  };

  StaticUdf.prototype.onReady = function (cb) {
    setTimeout(function () {
      cb({
        supported_resolutions: ["1D", "1W", "1M"],
        supports_marks: false,
        supports_timescale_marks: true,
        supports_time: true,
      });
    }, 0);
  };

  StaticUdf.prototype.searchSymbols = function (userInput, exchange, symbolType, onResult) {
    onResult([]);
  };

  StaticUdf.prototype.resolveSymbol = function (symbolName, onResolve, onError) {
    var name = String(symbolName || "HEX").toUpperCase();
    onResolve({
      name: name,
      ticker: name,
      description: name,
      type: "crypto",
      session: "24x7",
      timezone: "UTC",
      exchange: "PulseTape",
      listed_exchange: "PulseTape",
      minmov: 1,
      pricescale: 10000000000,
      has_intraday: false,
      supported_resolutions: ["1D", "1W", "1M"],
      volume_precision: 2,
      data_status: "endofday",
    });
  };

  StaticUdf.prototype.getBars = function (symbolInfo, resolution, periodParams, onResult, onError) {
    var from = periodParams.from;
    var to = periodParams.to;
    this._load()
      .then(function (all) {
        var bars = all.filter(function (b) {
          return b.t >= from && b.t <= to;
        });
        if (resolution === "1W" || resolution === "W") {
          bars = aggregate(bars, 7 * 86400);
        } else if (resolution === "1M" || resolution === "M") {
          bars = aggregate(bars, 30 * 86400);
        }
        if (!bars.length) {
          var last = all.length ? all[all.length - 1].t : undefined;
          onResult([], { noData: true, nextTime: last });
          return;
        }
        onResult(
          bars.map(function (b) {
            return {
              time: b.t * 1000,
              open: b.o,
              high: b.h,
              low: b.l,
              close: b.c,
              volume: b.v || 0,
            };
          }),
          { noData: false },
        );
      })
      .catch(function (e) {
        onError(e && e.message ? e.message : "static udf failed");
      });
  };

  StaticUdf.prototype.subscribeBars = function () {};
  StaticUdf.prototype.unsubscribeBars = function () {};

  StaticUdf.prototype.getTimescaleMarks = function (symbolInfo, from, to, onData, resolution) {
    var fork = Math.floor(Date.UTC(2023, 4, 13) / 1000);
    if (fork < from || fork > to) return onData([]);
    onData([
      {
        id: "pulse-fork",
        time: fork,
        color: "#e879f9",
        label: "F",
        tooltip: ["PulseChain fork May 13 2023"],
      },
    ]);
  };

  function aggregate(bars, bucketSec) {
    if (!bars.length) return [];
    var out = [];
    var bucket = null;
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      var key = Math.floor(b.t / bucketSec) * bucketSec;
      if (!bucket || bucket.t !== key) {
        if (bucket) out.push(bucket);
        bucket = { t: key, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 };
      } else {
        bucket.h = Math.max(bucket.h, b.h);
        bucket.l = Math.min(bucket.l, b.l);
        bucket.c = b.c;
        bucket.v += b.v || 0;
      }
    }
    if (bucket) out.push(bucket);
    return out;
  }

  global.PulseTapeStaticUdf = StaticUdf;
})(window);
