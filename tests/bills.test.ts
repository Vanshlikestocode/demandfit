import { describe, expect, it } from "vitest";
import { blankYear, num, readCsv, readDrafts, readMonth, readSaved, readSettings, CSV_TEMPLATE } from "../src/lib/bills";
import { DEMO_DRAFTS, DEMO_SETTINGS } from "../src/lib/demo";

const csv = (rows = DEMO_DRAFTS, head = CSV_TEMPLATE) => head + rows.map((d) => [d.month, d.md, d.kvah, d.kwh, d.night, d.off].join(",")).join("\n");

describe("numbers and months", () => {
  it("reads Indian digits and refuses the rest", () => {
    expect(num(" 1,20,000.5 ")).toBe(120000.5);
    for (const t of ["", "-5", "1e9", "Infinity", "NaN", "0x10", "12a", "1.2.3", "९९", "<b>1"]) expect(num(t)).toBeNaN();
  });
  it("reads month styles", () => {
    for (const t of ["2026-04", "04/2026", "Apr-26", "April 2026", "APR-2026", "2026/4"]) expect(readMonth(t)).toBe("2026-04");
    for (const t of ["2026-13", "Foo-26", "", "April", "1/4/26"]) expect(readMonth(t)).toBe("");
  });
  it("builds 12 months across new year", () => {
    expect(blankYear("2026-02").map((d) => d.month)).toEqual(["2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("csv", () => {
  it("round-trips the template, shuffled, with BOM, CRLF and quoted commas", () => {
    expect(readCsv(csv()).drafts).toEqual(DEMO_DRAFTS);
    expect(readCsv("﻿" + csv([...DEMO_DRAFTS].reverse()).replace(/\n/g, "\r\n") + "\r\n,,,\r\n").drafts).toEqual(DEMO_DRAFTS);
    expect(readCsv(csv().replace("517600", `"5,17,600"`)).drafts![0].kvah).toBe("5,17,600");
    expect(readCsv(csv().replace(/,/g, ";")).drafts).toEqual(DEMO_DRAFTS);
  });
  it("explains what is wrong", () => {
    expect(readCsv("").error).toMatch(/heading/);
    expect(readCsv(csv(DEMO_DRAFTS.slice(1))).error).toMatch(/11 months/);
    expect(readCsv(csv([...DEMO_DRAFTS.slice(1), DEMO_DRAFTS[3]])).error).toMatch(/follow/);
    expect(readCsv(csv().replace("2026-01", "soon")).error).toMatch(/Line 3/);
    expect(readCsv("a,b\n1,2").error).toMatch(/month, md_kva, kvah/);
    expect(readCsv("x".repeat(70000)).error).toMatch(/too big/);
    expect(readCsv("\u0000\u0001PK\n\u0003").error).toBeTruthy();
  });
});

describe("drafts", () => {
  const edit = (patch: Partial<(typeof DEMO_DRAFTS)[0]>) => readDrafts(DEMO_DRAFTS.map((d, i) => (i === 2 ? { ...d, ...patch } : d))).problems.map((p) => p.text);
  it("catches each mistake", () => {
    expect(edit({})).toEqual([]);
    expect(edit({ md: "" })[0]).toMatch(/Feb 2026: fill in Recorded MD/);
    expect(edit({ kvah: "lots" })[0]).toMatch(/plain number/);
    expect(edit({ kwh: "999999" })[0]).toMatch(/swapped/);
    expect(edit({ md: "70" , night: "" })[0]).toMatch(/more units/);
    expect(edit({ md: "0" })[0]).toMatch(/cannot be 0/);
    expect(edit({ md: "999999999" })[0]).toMatch(/too large/);
    expect(edit({ off: "690" })[0]).toMatch(/longer/);
    expect(edit({ md: "0", kvah: "0", kwh: "0" })).toEqual([]);
  });
  it("refuses a year of zeros", () => {
    expect(readDrafts(blankYear("2026-11").map((d) => ({ ...d, md: "0", kvah: "0" }))).problems).toHaveLength(1);
  });
});

describe("settings and saved data", () => {
  it("validates", () => {
    expect(readSettings(DEMO_SETTINGS).settings?.contract).toBe(2400);
    for (const contract of ["", "0", "9", "999999999", "abc"]) expect(readSettings({ ...DEMO_SETTINGS, contract }).errors.contract).toBeTruthy();
    expect(readSettings({ ...DEMO_SETTINGS, duty: "80" }).errors.duty).toBeTruthy();
  });
  it("drops anything not in our shape", () => {
    const good = { drafts: DEMO_DRAFTS, settings: DEMO_SETTINGS };
    expect(readSaved(JSON.stringify(good))).toEqual(good);
    for (const t of [null, "", "{", "[]", "1", '{"drafts":[]}', JSON.stringify({ ...good, drafts: DEMO_DRAFTS.map(() => null) }), JSON.stringify({ ...good, settings: { ...DEMO_SETTINGS, year: "x" } }), JSON.stringify({ ...good, drafts: DEMO_DRAFTS.map((d) => ({ ...d, md: 5 })) }), JSON.stringify({ ...good, drafts: [...DEMO_DRAFTS].reverse() })]) expect(readSaved(t)).toBeNull();
  });
});
