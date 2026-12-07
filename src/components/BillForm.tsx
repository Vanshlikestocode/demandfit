"use client";
import { useRef, useState } from "react";
import { OneBill } from "./OneBill";
import { blankYear, CSV_TEMPLATE, FIELDS, monthName, readCsv, type Draft, type Problem, type SettingsDraft } from "@/lib/bills";

type Props = {
  drafts: Draft[]; settings: SettingsDraft; problems: Problem[]; errors: Record<string, string | undefined>; demo: boolean;
  onDrafts: (d: Draft[]) => void; onSettings: (s: SettingsDraft) => void; onMine: () => void; onDemo: () => void; onClear: () => void;
};

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function BillForm({ drafts, settings, problems, errors, demo, onDrafts, onSettings, onMine, onDemo, onClear }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  const [asked, setAsked] = useState(false);
  // Months that scroll out of the window, kept so changing the last bill loses nothing.
  const pool = useRef<Record<string, Draft>>({});
  const last = drafts[11].month;
  const set = (row: number, key: (typeof FIELDS)[number]["key"], value: string) => onDrafts(drafts.map((d, i) => (i === row ? { ...d, [key]: value } : d)));
  const wrong = problems.filter((p) => p.key && drafts[p.row][p.key].trim());
  const left = new Set(problems.filter((p) => p.key && !drafts[p.row][p.key].trim()).map((p) => p.row)).size;
  const lasts = (() => {
    const now = new Date();
    const out = Array.from({ length: 18 }, (_, i) => new Date(Date.UTC(now.getFullYear(), now.getMonth() - 1 - i, 1)).toISOString().slice(0, 7));
    return out.includes(last) ? out : [last, ...out];
  })();
  const read = async (f: File | undefined) => {
    if (!f) return;
    const r = f.size > 64_000 ? { error: "That file is too big. It should be one line per month." } : readCsv(await f.text());
    if (r.drafts) { pool.current = {}; onDrafts(r.drafts); }
    setNote(r.drafts ? { bad: false, text: `Read 12 months from ${f.name}. Check them against your bills.` } : { bad: true, text: r.error! });
    if (file.current) file.current.value = "";
  };

  const lastBill = (
        <label><span>Last bill</span>
          <select value={last} onChange={(e) => { for (const d of drafts) pool.current[d.month] = d; onDrafts(blankYear(e.target.value).map((b) => pool.current[b.month] ?? b)); }} suppressHydrationWarning>
            {lasts.map((m) => <option key={m} value={m} suppressHydrationWarning>{monthName(m)}</option>)}
          </select>
        </label>
  );
  const contract = (
        <label><span>Contract demand now, kVA</span>
          <input inputMode="decimal" value={settings.contract} maxLength={12} aria-invalid={!!settings.contract && !!errors.contract} onChange={(e) => onSettings({ ...settings, contract: e.target.value })} />
          {settings.contract && errors.contract ? <em>{errors.contract}</em> : null}
        </label>
  );

  return (
    <section className="wrap" id="bills" aria-labelledby="bills-h">
      <div className="head">
        <h2 id="bills-h">{demo ? "Now try your factory" : "Your bills"}</h2>
        <p className="lead">{demo ? "Twelve MSEDCL bills, one at a time or as a CSV. They never leave this browser." : "All the figures are on page 2 of your MSEDCL bill. They are saved in this browser only."}</p>
        {demo && <div className="acts"><button className="btn" onClick={onMine}>Use my bills</button></div>}
      </div>
      {note && <p className={note.bad ? "note bad" : "note"} role="status">{note.text}</p>}

      {!demo && <OneBill drafts={drafts} wrong={wrong} contract={contract} lastBill={lastBill} set={set} onFile={read} onPick={() => file.current?.click()} />}
      <details className="all">
      <summary>{demo ? "See or change the demo’s figures" : "All 12 months and settings"}</summary>
      <div className="settings">
        {demo && contract}
        {demo && lastBill}
        <label><span>Supply voltage</span>
          <select value={settings.supply} onChange={(e) => onSettings({ ...settings, supply: e.target.value as "ht" | "ehv" })}>
            <option value="ht">11, 22 or 33 kV</option><option value="ehv">Above 33 kV (EHV)</option>
          </select>
        </label>
        <label><span>Rates to use</span>
          <select value={settings.year} onChange={(e) => onSettings({ ...settings, year: e.target.value as "2026-27" | "2027-28" })}>
            <option value="2026-27">Now (2026-27)</option><option value="2027-28">From April 2027</option>
          </select>
        </label>
        <label><span>Electricity duty, %</span>
          <input inputMode="decimal" value={settings.duty} maxLength={6} aria-invalid={!!errors.duty} onChange={(e) => onSettings({ ...settings, duty: e.target.value })} />
          {errors.duty && <em>{errors.duty}</em>}
        </label>
        <label><span>MSEDCL’s quote for works, ₹</span>
          <input inputMode="decimal" value={settings.works} maxLength={14} placeholder="If any" aria-invalid={!!errors.works} onChange={(e) => onSettings({ ...settings, works: e.target.value })} />
          {errors.works && <em>{errors.works}</em>}
        </label>
        <label className="tick"><input type="checkbox" checked={settings.prompt} onChange={(e) => onSettings({ ...settings, prompt: e.target.checked })} /><span>We pay within 7 days and have no arrears</span></label>
      </div>

      <div className="grid" role="table" aria-label="Twelve months of bills">
        <div role="row" className="gr gh">
          <span role="columnheader">Month</span>
          {FIELDS.map((f) => <span role="columnheader" key={f.key}>{f.label}<small>{f.hint}</small></span>)}
        </div>
        {drafts.map((d, row) => (
          <div role="row" className="gr" key={d.month}>
            <span role="rowheader">{monthName(d.month)}</span>
            {FIELDS.map((f) => (
              <span role="cell" key={f.key} data-label={f.label}>
                <input inputMode="decimal" maxLength={20} value={d[f.key]} aria-label={`${monthName(d.month)}, ${f.label}`} aria-invalid={wrong.some((p) => p.row === row && p.key === f.key)} onChange={(e) => set(row, f.key, e.target.value)} />
              </span>
            ))}
          </div>
        ))}
      </div>
      </details>
      {!demo && <div className="acts">
              <button className="btn quiet" onClick={() => file.current?.click()}>Import CSV</button>
              <button className="btn quiet" onClick={() => download("demandfit-bills.csv", CSV_TEMPLATE + drafts.map((d) => [d.month, d.md, d.kvah, d.kwh, d.night, d.off].map((c) => (c.includes(",") ? `"${c}"` : c)).join(",")).join("\n") + "\n")}>Download CSV</button>
              <button className="btn quiet" onClick={onDemo}>Show demo</button>
              {asked ? (
                <button key="sure" className="btn danger" autoFocus onBlur={() => setAsked(false)} onClick={(e) => { if (e.detail > 1) return; setAsked(false); setNote(null); pool.current = {}; onClear(); }}>Yes, erase all</button>
              ) : <button key="ask" className="btn quiet" onClick={() => setAsked(true)}>Clear</button>}
              <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => read(e.target.files?.[0])} aria-label="CSV file" />
            </div>}
      <div role="status" className="gstatus">
        {left > 0 && <p>{left === 12 ? "Fill in recorded MD and kVAh for each month." : `${left} ${left === 1 ? "month" : "months"} still to fill in.`}</p>}
        {wrong.slice(0, 5).map((p) => <p className="bad" key={p.text}>{p.text}.</p>)}
        {wrong.length > 5 && <p className="bad">And {wrong.length - 5} more.</p>}
      </div>
    </section>
  );
}
