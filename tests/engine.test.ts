import { describe, expect, it } from "vitest";
import { analyse, candidates, hoursIn, incentiveRate, monthBill, powerFactor, yearCost, type Month, type Settings } from "../src/lib/engine";
import { RATES } from "../src/lib/tariff";
import { DEMO_DRAFTS, DEMO_SETTINGS } from "../src/lib/demo";
import { blankYear, readDrafts, readSettings } from "../src/lib/bills";
import { PUBLISHED } from "./bills.fixture";

const S: Settings = { contract: 1000, supply: "ht", year: "2026-27", duty: 0, prompt: false, works: 0 };
const year = (md: number[], kvah = 1000): Month[] => blankYear("2026-11").map((d, i) => ({ month: d.month, md: md[i % md.length], night: 0, kvah, kwh: 0, off: 0 }));

describe("published MSEDCL bills", () => {
  it.each(PUBLISHED)("$bill", (p) => {
    const b = monthBill({ month: p.month, md: p.md, night: 0, kvah: p.kvah, kwh: 0, off: 0 }, p.contract, p.peak, { ...S, year: p.year });
    const r = RATES[p.year];
    expect(b.billed).toBe(p.billed);
    expect(b.demand).toBe(p.demand);
    expect(b.penalty).toBe(p.excess);
    expect(p.kvah * r.energy).toBeCloseTo(p.energy, 1);
    expect(p.kvah * r.wheeling).toBeCloseTo(p.wheeling, 1);
    if (p.lf !== null) expect(Math.round(b.lf)).toBe(p.lf);
    // Duty is charged on demand and excess too, which is why savings carry it.
    if (p.duty !== null) expect((b.demand + b.penalty + p.energy + p.wheeling + p.other) * 0.075).toBeCloseTo(p.duty, 1);
  });
});

describe("rules", () => {
  it("incentive steps", () => {
    for (const [lf, rate] of [[0, 0], [75, 0], [75.9, 0], [76, 0.0075], [85, 0.075], [86, 0.085], [92, 0.145], [93, 0.15], [140, 0.15]]) expect(incentiveRate(lf)).toBeCloseTo(rate, 10);
  });
  it("hours, leap year included", () => {
    expect(hoursIn("2026-02")).toBe(672);
    expect(hoursIn("2028-02")).toBe(696);
    expect(hoursIn("2026-12")).toBe(744);
  });
  it("a peak above contract lifts the other eleven months, capped at contract demand", () => {
    const b = { month: "2026-04", md: 500, night: 0, kvah: 1, kwh: 0, off: 0 };
    expect(monthBill(b, 1000, 1200, S)).toMatchObject({ billed: 900, why: "11 months" });
    expect(monthBill(b, 1000, 4000, S).billed).toBe(1000);
    expect(monthBill(b, 1000, 900, S)).toMatchObject({ billed: 750, why: "75% floor" });
  });
  it("exactly at contract demand is not an excess; one over is", () => {
    const b = { month: "2026-04", md: 1000, night: 0, kvah: 700000, kwh: 0, off: 0 };
    const p = { ...S, prompt: true };
    expect(monthBill(b, 1000, 0, p)).toMatchObject({ excess: 0 });
    expect(monthBill(b, 1000, 0, p).incentive).toBeGreaterThan(0);
    expect(monthBill({ ...b, md: 1001 }, 1000, 0, p)).toMatchObject({ penalty: 975, incentive: 0 });
  });
  it("night demand over contract is charged and loses the incentive, but is not billed demand", () => {
    const b = { month: "2026-04", md: 800, night: 1010, kvah: 700000, kwh: 0, off: 0 };
    expect(monthBill(b, 1000, 0, { ...S, prompt: true })).toMatchObject({ billed: 800, excess: 10, incentive: 0 });
  });
  it("no incentive unless bills are paid in 7 days", () => {
    expect(monthBill({ month: "2026-04", md: 1000, night: 0, kvah: 700000, kwh: 0, off: 0 }, 1000, 0, S).incentive).toBe(0);
  });
});

