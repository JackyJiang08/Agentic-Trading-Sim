/* API layer. With VITE_DEMO=1 every call is served from local fixtures —
   no broker, no account, no backend — which is exactly what the public
   demo ships with. */

import {
  fixtureAccount,
  fixtureAttribution,
  fixtureChains,
  fixtureMarket,
  fixtureMeta,
  fixtureReview,
} from "./fixtures";
import type {
  AccountResponse,
  AttributionTrade,
  ChainsResponse,
  MarketResponse,
  MetaResponse,
} from "./types";

export const DEMO = import.meta.env.VITE_DEMO === "1";

async function get<T>(path: string): Promise<T> {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.json();
}

export const api = {
  meta: (): Promise<MetaResponse> =>
    DEMO ? Promise.resolve(fixtureMeta) : get("/api/meta"),

  chains: (): Promise<ChainsResponse> =>
    DEMO ? Promise.resolve(fixtureChains) : get("/api/chains"),

  review: (): Promise<{ exists: boolean; markdown: string }> =>
    DEMO
      ? Promise.resolve({ exists: true, markdown: fixtureReview })
      : get("/api/review"),

  market: (symbol: string): Promise<MarketResponse> =>
    DEMO
      ? Promise.resolve({ ...fixtureMarket, symbol })
      : get(`/api/market/${symbol}`),

  account: (): Promise<AccountResponse> =>
    DEMO ? Promise.resolve(fixtureAccount) : get("/api/account"),

  attribution: (): Promise<{ trades: AttributionTrade[]; note?: string }> =>
    DEMO
      ? Promise.resolve({ trades: fixtureAttribution })
      : get("/api/attribution"),

  setDryRun: async (enabled: boolean): Promise<{ dry_run: boolean }> => {
    if (DEMO) return { dry_run: enabled };
    const r = await fetch("/api/control/dry-run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  },

  fireSession: async (): Promise<{ status: string; note?: string }> => {
    if (DEMO) return { status: "demo", note: "demo mode: no session fired" };
    const r = await fetch("/api/control/session", { method: "POST" });
    const body = await r.json();
    if (!r.ok) throw new Error(body.detail ?? "failed");
    return body;
  },

  /** Deliberately hits the denied control surface to show the 403. */
  attemptGoLive: async (): Promise<string> => {
    if (DEMO) return "live is permanently disabled by design";
    const r = await fetch("/api/control/go-live", { method: "POST" });
    const body = await r.json().catch(() => ({}));
    return body.detail ?? `${r.status}`;
  },
};
