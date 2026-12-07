import { EXCESS, FEE, FLOOR, FORCED_AT, GST, PROMPT, RATES, type Supply, type TariffYear } from "./tariff";

export type Month = {
  /** "2026-04" */ month: string;
  /** Recorded MD except A zone, kVA */ md: number;
  /** Recorded MD in A zone (00:00-06:00), kVA */ night: number;
  kvah: number;
  kwh: number;
  /** Interruption hours */ off: number;
};
export type Settings = {
  contract: number;
  supply: Supply;
  year: TariffYear;
  /** Electricity duty, e.g. 7.5 */ duty: number;
  /** Bills are paid within 7 days, with no arrears */ prompt: boolean;
  /** Works MSEDCL has quoted for the change, rupees */ works: number;
};

export const hoursIn = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate() * 24;
};

/** Share of energy charges returned, for a load factor in percent. Whole points only. */
export function incentiveRate(lf: number) {
  const p = Math.floor(lf + 1e-9);
  return Math.min(0.15, (Math.max(0, Math.min(p, 85) - 75) * 0.75 + Math.max(0, p - 85)) / 100);
}

export function monthBill(b: Month, contract: number, othersPeak: number, s: Settings) {
  const r = RATES[s.year];
  const floor = FLOOR * contract;
  const lookback = Math.min(FLOOR * othersPeak, contract);
  const billed = Math.round(Math.max(b.md, lookback, floor));
  const excess = Math.max(0, Math.max(b.md, b.night) - contract);
  const lf = (100 * b.kvah) / (contract * Math.max(1, hoursIn(b.month) - b.off));
  const demand = billed * r.demand;
  const penalty = excess * r.demand * EXCESS;
  const incentive = s.prompt && excess === 0 ? b.kvah * r.energy * incentiveRate(lf) : 0;
  const prompt = s.prompt ? PROMPT : 0;
  const cost = (demand + penalty) * (1 + s.duty / 100 - prompt) - incentive * (1 - prompt);
  const why = b.md >= Math.max(lookback, floor) ? "recorded" : lookback > floor ? "11 months" : "75% floor";
  return { month: b.month, billed, why, excess, lf, demand, penalty, incentive, cost };
}

/** One year at one contract demand. The year is treated as repeating, so each month looks back at the other eleven. */
export function yearCost(months: Month[], contract: number, s: Settings, scale = 1) {
  const bills = scale === 1 ? months : months.map((b) => ({ ...b, md: Math.round(b.md * scale), night: Math.round(b.night * scale), kvah: b.kvah * scale }));
  const rows = bills.map((b, i) => monthBill(b, contract, Math.max(0, ...bills.filter((_, j) => j !== i).map((o) => o.md)), s));
  const sum = (k: "cost" | "demand" | "penalty" | "incentive") => rows.reduce((t, r) => t + r[k], 0);
  return { contract, rows, cost: sum("cost"), demand: sum("demand"), penalty: sum("penalty"), incentive: sum("incentive"), over: rows.filter((r) => r.excess > 0).length };
}

export const CASES = [-10, -5, 0, 5, 10];
export const MIN_SAVING = 10_000;
/** Planning to go further over than this is not something we recommend, even where the sums favour it. */
export const MAX_OVER = 1.2;

export function candidates(months: Month[], current: number) {
  const peak = Math.max(...months.map((b) => Math.max(b.md, b.night)));
  const top = peak * 1.4;
  const step = top <= 2000 ? 5 : top <= 10_000 ? 10 : top <= 50_000 ? 50 : 500;
  const set = new Set([current]);
  for (let c = Math.max(step, Math.ceil((peak * 0.5) / step) * step); c <= top + step; c += step) set.add(c);
  return [...set].sort((a, b) => a - b);
}

export function analyse(months: Month[], s: Settings) {
  const options = candidates(months, s.contract).map((c) => {
    const year = yearCost(months, c, s);
    const mean = CASES.reduce((t, d) => t + yearCost(months, c, s, 1 + d / 100).cost, 0) / CASES.length;
    return { ...year, mean };
  });
  const now = options.find((o) => o.contract === s.contract)!;
  const peak = Math.max(...months.map((b) => Math.max(b.md, b.night)));
  const ok = options.filter((o) => o.over < FORCED_AT && o.contract * MAX_OVER >= peak);
  const fee = FEE[s.supply] * (1 + GST) + s.works;
  // Already over three times a year: MSEDCL can force a rise, so any saving is reason enough.
  const least = now.over >= FORCED_AT ? 0 : MIN_SAVING;
  const pays = ok.filter((o) => o.contract !== s.contract && now.cost - o.cost - fee >= least && now.mean - o.mean - fee >= least);
  // Ties go to the larger figure: it is headroom at no cost.
  const best = (from: typeof options, k: "cost" | "mean") =>
    from.reduce((a, o) => (o[k] < a[k] - 0.5 || (o[k] < a[k] + 0.5 && o.contract > a.contract) ? o : a));
  const cheapest = best(ok, "cost");
  const top = best(pays.length ? pays : ok, "mean");
  // An equal figure is no better than the one they have.
  const pick = !pays.length && ok.includes(now) && now.mean <= top.mean + 0.5 ? now : top;
  /** Every figure that would have cost the same as the cheapest. */
  const flat = ok.filter((o) => o.cost <= cheapest.cost + 0.5).map((o) => o.contract);
  const saving = now.cost - pick.cost - fee;
  const meanSaving = now.mean - pick.mean - fee;
  const change = pays.length > 0;
  const advice = change ? pick : now;
  const cases = CASES.map((d) => {
    const a = yearCost(months, s.contract, s, 1 + d / 100);
    const b = yearCost(months, pick.contract, s, 1 + d / 100);
    return { change: d, now: a.cost, pick: b.cost, saving: a.cost - b.cost - fee, over: b.over, nowOver: a.over };
  });
  const verdict = !change ? ("keep" as const) : pick.contract < s.contract ? ("lower" as const) : ("raise" as const);
  return { options, now, cheapest, flat, pick, advice, fee, saving, meanSaving, cases, verdict };
}
export type Analysis = ReturnType<typeof analyse>;

/** What power factor cost: kVAh billed above what the same kWh would need at the target. */
export function powerFactor(months: Month[], s: Settings, target = 0.99) {
  const known = months.filter((b) => b.kwh > 0);
  const kvah = known.reduce((t, b) => t + b.kvah, 0);
  const kwh = known.reduce((t, b) => t + b.kwh, 0);
  if (!kvah) return null;
  const r = RATES[s.year];
  const units = known.reduce((t, b) => t + Math.max(0, b.kvah - b.kwh / target), 0);
  const rate = r.energy + (s.supply === "ht" ? r.wheeling : 0);
  return { pf: kwh / kvah, units, cost: units * rate * (1 + s.duty / 100), months: known.length, target };
}
