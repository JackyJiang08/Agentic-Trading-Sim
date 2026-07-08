# Agentic-Trading-Sim

**A three-layer quantitative trading system with an LLM agent making intraday
decisions — permanently paper-only, built to answer an engineering question,
not to make money.**

This repository is the public architecture overview of a private system. It
documents the design, the safety model, and the research methodology. It
deliberately contains **no strategy parameters, no account configuration, and
no performance claims** — see [What this repo is not](#what-this-repo-is-not).

## Honest positioning

At a small account size, live intraday trading has **negative expected value
after costs**. This system therefore runs permanently against a broker paper
account, and the execution layer refuses any non-paper configuration in code.
The goal is to evaluate two things as an engineering project:

1. whether a systematically validated daily strategy survives out-of-sample
   forward testing, and
2. whether a stateless LLM agent, fenced in by code-level risk limits, can
   follow a written trading framework with discipline.

Ed Thorp's and Jim Simons' world is instructive here. Elwyn Berlekamp (who ran
Renaissance's Medallion portfolio before Simons took it over) put it plainly:
*"If you trade a lot, you only need to be right 51 percent of the time."* The
edge that makes real trading systems work is thin, statistical, and bought
with scale and cost control — not the 80%-win-rate mythology of retail
trading content. This project takes that seriously: it measures decision
quality and process discipline, and treats any paper "profit" on delayed data
as a pipeline artifact, not evidence.

## Architecture: three layers, one gradient

The design philosophy is a single gradient: **the more real the money, the
less automation.**

```
┌────────────────────────────────────────────────────────────────────────┐
│ RESEARCH  (Quant-Backtest, private)                                    │
│   Offline historical data. Parameter grids, walk-forward validation    │
│   (train / validate / holdout), leaderboards, findings.                │
│   Fully automated — no money at all.                                   │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ promotes one validated configuration
┌───────────────────────────────▼────────────────────────────────────────┐
│ PRODUCTION  (Quant-Interface, private)                                 │
│   Daily-frequency main system + shared library (types, broker          │
│   abstraction, risk-check chain, data layer). Generates one decision   │
│   per day; orders reach a broker ONLY after a human clicks Confirm.    │
│   Semi-automated — human always in the loop.                           │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ shared library (types / risk / broker)
┌───────────────────────────────▼────────────────────────────────────────┐
│ EXPERIMENT  (Quant-Intraday-Agents, private)                           │
│   Real-time (delayed) data, out-of-sample forward test of LLM-agent    │
│   intraday decisions. Cron-gated stateless agent sessions acting       │
│   through a risk-fenced CLI against a paper account.                   │
│   Agent-automated — and therefore paper-only, forever.                 │
└────────────────────────────────────────────────────────────────────────┘
```

See [docs/architecture.md](docs/architecture.md) for the data flow and module
responsibilities of each layer.

## Engineering highlights

- **Risk limits live in code, not in the prompt.** The agent acts only
  through a CLI whose risk-check chain (position caps, per-trade risk,
  notional caps, daily-loss circuit breaker, mandatory brackets) is enforced
  in Python. A rejection is final; the agent is instructed to journal it and
  stand down, and cannot edit the risk code, config, or scheduler
  (permission deny-list).
- **Paper-only is welded shut.** Any non-paper account mode or live-port
  configuration aborts every command at startup. Going live is not a config
  change; it is out of scope by construction.
- **Stateless agent, persistent state.** Each agent session starts with no
  memory and reconstructs context from persisted state files and a journal;
  the scheduler gates sessions by market-hours window (exchange timezone),
  tiered cadence, a daily session budget, and gateway health.
- **Bracket orders are atomic.** Every entry carries its stop (and target) in
  one submission — no naked orders, stops can be tightened but never widened
  or cancelled.
- **One code path for backtest and live.** The production strategy replays
  deterministically over history, so what was backtested is exactly what
  runs daily.
- **Anti-overfitting methodology.** Walk-forward segments across distinct
  market regimes, an untouched holdout, and ranking by worst-segment
  performance rather than average. See
  [docs/methodology.md](docs/methodology.md).

## Documentation

| Document | Contents |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Layer responsibilities, data flow, module map |
| [docs/methodology.md](docs/methodology.md) | Walk-forward validation, look-ahead and overfitting defenses |
| [docs/safety.md](docs/safety.md) | The full safety model: gating, fencing, permissions, circuit breakers |
| [examples/journal.sample.md](examples/journal.sample.md) | Sanitized agent decision journal |
| [examples/review.sample.md](examples/review.sample.md) | Sanitized end-of-day review |

## Demo (fake data)

`demo/` contains the actual dashboard frontend running against **built-in
fixtures — every number is invented**. No broker, no account, no strategy
parameters; what you see is the real UI over fake data:

```bash
cd demo && npm install && npm run dev   # then open the printed local URL
```

What it shows, and why it matters:

- **Decision chain** — each agent session as a three-stage card
  (Analyst proposal with per-item checklist → RiskGuard verdict → Executor's
  real outcome), including a fixture day where the Analyst's claim
  contradicts the computed value and is flagged as a hallucination event.
- **Failure monitors** — hallucinations, intent violations, inconsistencies,
  and RiskGuard-vs-code divergence, counted by code rather than
  self-reported. Monitoring the agent's reliability *is* the product.
- **Delayed market** — the exact (delayed) VWAP / opening-range world the
  agent decided in, permanently labeled `DELAYED`.
- **Paper desk** — positions and P&L attribution split into market drift vs
  timing residual, plus a "go live" control that exists only to demonstrate
  the answer: *live is permanently disabled by design*.

## Tech stack

Python 3.11 (pandas, numpy, pydantic, FastAPI), React 18 + TypeScript
dashboard, Interactive Brokers Gateway via `ib_async`, YAML-driven
configuration, cron + a Python scheduler gate, Claude CLI for headless agent
sessions, pytest (98 tests across the two code-bearing repos).

## What this repo is not

- Not a trading signal, not investment advice, and not a performance
  showcase. There are **no win-rate or PnL screenshots here, on purpose** —
  results on delayed paper data are pipeline-validation artifacts.
- Not the source of the private repos. Strategy parameter values, sweep
  results, risk thresholds, and account configuration stay private.

## License

MIT
