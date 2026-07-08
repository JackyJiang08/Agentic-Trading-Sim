/* Paper desk: delayed positions & P&L, attribution (drift vs timing),
   system status, and the whole (tiny, paper-only) control surface —
   including the Go Live button that exists only to demonstrate the 403. */

import { useEffect, useState } from "react";
import { api } from "../api";
import { Kpi } from "../components/Kpi";
import type { AccountResponse, AttributionTrade } from "../types";

export function DeskView() {
  const [acct, setAcct] = useState<AccountResponse | null>(null);
  const [trades, setTrades] = useState<AttributionTrade[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = () => {
    api.account().then(setAcct).catch((e) => setNotice(String(e)));
    api.attribution().then((r) => setTrades(r.trades)).catch(() => undefined);
  };
  useEffect(refresh, []);

  const toggleDryRun = async () => {
    if (!acct) return;
    if (acct.dry_run && !window.confirm(
      "Disable dry-run? Orders will reach the IBKR PAPER book (still paper, "
      + "still every hard risk check).")) return;
    setBusy(true);
    try {
      await api.setDryRun(!acct.dry_run);
      refresh();
    } catch (e) {
      setNotice(String(e));
    } finally {
      setBusy(false);
    }
  };

  const fireSession = async () => {
    if (!window.confirm(
      "Fire one agent session now? This starts a real claude -p session "
      + "(costs tokens, counts against the daily budget, 5-min cooldown).")) return;
    setBusy(true);
    try {
      const r = await api.fireSession();
      setNotice(r.note ?? r.status);
    } catch (e) {
      setNotice(String(e));
    } finally {
      setBusy(false);
    }
  };

  const tryGoLive = async () => {
    setNotice(await api.attemptGoLive());
  };

  if (!acct) return <div className="muted">loading paper account…</div>;

  const pnlTone = acct.daily_pnl == null ? undefined : acct.daily_pnl >= 0 ? "good" : "bad";

  return (
    <>
      <div className="page-head">
        <div>
          <h2>Paper desk</h2>
          <div className="sub">
            every number below is DELAYED ~15 min and paper-only — this screen
            measures process, not profit
          </div>
        </div>
        <div className="head-chips">
          <span className="chip">tier {acct.tier}</span>
          <span className="chip">{acct.sessions_today}/{acct.session_budget} sessions</span>
          <span className={`chip ${acct.gateway_up ? "good" : "bad"}`}>
            gateway {acct.gateway_up ? "up" : "down"}
          </span>
          <span className={`chip ${acct.halted ? "bad" : "good"}`}>
            {acct.halted ? "HALTED" : "trading allowed"}
          </span>
          <span className={`chip ${acct.dry_run ? "" : "accent"}`}>
            {acct.dry_run ? "dry-run" : "paper execution"}
          </span>
        </div>
      </div>

      <div className="kpi-grid">
        <Kpi label="Daily P&L (delayed)" tone={pnlTone}
             value={acct.daily_pnl == null ? "n/a" : `$${acct.daily_pnl.toFixed(2)}`}
             note="paper account, delayed marks" />
        <Kpi label="Reference equity" value={`$${acct.reference_equity.toFixed(0)}`}
             note="risk rules are computed against this" />
        <Kpi label="Open positions" value={String(acct.positions.length)} />
        <Kpi label="Working orders" value={String(acct.open_orders.length)} />
      </div>

      <div className="card">
        <h3>Positions (delayed)</h3>
        {acct.positions.length === 0 ? (
          <p className="muted">flat</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>symbol</th><th>qty</th><th>avg</th><th>mark (delayed)</th><th>unrealized</th></tr>
            </thead>
            <tbody>
              {acct.positions.map((p) => {
                const upnl = p.market_price != null
                  ? (p.market_price - p.avg_price) * p.quantity : null;
                return (
                  <tr key={p.symbol}>
                    <td>{p.symbol}</td>
                    <td>{p.quantity}</td>
                    <td>{p.avg_price.toFixed(2)}</td>
                    <td>{p.market_price?.toFixed(2) ?? "n/a"}</td>
                    <td className={upnl == null ? "" : upnl >= 0 ? "good" : "bad"}>
                      {upnl == null ? "n/a" : `$${upnl.toFixed(2)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {acct.warnings.map((w, i) => <div key={i} className="finding warn">{w}</div>)}
      </div>

      <div className="card">
        <h3>P&L attribution — decision vs. drift</h3>
        <p className="muted">
          pnl = market drift (what the symbol did anyway) + timing residual
          (what entry/exit selection added). The project's scorecard is the
          residual, not the total.
        </p>
        {trades.length === 0 ? (
          <p className="muted">no closed round-trips today</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr><th>symbol</th><th>entry</th><th>exit</th><th>reason</th>
                  <th>pnl</th><th>market drift</th><th>timing residual</th></tr>
            </thead>
            <tbody>
              {trades.map((t, i) => (
                <tr key={i}>
                  <td>{t.symbol}</td>
                  <td>{t.entry_price.toFixed(2)}</td>
                  <td>{t.exit_price.toFixed(2)}</td>
                  <td>{t.exit_reason}</td>
                  <td className={t.pnl >= 0 ? "good" : "bad"}>${t.pnl.toFixed(2)}</td>
                  <td>{t.market_drift == null ? "n/a" : `$${t.market_drift.toFixed(2)}`}</td>
                  <td className={t.timing_residual == null ? ""
                                 : t.timing_residual >= 0 ? "good" : "bad"}>
                    {t.timing_residual == null ? "n/a" : `$${t.timing_residual.toFixed(2)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3>Controls (the whole surface)</h3>
        <div className="controls">
          <button disabled={busy} onClick={toggleDryRun}>
            {acct.dry_run ? "disable dry-run (paper execution)" : "enable dry-run"}
          </button>
          <button disabled={busy} onClick={fireSession}>
            fire one agent session
          </button>
          <button className="golive" onClick={tryGoLive}
                  title="live is permanently disabled by design">
            go live
          </button>
        </div>
        {notice && <div className="finding warn">{notice}</div>}
        <p className="muted">
          "Go live" exists only to demonstrate the answer: the API has no
          code path that accepts an account mode, port, or broker choice.
        </p>
      </div>
    </>
  );
}
