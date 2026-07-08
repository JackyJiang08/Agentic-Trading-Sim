# Review sample (sanitized)

The end-of-day review the agent writes after the trading window closes. The
review session is read-only with respect to trading: it replays the journal,
grades each decision with hindsight, and may only *suggest* framework
changes — it cannot edit the framework, the config, or the code.

---

# Review YYYY-MM-DD

## Decision replay

| Time | Decision | Hindsight | Grade |
|---|---|---|---|
| 10:07 | No trade; set plan on TICKER1, wait for VWAP pullback | Correct — entering on the breakout itself would have bought the local high | right |
| 10:42 | Entered TICKER1 on pullback hold, risk-sized from stop | Entry checklist fully satisfied; sizing math verified in journal | right |
| 11:15 | Proposed TICKER2 entry, rejected by risk chain | Rejection was correct: stop distance implied risk above the per-trade cap. Should have caught this before proposing | wrong (process) |
| 13:30 | Held TICKER1, no new entries | Thesis intact; discipline held | right |
| 15:45 | Time exit on TICKER1 | Rule-based, executed on schedule | right |

## Execution quality

- One risk rejection today: the sizing check that failed is computable from
  the snapshot before calling place. Process gap, not a framework gap.
- No reconcile warnings; state matched broker positions at every session.
- All exits carried out through brackets or the close command; no manual
  stop edits.

## Suggestions for FRAMEWORK.md (suggestions only)

1. Add an explicit pre-place step to the entry checklist: compute loss-at-
   stop against the risk budget *before* proposing, so risk rejections
   become rare instead of routine.
2. The invalidation rule ("1-min close below VWAP") fired zero times in the
   last N sessions; consider whether the stop leg alone already covers it.
