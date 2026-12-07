import { hoursIn, type Month, type Settings } from "./engine";

export const FIELDS = [
  { key: "md", label: "Recorded MD, kVA", hint: "“Recorded MD (except A Zone)”", required: true, max: 200_000 },
  { key: "kvah", label: "Units, kVAh", hint: "“Total Consumption”, KVAH", required: true, max: 200_000_000 },
  { key: "kwh", label: "Units, kWh", hint: "Optional. For power factor", required: false, max: 200_000_000 },
  { key: "night", label: "A Zone MD, kVA", hint: "Optional. 00:00–06:00", required: false, max: 200_000 },
  { key: "off", label: "Power cuts, hours", hint: "Optional", required: false, max: 700 },
] as const;
export type Key = (typeof FIELDS)[number]["key"];
export type Draft = { month: string } & Record<Key, string>;

/** Indian or plain digits: 1,20,000 or 120000.5. Anything else is not a number. */
export function num(text: string) {
  const t = text.trim().replace(/,/g, "");
  return /^\d{1,12}(\.\d{1,6})?$/.test(t) ? Number(t) : NaN;
}

export const blankYear = (last: string): Draft[] => {
  const [y, m] = last.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 12 + i, 1));
    return { month: d.toISOString().slice(0, 7), md: "", kvah: "", kwh: "", night: "", off: "" };
  });
};

const NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export function readMonth(text: string) {
  const t = text.trim().toLowerCase();
  let m = /^(20\d\d)[-/](\d{1,2})$/.exec(t);
  let y = 0, n = 0;
  if (m) [y, n] = [Number(m[1]), Number(m[2])];
  else if ((m = /^(\d{1,2})[-/](20\d\d)$/.exec(t))) [y, n] = [Number(m[2]), Number(m[1])];
  else if ((m = /^([a-z]{3})[a-z]*[-/ .']+(\d{2}|20\d\d)$/.exec(t))) [y, n] = [Number(m[2].slice(-2)) + 2000, NAMES.indexOf(m[1]) + 1];
  return n >= 1 && n <= 12 ? `${y}-${String(n).padStart(2, "0")}` : "";
}

export const monthName = (m: string) => `${NAMES[Number(m.slice(5)) - 1]?.replace(/^./, (c) => c.toUpperCase())} ${m.slice(0, 4)}`;

export type Problem = { row: number; key?: Key; text: string };

/** Turns what was typed into 12 months, or says exactly what is wrong. */
export function readDrafts(drafts: Draft[]): { months: Month[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const months = drafts.map((d, row) => {
    const out = { month: d.month, md: 0, night: 0, kvah: 0, kwh: 0, off: 0 };
    const name = monthName(d.month);
    const bad = (key: Key, text: string) => problems.push({ row, key, text: `${name}: ${text}` });
    for (const f of FIELDS) {
      const raw = d[f.key];
      if (!raw.trim()) {
        if (f.required) bad(f.key, `fill in ${f.label}`);
        continue;
      }
      const v = num(raw);
      if (Number.isNaN(v)) bad(f.key, `${f.label} must be a plain number`);
      else if (v > f.max) bad(f.key, `${f.label} is too large`);
      else out[f.key] = v;
    }
    if (problems.some((p) => p.row === row)) return out;
    const hours = hoursIn(d.month);
    if (out.md === 0 && out.kvah > 0) bad("md", "units were used, so recorded MD cannot be 0");
    else if (out.kwh > out.kvah) bad("kwh", "kWh cannot be more than kVAh. Are they swapped?");
    else if (out.off >= hours) bad("off", "power cuts are longer than the month");
    else if (out.kvah > Math.max(out.md, out.night) * hours * 1.01) bad("kvah", "more units than this MD could use in a month. Check both figures");
    return out;
  });
  if (!problems.length && months.every((b) => b.md === 0)) problems.push({ row: 0, key: "md", text: "Every month is 0. Enter the demand from your bills" });
  return { months, problems };
}

const ALIASES: Record<Key | "month", RegExp> = {
  month: /^(bill )?month$/,
  night: /^(night|a[ -]?zone).*/,
  md: /^(recorded )?(md|kva md|max(imum)? demand)( kva)?$/,
  kvah: /kvah/,
  kwh: /kwh/,
  off: /^(off|interruption|power cut).*/,
};

function splitLine(line: string, sep: string) {
  const out: string[] = [];
  let cell = "", quoted = false;
  for (const c of line) {
    if (c === '"') quoted = !quoted;
    else if (c === sep && !quoted) { out.push(cell.trim()); cell = ""; }
    else cell += c;
  }
  return [...out, cell.trim()];
}

export const CSV_TEMPLATE = "month,md_kva,kvah,kwh,night_md_kva,power_cut_hours\n";

export function readCsv(text: string): { drafts?: Draft[]; error?: string } {
  if (text.length > 64_000) return { error: "That file is too big. It should be one line per month." };
  const lines = text.replace(/^﻿/, "").split(/\r\n|\n|\r/).filter((l) => l.replace(/[,;\t\s]/g, ""));
  if (lines.length < 2) return { error: "The file needs a heading line and 12 months." };
  const sep = [",", ";", "\t"].reduce((a, b) => (lines[0].split(b).length > lines[0].split(a).length ? b : a));
  const heads = splitLine(lines[0], sep).map((h) => h.toLowerCase().replace(/[_().]/g, " ").replace(/\s+/g, " ").trim());
  const at = Object.fromEntries(Object.entries(ALIASES).map(([k, re]) => [k, heads.findIndex((h) => re.test(h))])) as Record<Key | "month", number>;
  const missing = (["month", "md", "kvah"] as const).filter((k) => at[k] < 0);
  if (missing.length) return { error: `Missing column: ${missing.map((k) => ({ month: "month", md: "md_kva", kvah: "kvah" })[k]).join(", ")}. Use the template's headings.` };
  const drafts: Draft[] = [];
  for (const [i, line] of lines.slice(1).entries()) {
    const cells = splitLine(line, sep);
    const month = readMonth(cells[at.month] ?? "");
    if (!month) return { error: `Line ${i + 2}: write the month like 2026-04 or Apr-2026.` };
    const d: Draft = { month, md: "", kvah: "", kwh: "", night: "", off: "" };
    for (const f of FIELDS) if (at[f.key] >= 0) d[f.key] = (cells[at[f.key]] ?? "").slice(0, 20);
    drafts.push(d);
  }
  drafts.sort((a, b) => a.month.localeCompare(b.month));
  if (drafts.length !== 12) return { error: `The file has ${drafts.length} months. It needs exactly 12.` };
  const expect = blankYear(drafts[11].month);
  const gap = drafts.findIndex((d, i) => d.month !== expect[i].month);
  if (gap >= 0) return { error: "The 12 months must follow one another, with none missing or repeated." };
  return { drafts };
}

export type SettingsDraft = { contract: string; duty: string; works: string; supply: Settings["supply"]; year: "2026-27" | "2027-28"; prompt: boolean };
export function readSettings(d: SettingsDraft): { settings?: Settings; errors: Partial<Record<"contract" | "duty" | "works", string>> } {
  const contract = num(d.contract), duty = d.duty.trim() ? num(d.duty) : 0, works = d.works.trim() ? num(d.works) : 0;
  const errors: Partial<Record<"contract" | "duty" | "works", string>> = {};
  if (!(contract >= 10 && contract <= 200_000)) errors.contract = "Enter contract demand in kVA, from 10 to 2,00,000";
  if (!(duty >= 0 && duty <= 50)) errors.duty = "Enter a rate from 0 to 50";
  if (!(works >= 0 && works <= 1e9)) errors.works = "Enter rupees, or leave it empty";
  return Object.keys(errors).length ? { errors } : { errors, settings: { contract, duty, works, supply: d.supply, year: d.year, prompt: d.prompt } };
}

export type Saved = { drafts: Draft[]; settings: SettingsDraft };
/** Reads back localStorage; anything that is not exactly our shape is dropped. */
export function readSaved(text: string | null): Saved | null {
  try {
    const v = JSON.parse(text ?? "null");
    const keys = ["month", ...FIELDS.map((f) => f.key)];
    const str = (o: Record<string, unknown>, ks: string[]) => ks.every((k) => typeof o[k] === "string" && (o[k] as string).length <= 24);
    const ok =
      Array.isArray(v?.drafts) && v.drafts.length === 12 && v.drafts.every((d: Record<string, unknown>) => d && str(d, keys)) &&
      v.drafts.every((d: Draft, i: number) => readMonth(v.drafts[11].month) && d.month === blankYear(v.drafts[11].month)[i].month) &&
      str(v.settings ?? {}, ["contract", "duty", "works"]) && ["ht", "ehv"].includes(v.settings.supply) && ["2026-27", "2027-28"].includes(v.settings.year) && typeof v.settings.prompt === "boolean";
    return ok ? v : null;
  } catch {
    return null;
  }
}
