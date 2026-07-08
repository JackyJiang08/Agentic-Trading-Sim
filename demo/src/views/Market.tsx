/* The world as the agent sees it: delayed minute bars, session VWAP, the
   opening-range band, and the agent's own order/close markers. The DELAYED
   badge never leaves the screen. */

import { useEffect, useState } from "react";
import { api } from "../api";
import { DelayedBadge } from "../components/Badges";
import { PriceChart } from "../components/PriceChart";
import type { MarketResponse } from "../types";

export function MarketView({ universe }: { universe: string[] }) {
  const [symbol, setSymbol] = useState(universe[0] ?? "TICKER1");
  const [data, setData] = useState<MarketResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    setError("");
    api.market(symbol).then(setData).catch((e) => setError(String(e)));
  }, [symbol]);

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Delayed market · what the agent saw</h2>
          <div className="sub">
            VWAP and the opening-range band are the exact inputs to the
            Analyst's checklist — rendered from the same delayed pipeline.
          </div>
        </div>
        <div className="head-chips">
          {universe.map((s) => (
            <button key={s} className={`chip ${s === symbol ? "accent" : ""}`}
                    onClick={() => setSymbol(s)}>{s}</button>
          ))}
        </div>
      </div>

      {error && <div className="banner warn">{error}</div>}
      {!data && !error && <div className="muted">loading delayed bars…</div>}
      {data && (
        <div className="card">
          <div className="chart-head">
            <h3>{data.symbol} · 1-min session</h3>
            <DelayedBadge meta={data.meta} stale={data.stale} />
          </div>
          <PriceChart bars={data.bars} orHigh={data.or_high} orLow={data.or_low}
                      markers={data.markers} />
          <p className="muted">
            data timestamp {data.meta.data_timestamp ?? "n/a"} · fetched{" "}
            {data.meta.fetch_timestamp ?? "n/a"} · opening range{" "}
            {data.or_low ?? "–"} → {data.or_high ?? "–"}
          </p>
        </div>
      )}
    </>
  );
}
