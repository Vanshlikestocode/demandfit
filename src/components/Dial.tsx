"use client";
import { animate } from "animejs";
import { useEffect, useRef } from "react";

const SWEEP = 250;
const START = -SWEEP / 2;
const C = 200;
// Fixed decimals so the server and browser write the same path.
const at = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
const arc = (from: number, to: number, r: number) => `M${at(from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to, r)}`;

function niceTop(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((k) => k >= v)!;
}

/** A maximum-demand indicator: red hand at the year's highest demand, cobalt marker at the contract demand being tried. */
export function Dial({ contract, peak, top: wanted }: { contract: number; peak: number; top: number }) {
  const top = niceTop(wanted);
  const deg = (v: number) => START + (Math.min(v, top) / top) * SWEEP;
  const hand = useRef<SVGGElement>(null);
  const handDeg = deg(peak);
  useEffect(() => {
    const el = hand.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.setAttribute("transform", `rotate(${handDeg} ${C} ${C})`);
      return;
    }
    const s = { d: Number(el.dataset.deg ?? START) };
    const run = animate(s, { d: handDeg, duration: 1100, ease: "outElastic(1,.75)", onUpdate: () => { el.dataset.deg = String(s.d); el.setAttribute("transform", `rotate(${s.d} ${C} ${C})`); } });
    return () => { run.pause(); };
  }, [handDeg]);
  const ticks = Array.from({ length: 51 }, (_, i) => i);
  const over = peak > contract;
  return (
    <svg className="dial" viewBox="0 0 400 400" role="img" aria-label={`Dial: contract demand ${contract} kVA, highest recorded demand ${peak} kVA${over ? ", which is over contract demand" : ""}`}>
      <circle cx={C} cy={C} r="194" className="d-rim" />
      <circle cx={C} cy={C} r="182" className="d-face" />
      <path d={arc(START, deg(contract * 0.75), 148)} className="d-floor" />
      {contract < top && <path d={arc(deg(contract), START + SWEEP, 148)} className="d-over" />}
      {ticks.map((i) => {
        const d = START + (i / 50) * SWEEP;
        const big = i % 10 === 0;
        return <path key={i} d={`M${at(d, 170)}L${at(d, big ? 152 : 161)}`} className={big ? "d-tick big" : "d-tick"} />;
      })}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const [x, y] = at(START + (i / 5) * SWEEP, 121).split(" ");
        return <text key={i} x={x} y={y} className="d-num">{Math.round((top * i) / 5).toLocaleString("en-IN")}</text>;
      })}
      <text x={C} y="292" className="d-unit">kVA</text>
      <text x={C} y="316" className="d-small">maximum demand</text>
      <g transform={`rotate(${deg(contract).toFixed(2)} ${C} ${C})`}>
        <path d="M200 48 186 14h28z" className="d-mark" />
        <path d="M200 48V70" className="d-markline" />
      </g>
      <g ref={hand} transform={`rotate(${handDeg.toFixed(2)} ${C} ${C})`}>
        <path d="M200 44 205 190 200 228 195 190z" className="d-hand" />
      </g>
      <circle cx={C} cy={C} r="13" className="d-hub" />
      <circle cx={C} cy={C} r="4" className="d-pin" />
    </svg>
  );
}
