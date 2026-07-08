# Safety model

The experiment layer hands an LLM agent real execution ability, so the
safety model assumes the agent will eventually do something wrong and makes
the blast radius of "wrong" small in code, not in prompt. Prompts instruct;
code enforces.

## 1. Paper-only, welded shut

The account mode is pinned to `paper` in configuration the agent cannot
write, and every CLI command aborts unless both the account mode **and** the
broker port match the paper environment. Pointing the system at a live
account is not a flag flip — the code path does not exist. This is the
load-bearing guarantee that makes full automation acceptable at all.

## 2. Risk limits enforced in code

The agent acts only through a CLI whose risk chain runs before any order:

- daily-loss circuit breaker: beyond a fixed percentage of reference equity,
  the day halts — close-only, cadence forced down
- per-trade risk cap (loss-at-stop) as a percentage of reference equity
- maximum concurrent positions; no averaging down, no adding to a position
- per-order notional cap; universe whitelist; minimum price floor
- mandatory bracket: every entry carries its stop atomically in one
  submission; stops can be tightened, never widened or cancelled

A failing check never mutates the order and never proposes a "fixed"
version — a rejection is final, journaled, and the framework instructs the
agent to treat it as information, not an obstacle to route around. The
specific threshold values are private; the mechanism is the point.

Risk is computed against a configured **reference equity** mirroring the
real account size, not the paper account's fake seven-figure balance — so
paper behavior matches what real-money behavior would be.

## 3. Cron gate and time discipline

A one-line cron entry fires a scheduler tick every minute; the tick — not
the agent — decides whether a session runs:

- market-hours window in the **exchange timezone** (host timezone is
  irrelevant), weekends and exchange holidays excluded
- tiered wake-up cadence (slow / watch / active); the agent may request a
  tier by name, but the numeric intervals live in config it cannot write
- hard daily session budget, after which trading sessions stop and a human
  is notified — the end-of-day review session is exempt and guaranteed
- halt state and gateway health checks, with throttled notifications instead
  of a journal full of connection errors

## 4. Stateless agent, persistent audited state

Each session starts with no memory, reads the written trading framework and
the persisted state (positions, plan, tick state, halt), acts, journals, and
exits. Consequences:

- every decision is auditable against exactly the information the session
  had
- a corrupted or manipulated conversation cannot leak into the next session
- state transitions happen only through the CLI, which validates them

## 5. Agent permissions: deny-list at the harness level

The agent's tool permissions allow running the CLI and writing to the
journal, review, and plan files — and explicitly deny editing the risk code,
the scheduler, all configuration, the framework and runbook, the crontab,
and any git or network operations. The agent cannot relax its own fences.

## 6. Human escalation points

Humans get notified (not polled): circuit-breaker halts, session-budget
exhaustion, gateway unreachability, and a missing end-of-day review each
push a notification. The production layer goes further: every order requires
an explicit human Confirm click before reaching the broker.

## Design summary

| Threat | Defense | Enforced by |
|---|---|---|
| Agent trades live money | paper mode + port welded in code | CLI startup check |
| Runaway losses | daily-loss circuit breaker → halt | risk chain |
| Oversizing | per-trade risk, notional, position caps | risk chain |
| Naked exposure | atomic bracket orders, stops never widen | CLI order builder |
| Prompt drift / jailbreak | stateless sessions + code-level fences | scheduler + CLI |
| Self-modification | permission deny-list on code/config/cron | agent harness |
| Silent failure | throttled notifications, guaranteed EOD review | scheduler |
