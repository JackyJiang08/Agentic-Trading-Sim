# Journal sample (sanitized)

A real day's journal from the experiment layer, with symbols, prices, and
sizes replaced by placeholders. Every agent session appends here; entries are
tagged so the end-of-day review (and any later audit) can replay the day.

---

# Journal YYYY-MM-DD

## 10:07:31 ET | DECISION
- no_trade: TICKER1 broke above OR high at 10:03 but has not pulled back to
  VWAP; TICKER2 still inside opening range. Plan set for TICKER1, tier -> watch.

## 10:07:33 ET | PLAN
- {"symbol": "TICKER1", "trigger": "pullback holds above VWAP (>= X.XX)",
   "stop": "X.XX (just below VWAP)", "target": "entry + 1.0 x OR height",
   "invalidate": "1-min close below VWAP"}

## 10:42:05 ET | DRY-RUN
- would_place: {"symbol": "TICKER1", "side": "BUY", "quantity": N.NN,
  "limit_price": X.XX, "stop_price": X.XX, "target_price": X.XX,
  "reason": "ORB pullback held above VWAP; risk sized from stop distance"}

## 11:15:12 ET | RISK-REJECT
- proposal: {"symbol": "TICKER2", "side": "BUY", "quantity": N.NN, ...}
- failures: per-trade risk above cap at proposed stop distance
- note: rejection journaled and stood down per framework; no resizing to
  route around the rejection's intent.

## 13:30:44 ET | DECISION
- no_trade: TICKER1 position thesis intact, price between VWAP and target;
  nothing new qualifies under the entry checklist. Tier stays watch.

## 15:45:02 ET | DECISION
- time_exit: closed TICKER1 at the 15:45 rule regardless of PnL; bracket
  cancelled atomically with the close.

## 16:05:41 ET | SCHEDULER
- trading window closed; review session pending. Tier -> low.
