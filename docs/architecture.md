# Architecture

Three private repositories form a pipeline ordered by a single design
gradient: **the more real the money, the less automation.** Research is fully
automated and touches no money; production trades daily with a human
confirming every order; the agent experiment is fully automated and therefore
locked to a paper account permanently.

## Layer map

| Layer | Repo (private) | Data | Automation | Money |
|---|---|---|---|---|
| Research | `Quant-Backtest` | offline historical | fully automated sweeps | none |
| Production | `Quant-Interface` | daily bars | decision automated, execution human-confirmed | real (daily frequency) |
| Experiment | `Quant-Intraday-Agents` | real-time (delayed) | fully agent-automated | paper only, by construction |

## Research layer — Quant-Backtest

Holds experiment definitions, results, and conclusions; the engine code lives
in the production repo so research noise never lands in production history.

```
experiments/   sweep definitions (parameter grid + walk-forward segments, YAML)
results/       leaderboard CSVs, one per sweep
FINDINGS.md    conclusions and the currently promoted configuration
```

A sweep expands a parameter grid into full backtests via the production
engine's sweep runner. Every configuration is scored on the full period and
on walk-forward segments spanning distinct regimes; ranking is by
worst-segment performance (see [methodology.md](methodology.md)). The single
winning configuration is promoted into the production strategy config with
its evidence trail.

## Production layer — Quant-Interface

The daily-frequency main system, and the shared library the other two layers
import (`quantinterface`). Every seam is an abstract base class:

```
                 StrategyConfig (YAML)
                          │
  DataProvider ──► Factor[] ──► CompositeScorer ──► Strategy ──► TierDecision
  (daily bars,      (trend,        weighted sum       (tier state machine:
   parquet cache)    momentum,      in [-1, +1]        asymmetric hysteresis,
                     volatility,                       crash exit, anti-V
                     volume, ATH)                      event window)
                          │
        ┌─────────────────┼──────────────────────┐
        ▼                 ▼                      ▼
   Backtester        SweepRunner         DailyDecisionEngine
   (costs, slippage, (grid + walk-       (order diff vs account,
    metrics)          forward)            RiskCheck[] chain, journal)
                                                 │
                                        Notifier (push) ──► human review
                                                 │       Confirm / Reject
                                        Broker (ABC) ──► PaperBroker
                                                         IBKRBroker (Gateway)
```

Key property: **backtest and live decisions share one code path.** The
strategy is a deterministic replay over full history, so the behavior that
was validated offline is byte-for-byte the behavior that runs daily.

Shared library surface used by the experiment layer: the type layer
(orders/sides), the risk-verdict chain pattern, the broker abstraction (the
intraday broker extends the production IBKR broker), the data provider, and
notifications.

## Experiment layer — Quant-Intraday-Agents

An out-of-sample forward test of LLM-agent intraday decision quality:

```
cron (one line, every minute)
  └─ scheduler tick        gate: exchange-timezone market window, tiered
                           cadence, daily session budget, halt state,
                           gateway health
       └─ agent session    stateless LLM session, decides against a written
                           trading framework
            └─ qi CLI      snapshot / place / close / plan / journal —
                           every hard risk limit enforced here, in code
                 └─ IB Gateway   paper account
```

State (positions, plan, tick state, halt) lives in JSON files; decisions in a
daily markdown journal; each day ends with a guaranteed review session. The
agent has no memory between sessions — every session reconstructs context
from persisted state, which makes each decision auditable against exactly the
information it had.

## Where the boundaries are

The public/private boundary follows the money: architecture, safety design,
and methodology are public (this repo); parameter values, sweep results, risk
thresholds, account configuration, and raw journals are private.
