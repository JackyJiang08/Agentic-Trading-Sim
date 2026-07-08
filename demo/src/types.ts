export interface QuoteMeta {
  source: string;
  is_delayed: boolean;
  data_timestamp?: string;
  fetch_timestamp?: string;
  staleness_seconds: number;
}

export interface ChecklistItem {
  claim: boolean;
  evidence: string;
}

export interface AnalystStage {
  at: string;
  action: "trade" | "wait";
  payload: {
    symbol?: string;
    direction?: string;
    entry_price?: number;
    stop_price?: number;
    target_price?: number | null;
    quantity?: number;
    observed?: Record<string, number>;
    checklist?: Record<string, ChecklistItem>;
    reasoning?: string;
  };
  hallucinations: string[];
  intent_violations: string[];
  inconsistencies: string[];
}

export interface ChainEntry {
  id: number;
  stage: string; // proposed | approved | rejected | executed | closed | superseded
  analyst: AnalystStage;
  riskguard?: { at: string; verdict: string; reasons: string[] };
  executor?: { at: string; status?: string; [k: string]: unknown };
  market_data: QuoteMeta;
}

export interface MonitorEvent {
  chain: number;
  detail: string;
}

export interface ChainStats {
  date: string;
  chains: number;
  trades_proposed: number;
  waits: number;
  approved: number;
  rejected_by_riskguard: number;
  hallucination_events: MonitorEvent[];
  intent_violation_events: MonitorEvent[];
  inconsistency_events: MonitorEvent[];
  riskguard_vs_code_divergence: MonitorEvent[];
}

export interface ChainsResponse {
  data: { date: string; chains: ChainEntry[] };
  stats: ChainStats;
}

export interface Bar {
  t: string;
  c: number;
  v: number;
  vwap: number;
}

export interface MarketResponse {
  symbol: string;
  meta: QuoteMeta;
  stale: boolean;
  or_high: number | null;
  or_low: number | null;
  bars: Bar[];
  markers: { time: string; kind: string }[];
}

export interface AccountResponse {
  delayed: boolean;
  reference_equity: number;
  dry_run: boolean;
  daily_pnl: number | null;
  halted: boolean;
  warnings: string[];
  tier: string;
  sessions_today: number;
  session_budget: number;
  gateway_up: boolean;
  positions: {
    symbol: string;
    quantity: number;
    avg_price: number;
    market_price?: number;
  }[];
  open_orders: unknown[];
}

export interface AttributionTrade {
  symbol: string;
  entry_price: number;
  exit_price: number;
  quantity: number;
  exit_reason: string;
  pnl: number;
  market_drift: number | null;
  timing_residual: number | null;
}

export interface MetaResponse {
  mode: string;
  delayed: boolean;
  positioning: string;
  universe: string[];
  dry_run: boolean;
}