describe("recommendation", () => {
  it("lowers an oversized contract demand", () => {
    const a = analyse(year([400, 420, 410]), S);
    expect(a.verdict).toBe("lower");
    expect(a.pick.contract).toBeLessThan(600);
    expect(a.saving).toBeCloseTo(a.now.cost - a.pick.cost - 3280.4, 5);
  });
  it("raises an undersized one", () => {
    expect(analyse(year([1100, 1150, 1200]), S).verdict).toBe("raise");
  });
  it("says keep when the contract demand already fits", () => {
    const a = analyse(year([880, 900, 910]), S);
    expect(a.verdict).toBe("keep");
    expect(a.advice).toBe(a.now);
  });
  it("a big works quote turns raise into keep", () => {
    expect(analyse(year([1100, 1150, 1200]), { ...S, works: 1e8 }).verdict).toBe("keep");
  });
  it("never picks a figure exceeded three times in the year", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
      const scale = 100 + rnd() * 3000;
      const m = year(Array.from({ length: 12 }, () => Math.round(scale * (0.4 + rnd() * 0.8))), Math.round(scale * rnd() * 700));
      const s = { ...S, contract: Math.round(scale * (0.5 + rnd() * 1.5)), prompt: rnd() > 0.5 };
      const a = analyse(m, s);
      expect(a.pick.over).toBeLessThan(3);
      expect(a.cheapest.over).toBeLessThan(3);
      for (const o of a.options) if (o.over < 3) expect(o.cost).toBeGreaterThanOrEqual(a.cheapest.cost - 0.51);
    }
  });
  it("counts the incentive that a lower contract demand unlocks", () => {
    const m = year([700], 460000);
    const a = analyse(m, { ...S, prompt: true });
    expect(a.now.incentive).toBe(0);
    expect(yearCost(m, 700, { ...S, prompt: true }).incentive).toBeGreaterThan(0);
    expect(a.verdict).toBe("lower");
  });
  it("finds a figure that passes both tests when the lowest average does not", () => {
    const md = [960, 970, 980, 990, 1000, 1010, 1020, 1010, 1000, 990, 980, 970];
    const a = analyse(year(md).map((b) => ({ ...b, kvah: 605 * b.md })), { ...S, contract: 980, duty: 7.5, prompt: true });
    expect(a.verdict).toBe("raise");
    expect(Math.min(a.saving, a.meanSaving)).toBeGreaterThanOrEqual(10_000);
  });
  it("never plans to go over by more than 20%", () => {
    expect(analyse(year([2000, ...Array(11).fill(400)], 50000), S).pick.contract).toBeGreaterThanOrEqual(1667);
  });
  it("does not shrug at three excesses", () => {
    expect(analyse(year([1002, 1003, 1002, 1003, ...Array(8).fill(950)]), S).verdict).toBe("raise");
  });
  it("does not call an equal figure better", () => {
    expect(analyse(year([900]), S).pick.contract).toBe(1000);
  });
  it("scaling adds no phantom excess", () => {
    expect(yearCost(year([700]), 770, S, 1.1).over).toBe(0);
  });
  it("takes extreme inputs", () => {
    for (const m of [year([1]), year([0, 0, 5]), year([200000], 1e8)]) {
      const a = analyse(m, { ...S, contract: 10 });
      expect(Number.isFinite(a.saving)).toBe(true);
      expect(a.options.length).toBeLessThan(900);
    }
    expect(candidates(year([5]), 200000)).toContain(200000);
  });
  it("keeps the demo's published verdict", () => {
    const { months, problems } = readDrafts(DEMO_DRAFTS);
    expect(problems).toEqual([]);
    const a = analyse(months, readSettings(DEMO_SETTINGS).settings!);
    expect([a.verdict, a.pick.contract, a.flat[0], a.flat.at(-1)]).toEqual(["lower", 1890, 1890, 1890]);
    expect(Math.round(a.saving)).toBe(1826682);
  });
});

describe("power factor", () => {
  it("costs extra kVAh, and is never negative", () => {
    const m = year([500], 100000).map((b) => ({ ...b, kwh: 90000 }));
    const p = powerFactor(m, S)!;
    expect(p.pf).toBeCloseTo(0.9);
    expect(p.cost).toBeCloseTo(12 * (100000 - 90000 / 0.99) * 9.25);
    expect(powerFactor(m.map((b) => ({ ...b, kwh: 100000 })), S)!.cost).toBe(0);
    expect(powerFactor(year([500]), S)).toBeNull();
  });
});
