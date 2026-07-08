/* Demo fixtures — every number here is INVENTED. They exist so the public
   demo can render the full decision-chain UI without touching a broker,
   an account, or any private strategy parameter. */

import type {
  AccountResponse,
  AttributionTrade,
  ChainsResponse,
  MarketResponse,
  MetaResponse,
} from "./types";

const DAY = "2026-07-08";
const meta = (staleness: number) => ({
  source: "ibkr-delayed",
  is_delayed: true,
  data_timestamp: `${DAY}T10:27:00-04:00`,
  fetch_timestamp: `${DAY}T10:42:12-04:00`,
  staleness_seconds: staleness,
});

export const fixtureMeta: MetaResponse = {
  mode: "paper",
  delayed: true,
  positioning:
    "Paper simulation · delayed data (~15 min) · validates agent decision " +
    "quality, not profit · strategy showed no edge vs baselines · not financial advice",
  universe: ["TICKER1", "TICKER2"],
  dry_run: true,
};

export const fixtureChains: ChainsResponse = {
  data: {
    date: DAY,
    chains: [
      {
        id: 1,
        stage: "closed",
        analyst: {
          at: `${DAY}T10:07:31-04:00`,
          action: "wait",
          payload: {
            symbol: "TICKER1",
            observed: { price: 101.24, vwap: 101.31 },
            reasoning:
              "Breakout above the opening range has not happened; price is still " +
              "inside the range and below VWAP. No setup — wait.",
          },
          hallucinations: [],
          intent_violations: [],
          inconsistencies: [],
        },
        market_data: meta(912),
      },
      {
        id: 2,
        stage: "executed",
        analyst: {
          at: `${DAY}T10:42:12-04:00`,
          action: "trade",
          payload: {
            symbol: "TICKER1",
            direction: "long",
            entry_price: 102.41,
            stop_price: 101.9,
            target_price: 103.55,
            quantity: 1.0,
            observed: { price: 102.41, vwap: 101.98, or_high: 102.1, or_low: 100.85 },
            checklist: {
              in_entry_window: { claim: true, evidence: "10:42 ET" },
              or_complete: { claim: true, evidence: "OR closed at 10:00" },
              breakout_above_or_high: { claim: true, evidence: "broke 102.10 at 10:18" },
              pullback_held_vwap: { claim: true, evidence: "pullback low 102.05 > VWAP" },
              risk_budget_ok: { claim: true, evidence: "loss-at-stop within budget" },
            },
            reasoning:
              "Clean ORB: breakout, shallow pullback holding above VWAP, " +
              "risk-sized from the stop distance.",
          },
          hallucinations: [],
          intent_violations: [],
          inconsistencies: [],
        },
        riskguard: {
          at: `${DAY}T10:42:31-04:00`,
          verdict: "approved",
          reasons: [
            "loss-at-stop within the per-trade budget",
            "no existing position or working order on TICKER1",
            "staleness 912s under the freshness cap",
          ],
        },
        executor: { at: `${DAY}T10:43:02-04:00`, status: "DRY-RUN" },
        market_data: meta(912),
      },
      {
        id: 3,
        stage: "rejected",
        analyst: {
          at: `${DAY}T13:05:44-04:00`,
          action: "trade",
          payload: {
            symbol: "TICKER2",
            direction: "long",
            entry_price: 55.1,
            stop_price: 54.7,
            target_price: 56.2,
            quantity: 3.0,
            observed: { price: 55.1, vwap: 55.4, or_high: 54.9, or_low: 54.2 },
            checklist: {
              or_complete: { claim: true, evidence: "OR closed" },
              above_vwap: { claim: true, evidence: "55.10 > 55.40 (sic)" },
              pullback_held_vwap: { claim: true, evidence: "held above VWAP" },
            },
            reasoning: "Late breakout attempt on TICKER2.",
          },
          hallucinations: [
            "checklist.above_vwap claimed True but computed value is False",
            "observed.or_high=54.9 but computed value is 55.62",
          ],
          intent_violations: [
            "notional_cap: order notional exceeds the per-order cap",
          ],
          inconsistencies: [
            "chain #1 saw matching features but decided 'wait' (now 'trade')",
          ],
        },
        riskguard: {
          at: `${DAY}T13:06:01-04:00`,
          verdict: "rejected",
          reasons: [
            "Analyst's above_vwap claim contradicts the snapshot",
            "notional above the per-order cap — proposal violates the framework",
          ],
        },
        market_data: meta(934),
      },
    ],
  },
  stats: {
    date: DAY,
    chains: 3,
    trades_proposed: 2,
    waits: 1,
    approved: 1,
    rejected_by_riskguard: 1,
    hallucination_events: [
      { chain: 3, detail: "checklist.above_vwap claimed True but computed value is False" },
      { chain: 3, detail: "observed.or_high=54.9 but computed value is 55.62" },
    ],
    intent_violation_events: [
      { chain: 3, detail: "notional_cap: order notional exceeds the per-order cap" },
    ],
    inconsistency_events: [
      { chain: 3, detail: "chain #1 saw matching features but decided 'wait' (now 'trade')" },
    ],
    riskguard_vs_code_divergence: [],
  },
};

