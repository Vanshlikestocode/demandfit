"use client";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FIELDS, monthName, type Draft, type Key, type Problem } from "@/lib/bills";

type Props = {
  drafts: Draft[]; wrong: Problem[]; contract: ReactNode; lastBill: ReactNode;
  set: (row: number, key: Key, value: string) => void; onFile: (f: File | undefined) => void; onPick: () => void;
};

/** One bill at a time, on a drawing of page 2 so each figure is easy to find. */
export function OneBill({ drafts, wrong, contract, lastBill, set, onFile, onPick }: Props) {
  const full = (d: Draft) => !!d.md.trim() && !!d.kvah.trim();
  const [i, setI] = useState(() => Math.max(0, drafts.findIndex((d) => !full(d))));
  const [drop, setDrop] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const d = drafts[i];
  const go = (n: number) => { flushSync(() => setI(n)); first.current?.focus({ preventScroll: true }); };
  const next = () => {
    const after = drafts.findIndex((x, j) => j > i && !full(x));
    const open = after >= 0 ? after : drafts.findIndex((x, j) => j !== i && !full(x));
    go(open >= 0 ? open : Math.min(11, i + 1));
  };
  const field = (key: Key) => {
    const f = FIELDS.find((x) => x.key === key)!;
    return <input ref={key === "md" ? first : undefined} inputMode="decimal" maxLength={20} value={d[key]} aria-label={`This bill, ${f.label}`} aria-invalid={wrong.some((p) => p.row === i && p.key === key)} onChange={(e) => set(i, key, e.target.value)} />;
  };
  return (
    <div className={drop ? "onebill drop" : "onebill"} onDragOver={(e) => { e.preventDefault(); setDrop(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrop(false); }} onDrop={(e) => { e.preventDefault(); setDrop(false); onFile(e.dataTransfer.files[0]); }}>
      <div className="settings ask">{contract}{lastBill}</div>
      <div className="chips" role="group" aria-label="Choose a month">
        {drafts.map((x, j) => <button key={x.month} className={full(x) ? "in" : ""} aria-pressed={j === i} aria-label={`${monthName(x.month)}${full(x) ? ", filled in" : ""}`} onClick={() => go(j)}>{monthName(x.month).slice(0, 3)}</button>)}
      </div>
      <form className="paper" key={d.month} onSubmit={(e) => { e.preventDefault(); next(); }}>
        <p className="ph"><b>{monthName(d.month)}</b><span>Page 2 of your bill, sketched</span></p>
        <div className="ghost" aria-hidden="true"><i /><i /><i /></div>
        <div className="prow want"><span>Recorded MD (except A Zone)</span>{field("md")}<em>kVA</em></div>
        <div className="prow opt"><span>A Zone MD <small>if shown</small></span>{field("night")}<em>kVA</em></div>
        <div className="ghost" aria-hidden="true"><i /><i /></div>
        <div className="prow want"><span>Total consumption, kVAh</span>{field("kvah")}<em>kVAh</em></div>
        <div className="prow opt"><span>Total consumption, kWh <small>if shown</small></span>{field("kwh")}<em>kWh</em></div>
        <div className="pend"><button type="button" className="btn quiet" onClick={() => go(Math.max(0, i - 1))} disabled={i === 0}>Back</button><button className="btn">{drafts.every(full) ? "Next month" : "Add this bill"}</button></div>
      </form>
      <p className="fine">Have a spreadsheet? <button className="link" onClick={onPick}>Choose a CSV</button> or drop it here.</p>
    </div>
  );
}
