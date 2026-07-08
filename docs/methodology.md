# Research methodology

How the research layer selects a configuration without fooling itself. The
methods are public; the resulting parameter values are not.

## Walk-forward validation

Every configuration in a sweep is scored on the full period **and** on
walk-forward segments chosen to span structurally different market regimes —
a low-rate bull market with sharp shocks, a bear market plus its recovery,
and a recent **holdout that stays untouched until the final check**. The
holdout is looked at once, after the configuration has already been chosen on
train + validate evidence; it functions as the test set, not as a tuning
surface.

## Ranking: worst segment, not average

Configurations are ranked by their **minimum segment Sharpe** — survival in
the worst regime beats brilliance on the average. A parameter set that shines
in the bull segment but collapses in the bear segment loses to one that is
merely adequate everywhere. This single choice removes most of the incentive
to overfit to the dominant regime in the sample.

## Look-ahead defenses

- **One code path.** Backtest and daily production decisions run the same
  deterministic strategy replay; there is no separate "backtest version" that
  could accidentally peek ahead.
- Factors consume only data available at decision time; the decision for day
  *T* is computed from bars up to and including *T*'s close and executed
  after it, with costs and slippage modeled in the backtester.
- Sweep definitions and leaderboards live in a separate research repo, so a
  promoted configuration carries its full evidence trail (which grid, which
  segments, which rank) rather than an untraceable "it worked when I tried
  it".

## Overfitting hygiene

- Grids ask **mechanism questions** ("does a longer trend window earn its
  slower reaction?"), not "which of 10,000 combinations is best". Sweeps stay
  small enough that every row can be read by a human.
- A parameter only changes from its default when the evidence for the change
  is consistent across segments; ties go to the simpler or more conservative
  value.
- Findings are written down with the losing alternatives and the margins, so
  a future re-run can detect regime drift instead of silently re-tuning.

## The forward-test layer

The experiment layer exists because backtests — however carefully validated —
are still in-sample in the broad sense: the researcher saw the data. Running
the agent on live (delayed) data against a paper account is the out-of-sample
continuation: it tests both the strategy's assumptions and the agent's
decision discipline on data nobody has seen.

While the system runs on **delayed** market data (no real-time
subscription), all fills and statistics are pipeline-validation artifacts and
are never treated as evidence of strategy effectiveness. That disclaimer is
written into the framework the agent reads at every session.
