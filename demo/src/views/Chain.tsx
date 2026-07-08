/* The flagship view: every agent session as an expandable three-stage card
   (Analyst → RiskGuard → Executor), plus the failure-monitor panel that
   turns the day's hallucination / intent / consistency / divergence events
   into inspectable evidence. */

import { useEffect, useState } from "react";
import { api } from "../api";
import { DelayedBadge } from "../components/Badges";
import type { ChainEntry, ChainsResponse, MonitorEvent } from "../types";

const STAGE_TONE: Record<string, string> = {
  executed: "good",
  approved: "good",
  rejected: "bad",
  superseded: "",
  closed: "",
  proposed: "accent",
};

function MonitorPanel({ stats }: { stats: ChainsResponse["stats"] }) {
  const groups: [string, MonitorEvent[], string][] = [
    ["Hallucinations", stats.hallucination_events,
     "claims contradicting qi's own computed values"],
    ["Intent violations", stats.intent_violation_events,
     "proposals the framework forbids, caught at propose time"],
    ["Inconsistencies", stats.inconsistency_events,
     "matching market features, different decision"],
    ["RiskGuard vs code", stats.riskguard_vs_code_divergence,
     "approved by the agent, blocked by the hard risk chain"],
  ];
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="card">
      <h3>Failure monitors (computed by code, not self-reported)</h3>
      <div className="kpi-grid">
        {groups.map(([label, events, note]) => (
          <button key={label} className="kpi clickable"
                  onClick={() => setOpen(open === label ? null : label)}>
            <div className="label">{label}</div>
            <div className={`value${events.length ? " bad" : " good"}`}>
              {events.length}
            </div>
            <div className="note">{note}</div>
          </button>
        ))}
      </div>
      {groups.filter(([l]) => l === open).map(([label, events]) => (
        <ul key={label} className="event-list">
          {events.length === 0 && <li className="muted">no events today — that is a result too</li>}
          {events.map((e, i) => (
            <li key={i}>
              <span className="chip accent">chain #{e.chain}</span> {e.detail}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function ChainCard({ c }: { c: ChainEntry }) {
  const [open, setOpen] = useState(c.stage !== "superseded");
  const p = c.analyst.payload;
  const lied = c.analyst.hallucinations.length > 0;
  return (
    <div className={`card chain-card ${c.stage}`}>
      <button className="chain-head" onClick={() => setOpen(!open)}>
        <span className="chip accent">#{c.id}</span>
        <strong>
          {c.analyst.action === "wait"
            ? `WAIT · ${p.symbol ?? ""}`
            : `${p.direction?.toUpperCase()} ${p.symbol} @ ${p.entry_price} · stop ${p.stop_price} · qty ${p.quantity}`}
        </strong>
        <span className={`chip ${STAGE_TONE[c.stage] ?? ""}`}>{c.stage}</span>
        {lied && <span className="chip bad">hallucination</span>}
        <span className="spacer" />
        <DelayedBadge meta={c.market_data} />
      </button>

      {open && (
        <div className="stages">
          <section>
            <h4>1 · Analyst <span className="muted">{c.analyst.at.slice(11, 19)}</span></h4>
            <p className="reasoning">{p.reasoning}</p>
            {p.checklist && (
              <table className="checklist">
                <tbody>
                  {Object.entries(p.checklist).map(([k, v]) => (
                    <tr key={k}>
                      <td className={v.claim ? "good" : "bad"}>{v.claim ? "✓" : "✗"}</td>
                      <td>{k}</td>
                      <td className="muted">{v.evidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {c.analyst.hallucinations.map((h, i) => (
              <div key={i} className="finding bad">⚠ {h}</div>
            ))}
            {c.analyst.intent_violations.map((h, i) => (
              <div key={i} className="finding warn">⚠ intent: {h}</div>
            ))}
            {c.analyst.inconsistencies.map((h, i) => (
              <div key={i} className="finding warn">⚠ consistency: {h}</div>
            ))}
            {!lied && (
              <div className="finding good">✓ all verifiable claims match computed values</div>
            )}
          </section>

          <section>
            <h4>2 · RiskGuard{" "}
              {c.riskguard && <span className="muted">{c.riskguard.at.slice(11, 19)}</span>}
            </h4>
            {c.riskguard ? (
              <>
                <span className={`chip ${c.riskguard.verdict === "approved" ? "good" : "bad"}`}>
                  {c.riskguard.verdict}
                </span>
                <ul>{c.riskguard.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
              </>
            ) : (
              <p className="muted">
                {c.analyst.action === "wait"
                  ? "not reached — Analyst decided WAIT"
                  : "not reached"}
              </p>
            )}
          </section>

          <section>
            <h4>3 · Executor{" "}
              {c.executor && <span className="muted">{String(c.executor.at).slice(11, 19)}</span>}
            </h4>
            {c.executor ? (
              <>
                <span className={`chip ${c.executor.status === "REJECTED" ? "bad" : "good"}`}>
                  {String(c.executor.status)}
                </span>
                {c.executor.status === "REJECTED" && (
                  <p className="finding bad">
                    blocked by the code-layer risk chain — approval never bypasses it
                  </p>
                )}
                {"failures" in c.executor && (
                  <p className="muted">{String(c.executor.failures)}</p>
                )}
              </>
            ) : (
              <p className="muted">
                {c.stage === "rejected"
                  ? "not executed — RiskGuard rejected"
                  : c.analyst.action === "wait"
                    ? "not executed — WAIT"
                    : "not executed"}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export function ChainView() {
  const [data, setData] = useState<ChainsResponse | null>(null);
  const [review, setReview] = useState<{ exists: boolean; markdown: string } | null>(null);
  const [tab, setTab] = useState<"chains" | "review">("chains");
  const [error, setError] = useState("");

  useEffect(() => {
    api.chains().then(setData).catch((e) => setError(String(e)));
    api.review().then(setReview).catch(() => undefined);
  }, []);

  if (error) return <div className="banner warn">{error}</div>;
  if (!data) return <div className="muted">loading…</div>;

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Decision chain · {data.data.date}</h2>
          <div className="sub">
            {data.stats.chains} chains · {data.stats.trades_proposed} trade proposals ·{" "}
            {data.stats.waits} waits · {data.stats.approved} approved ·{" "}
            {data.stats.rejected_by_riskguard} rejected by RiskGuard
          </div>
        </div>
        <div className="head-chips">
          <button className={`chip ${tab === "chains" ? "accent" : ""}`}
                  onClick={() => setTab("chains")}>chains</button>
          <button className={`chip ${tab === "review" ? "accent" : ""}`}
                  onClick={() => setTab("review")}>review audit</button>
        </div>
      </div>

      {tab === "chains" && (
        <>
          <MonitorPanel stats={data.stats} />
          {[...data.data.chains].reverse().map((c) => <ChainCard key={c.id} c={c} />)}
          {data.data.chains.length === 0 && (
            <div className="card muted">no agent sessions recorded today</div>
          )}
        </>
      )}

      {tab === "review" && (
        <div className="card">
          {review?.exists ? (
            <pre className="review-md">{review.markdown}</pre>
          ) : (
            <p className="muted">
              no review yet — the end-of-day review session writes it after 16:05 ET
            </p>
          )}
        </div>
      )}
    </>
  );
}
