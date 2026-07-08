import { useEffect, useState } from "react";
import { api, DEMO } from "./api";
import { Banner } from "./components/Badges";
import type { MetaResponse } from "./types";
import { ChainView } from "./views/Chain";
import { DeskView } from "./views/Desk";
import { MarketView } from "./views/Market";

type View = "chain" | "market" | "desk";

const NAV: { id: View; label: string }[] = [
  { id: "chain", label: "Decision chain" },
  { id: "market", label: "Delayed market" },
  { id: "desk", label: "Paper desk" },
];

export default function App() {
  const [view, setView] = useState<View>("chain");
  const [meta, setMeta] = useState<MetaResponse | null>(null);

  useEffect(() => {
    api.meta().then(setMeta).catch(() => undefined);
  }, []);

  return (
    <div className="app">
      <nav className="sidebar">
        <div className="brand">
          <h1>Agentic-Trading-Sim</h1>
          <p>agent decision quality, audited</p>
          <span className="broker-badge badge-sim">
            {DEMO ? "DEMO · FAKE DATA" : "PAPER · DELAYED"}
          </span>
        </div>
        <div className="nav-label">views</div>
        {NAV.map((n) => (
          <button key={n.id}
                  className={`nav-item ${view === n.id ? "active" : ""}`}
                  onClick={() => setView(n.id)}>
            {n.label}
          </button>
        ))}
        <div className="nav-label">positioning</div>
        <p className="side-note">
          Permanently paper. Strategy showed no edge vs baselines; what is
          being validated is whether a stateless agent follows a written
          framework with discipline.
        </p>
      </nav>

      <main className="main">
        {meta && <Banner positioning={meta.positioning} />}
        {view === "chain" && <ChainView />}
        {view === "market" && <MarketView universe={meta?.universe ?? ["TICKER1", "TICKER2"]} />}
        {view === "desk" && <DeskView />}
      </main>
    </div>
  );
}
