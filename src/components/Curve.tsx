"use client";
import type { PointerEvent } from "react";
import type { Analysis } from "@/lib/engine";
import { inr, kva, short } from "@/lib/format";
import { FORCED_AT } from "@/lib/tariff";

/** What each contract demand would have cost. With onTry, dragging across it moves the level. */
export function Curve({ a, current, value, onTry }: { a: Analysis; current: number; value?: number; onTry?: (contract: number) => void }) {
  // The part worth reading: figures up to 35% dearer than the best.
  const shown = a.options.filter((o) => o.cost <= Math.max(a.cheapest.cost + 0.35 * a.cheapest.demand, a.now.cost + 0.03 * a.now.demand) || o.contract === current);
  const x0 = shown[0].contract, x1 = shown.at(-1)!.contract;
  const lo = Math.min(...shown.map((o) => o.cost)), hi = Math.max(...shown.map((o) => o.cost));
  const X = (c: number) => Math.min(100, Math.max(0, (100 * (c - x0)) / (x1 - x0 || 1)));
  const Y = (cost: number) => Math.min(94, Math.max(6, 94 - (88 * (cost - lo)) / (hi - lo || 1)));
  const line = shown.map((o, i) => `${i ? "L" : "M"}${X(o.contract).toFixed(2)} ${Y(o.cost).toFixed(2)}`).join("");
  const safe = a.options.find((o) => o.over < FORCED_AT)!.contract;
  const pick = a.advice.contract;
  const at = value === undefined ? undefined : a.options.find((o) => o.contract === value);
  const near = (c: number) => shown.reduce((m, o) => (Math.abs(o.contract - c) < Math.abs(m - c) ? o.contract : m), x0);
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (!onTry || (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    const r = e.currentTarget.getBoundingClientRect();
    onTry(near(x0 + ((x1 - x0) * (e.clientX - r.left)) / r.width));
  };
  const flip = (c: number) => (X(c) > 78 ? "flag left" : "flag");
  return (
    <div className="curve">
      <div className={onTry ? "plot live" : "plot"} role="img" aria-label={`Yearly cost at each contract demand. Now, ${kva(current)}: ${inr(a.now.cost)}. Best, ${kva(pick)}: ${inr(a.advice.cost)}.`}
        onPointerDown={(e) => { if (onTry) { e.currentTarget.setPointerCapture(e.pointerId); scrub(e); } }} onPointerMove={scrub}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {safe > x0 && <rect className="c-over" x="0" y="0" width={X(safe)} height="100" />}
          <path className="c-fill" d={`${line}L100 100L0 100Z`} />
          <path className="c-line" d={line} />
          <path className="c-now" d={`M${X(current)} 0V100`} />
          {pick !== current && <path className="c-best" d={`M${X(pick)} 0V100`} />}
          {at && <path className="c-at" d={`M${X(at.contract)} 0V100`} />}
        </svg>
        <span className={flip(current)} style={{ left: `${X(current)}%`, top: 0 }}>{pick === current ? "Now, and best" : "Now"} {current.toLocaleString("en-IN")}</span>
        {pick !== current && <span className={flip(pick)} style={{ left: `${X(pick)}%`, top: 26 }}>Best {pick.toLocaleString("en-IN")}</span>}
        {at && <i className="dot" style={{ left: `${X(at.contract)}%`, top: `${Y(at.cost)}%` }} />}
      </div>
      {onTry && at && (
        <>
          <label htmlFor="scrub" className="sr">Contract demand on the curve</label>
          <input id="scrub" type="range" min={0} max={shown.length - 1} value={Math.max(0, shown.findIndex((o) => o.contract === near(at.contract)))} aria-valuetext={`${kva(at.contract)}, ${inr(at.cost)} a year`} onChange={(e) => onTry(shown[Number(e.target.value)].contract)} />
        </>
      )}
      <p className="ends"><span>{kva(x0)}</span><span>{short(lo)} to {short(hi)} a year</span><span>{kva(x1)}</span></p>
    </div>
  );
}