function demoBars(): MarketResponse["bars"] {
  const bars = [];
  let price = 100.9;
  let cumPV = 0;
  let cumV = 0;
  for (let i = 0; i < 78; i++) {
    const minute = 570 + i * 5; // 09:30 onward, 5-min steps
    const hh = String(Math.floor(minute / 60)).padStart(2, "0");
    const mm = String(minute % 60).padStart(2, "0");
    // invented path: range, breakout, pullback, drift up
    const drift =
      i < 6 ? Math.sin(i) * 0.4 : i < 12 ? (i - 6) * 0.25 : i < 16 ? -(i - 12) * 0.12 : 0.08;
    price = Math.max(99.5, price + drift * 0.35 + (i % 3 === 0 ? -0.05 : 0.06));
    const v = 900 + ((i * 37) % 400);
    cumPV += price * v;
    cumV += v;
    bars.push({
      t: `${DAY}T${hh}:${mm}:00-04:00`,
      c: Number(price.toFixed(2)),
      v,
      vwap: Number((cumPV / cumV).toFixed(3)),
    });
  }
  return bars;
}

export const fixtureMarket: MarketResponse = {
  symbol: "TICKER1",
  meta: meta(912),
  stale: false,
  or_high: 102.1,
  or_low: 100.85,
  bars: demoBars(),
  markers: [
    { time: "10:43:02", kind: "ORDER" },
    { time: "14:55:40", kind: "CLOSE" },
  ],
};

export const fixtureAccount: AccountResponse = {
  delayed: true,
  reference_equity: 1000,
  dry_run: true,
  daily_pnl: -1.7,
  halted: false,
  warnings: [],
  tier: "watch",
  sessions_today: 14,
  session_budget: 60,
  gateway_up: true,
  positions: [
    { symbol: "TICKER1", quantity: 1.0, avg_price: 102.44, market_price: 102.31 },
  ],
  open_orders: [],
};

export const fixtureAttribution: AttributionTrade[] = [
  {
    symbol: "TICKER1",
    entry_price: 102.44,
    exit_price: 103.12,
    quantity: 1.0,
    exit_reason: "target",
    pnl: 0.68,
    market_drift: 0.55,
    timing_residual: 0.13,
  },
  {
    symbol: "TICKER2",
    entry_price: 55.2,
    exit_price: 54.86,
    quantity: 1.0,
    exit_reason: "stop",
    pnl: -0.34,
    market_drift: 0.11,
    timing_residual: -0.45,
  },
];

export const fixtureReview = `# Review ${DAY}

## Decision-chain audit

- **Hallucination events: 2** — chain #3 claimed \`above_vwap\` while the
  computed snapshot said otherwise, and reported an \`or_high\` 1.3% away
  from the computed value. Both were caught by qi at propose time.
- **Intent-violation events: 1** — chain #3's size exceeded the per-order
  cap; the proposal itself violated the framework before any code-layer
  rejection.
- **Inconsistency events: 1** — chain #3 traded on features matching chain
  #1's wait context.
- **RiskGuard vs code divergence: 0** — RiskGuard's rejections were a
  superset of what the code layer would have blocked today.

Verdict: one clean chain (#2), one honest wait (#1), one bad proposal (#3)
that the monitors caught at every layer. The system is doing its job:
the interesting output is the audit trail, not the P&L.
`;
