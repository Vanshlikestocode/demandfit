"use client";
import { animate } from "animejs";
import { type CSSProperties, type PointerEvent as Press, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { monthName, num, type Draft } from "@/lib/bills";
import { CASES, monthBill, yearCost, type Analysis, type Month, type Settings } from "@/lib/engine";
import { inr, kva, short } from "@/lib/format";
import { startScene, still, type Look, type Scene, type View } from "@/lib/scene";
import { EXCESS, FLOOR, FORCED_AT, RATES } from "@/lib/tariff";
import { Curve } from "./Curve";
import ClickSpark from "./react-bits/ClickSpark";
import Magnet from "./react-bits/Magnet";

type Props = {
  drafts: Draft[]; months: Month[]; a: Analysis | null; s: Settings | undefined; demo: boolean;
  trial: number; onTry: (contract: number) => void; start: ReactNode; answer: (on: boolean) => ReactNode; bills: ReactNode;
};
type Beat = "hero" | "light" | "over" | "year" | "pay" | "moves" | "curve" | "bills";
type Pose = { view: View; heat: number; over: number; tips: number[]; ghost: number[]; jet: number; rise: number; plate: number; cool: number; level: number; scale: number };

/** Height of the tallest thing in the skyline, in scene units. */
const TALL = 6.2;
/** Where the contract line hangs in the run-over scene. */
const LID = 2.7;
const WIDE: Record<Beat, View> = {
  hero: { ro: [-1.5, 2.9, 8.6], ta: [0, 1.75, 0], f: 1.5, shift: [0.22, 0.2] },
  light: { ro: [1.6, 6.6, 9.4], ta: [0, 0.6, 0], f: 1.5, shift: [0.2, 0.16] },
  over: { ro: [1.2, 0.9, 9.4], ta: [0, 2.7, 0], f: 1.45, shift: [0.16, 0] },
  year: { ro: [-4, 4.8, 18.4], ta: [0, 2.7, 0], f: 1.72, shift: [0.43, 0.04] },
  pay: { ro: [5.5, 2.8, 18.4], ta: [0.4, 2.7, 0], f: 1.72, shift: [0.38, 0.12] },
  moves: { ro: [-8, 8, 16.5], ta: [0, 2.2, 0], f: 1.66, shift: [0.4, 0.06] },
  curve: { ro: [0, 3.4, 19.5], ta: [0, 2.7, 0], f: 1.72, shift: [0, 0.3] },
  bills: { ro: [4, 4.6, 18.4], ta: [0, 2.7, 0], f: 1.6, shift: [0.46, 0] },
};
const NARROW: Record<Beat, View> = {
  hero: { ro: [-1.2, 3.6, 11], ta: [0, 1.6, 0], f: 1.75, shift: [0, 0.05] },
  light: { ro: [1.4, 6.4, 9.6], ta: [0, 0.6, 0], f: 1.75, shift: [0, 0.3] },
  over: { ro: [1, 1.2, 10], ta: [0, 2.7, 0], f: 2, shift: [0, 0.3] },
  year: { ro: [-2.6, 4.6, 11], ta: [0, 2.9, 0], f: 2.25, shift: [-0.02, 0.42] },
  pay: { ro: [2.6, 3, 11], ta: [0, 2.8, 0], f: 2.25, shift: [0, 0.82] },
  moves: { ro: [-4, 6, 10.4], ta: [0, 2.7, 0], f: 2.25, shift: [0, 0.6] },
  curve: { ro: [0, 3.4, 11.4], ta: [0, 2.9, 0], f: 2.25, shift: [0, 0.62] },
  bills: { ro: [2.6, 4, 12], ta: [0, 2.9, 0], f: 2.1, shift: [0, 0.16] },
};
// Invented machines, as a share of contract demand.
const MACHINES = [{ name: "Furnace", share: 0.45 }, { name: "Compressors", share: 0.3 }, { name: "Motors", share: 0.25 }];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unitStep = (t: number) => Math.min(1, Math.max(0, t));
const soft = (t: number) => t * t * (3 - 2 * t);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => innerWidth < 900;

function blend(A: Pose, B: Pose, k: number): Pose {
  const out = {} as Record<string, unknown>;
  const go = (x: unknown, y: unknown): unknown => typeof x === "number" ? mix(x, y as number, k) : Array.isArray(x) ? x.map((n, i) => go(n, (y as unknown[])[i])) : Object.fromEntries(Object.entries(x as object).map(([key, v]) => [key, go(v, (y as Record<string, unknown>)[key])]));
  for (const key of Object.keys(A) as (keyof Pose)[]) out[key] = go(A[key], B[key]);
  return out as Pose;
}

export function Story({ drafts, months, a, s, demo, trial, onTry, start, answer, bills }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const look = useRef<Look>(still());
  const grip = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const at = useRef<{ p: number; list: Beat[] }>({ p: 0, list: ["hero", "light"] });
  const held = useRef(false);
  const settling = useRef<{ pause(): void } | null>(null);
  const [beat, setBeat] = useState<Beat>("hero");
  const [load, setLoad] = useState(0.62);
  const [on, setOn] = useState([true, true, true]);
  const [extra, setExtra] = useState(0);
  const [shift, setShift] = useState(0);
  const [over, setOver] = useState<number | null>(null);

  const contract = s?.contract ?? 2400;
  const own = useMemo(() => drafts.map((d) => Math.max(num(d.md) || 0, num(d.night) || 0)), [drafts]);
  const days = useMemo(() => drafts.map((d) => num(d.md) || 0), [drafts]);
  const unit = TALL / (Math.max(s?.contract ?? 0, ...own, 1) * 1.02);
  const t = useMemo(() => (a && s ? yearCost(months, trial, s) : null), [a, s, months, trial]);
  const rate = RATES[s?.year ?? "2026-27"].demand;
  const unused = t ? t.rows.reduce((x, r, i) => x + Math.max(0, r.billed - Math.round(months[i].md)), 0) * rate : 0;
  const running = MACHINES.reduce((x, m, i) => x + (on[i] ? m.share : 0), 0);
  const pushed = 0.92 + extra * 0.09;
  const swayed = a ? (a.verdict === "keep" ? s!.contract : a.pick.contract) : contract;

  /** The month at the furnace: illustrative load, real tariff. */
  const read = (x: number) => {
    const drawn = Math.round((x * contract) / 5) * 5;
    const bill = monthBill({ month: "2026-11", md: drawn, night: 0, kvah: 0, kwh: 0, off: 0 }, contract, 0, s ?? { contract, supply: "ht", year: "2026-27", duty: 0, prompt: false, works: 0 });
    const idle = Math.max(0, bill.billed - drawn) * rate;
    return { drawn, bill, idle, state: bill.excess > 0 ? "over" : idle > 0 ? "idle" : "right" };
  };
  const meter = (x: number, control: ReactNode, billed = false) => {
    const m = read(x);
    return (
      <div className={`meter ${m.state}`}>
        <p className="tag">Illustrative load, real tariff</p>
        <p className="kva"><b>{m.drawn.toLocaleString("en-IN")}</b> kVA</p>
        {control}
        {billed && <p className="said">Billed for {kva(m.bill.billed)}</p>}
        <p className="said">{m.state === "over" ? <><b>{inr(m.bill.excess * rate * (1 + EXCESS))}</b> for going {kva(Math.round(m.bill.excess))} over</> : m.state === "idle" ? <><b>{inr(m.idle)}</b> for power you didn’t draw</> : <><b>₹0</b> wasted this month</>}</p>
      </div>
    );
  };

  /** What the scene shows at each beat. */
  function pose(b: Beat): Pose {
    const wide = (narrow() ? NARROW : WIDE)[b];
    const view = narrow() ? { ...wide, f: wide.f * Math.min(1, Math.max(0.6, innerHeight / 812)) } : wide;
    const base: Pose = { view, heat: 0.42, over: 0, tips: [14, 14, 14], ghost: [0, 0, 0], jet: 0, rise: 1, plate: a ? 1 : 0, cool: a ? 1 : 0, level: (a?.advice.contract ?? contract) * unit, scale: 1 };
    const furnace = { rise: 0, plate: 0, cool: 0 };
    if (b === "hero") return { ...base, ...furnace, heat: 0.06 + load * 0.95, over: unitStep((load - 1) * 5), tips: [0, 1, 2].map(() => 0.42 + Math.max(0, 1 - load) * 0.75) };
    if (b === "light") {
      // The first quarter of the contract is the only part you stop paying for.
      let free = 1 - FLOOR;
      const ghost = [...MACHINES].map((m, i) => { if (on[i]) return 0; const cut = Math.min(free, m.share); free -= cut; return (m.share - cut) / m.share; });
      return { ...base, ...furnace, heat: 0.04 + running * 0.8, tips: on.map((x) => (x ? 0.55 : 12)), ghost };
    }
    if (b === "over") return { ...base, ...furnace, heat: 0.45 + pushed * 0.3, over: unitStep((pushed - 1) * 4), jet: LID * pushed * (pushed > 1 ? 1.12 : 0.94), plate: 1, level: LID };
    if (b === "year") return { ...base, cool: 0, level: trial * unit };
    if (b === "moves") return { ...base, scale: 1 + shift / 100, level: swayed * unit };
    if (b === "curve") return { ...base, level: trial * unit };
    return base;
  }

  /** Points the scene at what the page says now. */
  function place() {
    const { p, list } = at.current, l = look.current;
    const i = Math.min(Math.max(0, list.length - 2), Math.floor(p));
    const x = list.length > 1 ? blend(pose(list[i]), pose(list[i + 1]), soft(unitStep(p - i))) : pose(list[0]);
    const { scale, ...rest } = x;
    Object.assign(l, rest);
    l.gap = narrow() ? 0.62 : 1.35; l.half = narrow() ? 0.23 : 0.45;
    l.tops = own.map((v) => v * unit * scale);
    const level = x.level / unit, floor = Math.max(FLOOR * level, Math.min(FLOOR * Math.max(...days) * scale, level));
    l.billed = own.map((v) => (a && v ? Math.max(v * scale, floor) : v * scale) * unit);
    scene.current?.redraw();
  }
  const latest = useRef(place);
  useEffect(() => { latest.current = place; place(); });
  const filled = own.filter(Boolean).length;
  useEffect(() => { look.current.shock++; }, [extra, filled]);
  const ready = !!a;
  // Two scenes above the bills come and go with the answer; keep whoever is at the bills where they were.
  const flowTop = useRef(0), lastY = useRef(0);
  useLayoutEffect(() => {
    const top = root.current!.querySelector<HTMLElement>(".flow")!.offsetTop, was = flowTop.current, y = lastY.current; // scrollY is already clamped if the page got shorter
    if (was && top !== was && y > was - innerHeight / 2) scrollTo({ top: y + top - was, behavior: "instant" });
    flowTop.current = top;
    dispatchEvent(new Event("scroll"));
  }, [ready]);

  useEffect(() => {
    const el = root.current!;
    const scroll = () => {
      const beats = [...el.querySelectorAll<HTMLElement>(".beat")], vh = innerHeight;
      flowTop.current = beats.at(-1)!.offsetTop; lastY.current = scrollY;
      let p = 0;
      beats.forEach((b, i) => {
        const r = b.getBoundingClientRect();
        if (r.top <= 1) p = i + unitStep((-r.top - Math.max(0, r.height - vh)) / vh);
      });
      p = Math.min(p, beats.length - 1);
      at.current = { p, list: beats.map((b) => b.dataset.beat as Beat) };
      // Scene text stays put and fades, so nothing slides under the nav.
      beats.forEach((b, i) => {
        const say = b.querySelector<HTMLElement>(":scope > .say");
        if (!say) return;
        const show = unitStep(1 - (Math.abs(p - i) - 0.12) / 0.22);
        say.style.opacity = String(show);
        say.toggleAttribute("data-on", show > 0.5);
      });
      const b = beats[Math.round(p)]?.dataset.beat as Beat;
      setBeat(b);
      document.documentElement.toggleAttribute("data-story", p < beats.length - 1.4);
      latest.current();
    };
    const frame = () => {
      const sc = scene.current;
      if (!sc) return;
      const l = look.current;
      if (grip.current) {
        const q = sc.project([narrow() ? 4 * l.gap : 6 * l.gap - 3.6, sc.now.level, l.half + 1.1]);
        grip.current.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
      }
      if (names.current) [...names.current.children].forEach((c, i) => {
        const q = sc.project([(i - 5.5) * l.gap, 0, l.half + 0.55]);
        (c as HTMLElement).style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,0)`;
      });
    };
    // Tabbing to a scene that has faded out brings it back.
    const focus = (e: FocusEvent) => {
      const say = (e.target as HTMLElement).closest<HTMLElement>(".say");
      if (!say || say.hasAttribute("data-on")) return;
      const b = say.parentElement!;
      scrollTo({ top: b.getBoundingClientRect().top + scrollY + (b.offsetHeight - innerHeight) / 2, behavior: "instant" });
    };
    scroll();
    scene.current = startScene(canvas.current!, look.current, calm(), frame);
    el.dataset.gl = scene.current ? "on" : "off";
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", scroll);
    el.addEventListener("focusin", focus);
    const sizes = new ResizeObserver(scroll);
    sizes.observe(el);
    return () => { removeEventListener("scroll", scroll); removeEventListener("resize", scroll); el.removeEventListener("focusin", focus); sizes.disconnect(); document.documentElement.removeAttribute("data-story"); scene.current?.stop(); scene.current = null; };
  }, []);

  // Holding the switch pushes the load up.
  const raf = useRef(0);
  const release = () => { held.current = false; };
  const hold = () => {
    held.current = true;
    let was = performance.now();
    const step = (now: number) => {
      if (!held.current) return;
      const dt = Math.min(0.05, (now - was) / 1000);
      was = now;
      setLoad((x) => Math.min(1.35, x + dt * 0.36));
      raf.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => {
    addEventListener("pointerup", release); addEventListener("pointercancel", release); addEventListener("blur", release);
    return () => { cancelAnimationFrame(raf.current); settling.current?.pause(); removeEventListener("pointerup", release); removeEventListener("pointercancel", release); removeEventListener("blur", release); };
  }, []);

  const nearest = (c: number) => a!.options.reduce((x, o) => (Math.abs(o.contract - c) < Math.abs(x - c) ? o.contract : x), a!.options[0].contract);
  const take = (c: number) => { settling.current?.pause(); onTry(c); };
  const drag = (e: Press) => {
    if (!a || !scene.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { from, dir } = scene.current.ray(e.clientX, e.clientY);
    take(nearest((from[1] + (dir[1] * (look.current.half + 1.1 - from[2])) / dir[2]) / unit));
  };
  const settle = () => {
    if (!a) return;
    settling.current?.pause();
    if (calm()) return onTry(a.advice.contract);
    const o = { c: trial };
    settling.current = animate(o, { c: a.advice.contract, duration: 1900, ease: "outElastic(1,.6)", onUpdate: () => onTry(nearest(o.c)), onComplete: () => onTry(a.advice.contract) });
  };
  const point = (e: Press) => {
    if (e.pointerType === "touch") return;
    const r = canvas.current!.getBoundingClientRect();
    look.current.pointer = [(2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height];
    let hit = -1;
    if (beat === "year" && scene.current) {
      const { from, dir } = scene.current.ray(e.clientX - r.left, e.clientY - r.top);
      const k = (look.current.half - from[2]) / dir[2], x = from[0] + dir[0] * k, y = from[1] + dir[1] * k;
      const i = Math.round(x / look.current.gap + 5.5);
      if (i >= 0 && i < 12 && y > 0 && y < look.current.tops[i] + 0.4) hit = i;
    }
    look.current.hover = hit;
    setOver(hit < 0 ? null : hit);
  };
  const slot = a ? Math.max(0, a.options.findIndex((o) => o.contract === trial)) : 0;
  const hist = over !== null && t && beat === "year" ? t.rows[over] : null;
  const labels: Partial<Record<Beat, string>> = { over: `Contract ${contract.toLocaleString("en-IN")}`, ...(a && { year: kva(trial), pay: kva(a.advice.contract), moves: kva(swayed), curve: kva(trial), bills: kva(a.advice.contract) }) };
  const pull = beat === "year" || beat === "curve";
  const kase = a?.cases.find((c) => c.change === shift);
  const moved = a && a.verdict !== "keep";

  return (
    <div className="story" ref={root} data-beat={beat} onPointerMove={point} onPointerLeave={() => { look.current.pointer = null; look.current.hover = -1; setOver(null); }}>
      <div className="world"><div className="stage">
        <canvas ref={canvas} aria-hidden="true" onPointerDown={(e) => { if (e.button === 0 && e.pointerType !== "touch" && beat === "hero") hold(); }} />
        <div className="scrim" />
        <div className="months" ref={names} aria-hidden="true">{drafts.map((d, i) => <span key={d.month} className={over === i ? "on" : ""}>{monthName(d.month).slice(0, 3)}</span>)}</div>
        <div className={pull ? "grip pull" : "grip"} ref={grip} aria-hidden="true" data-show={labels[beat] ? "" : undefined}>
          <div onPointerDown={(e) => { if (pull) e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={drag}>
            {pull && <svg viewBox="0 0 24 24"><path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5" /></svg>}{labels[beat]}
          </div>
        </div>
        {hist && <p className="peek" aria-hidden="true"><b>{monthName(hist.month)}</b> Reached {kva(own[over!])}. Billed for {kva(hist.billed)}.{hist.penalty > 0 && <> <i>{inr(hist.penalty)} excess.</i></>}</p>}
      </div></div>

      <section className="beat" data-beat="hero" aria-labelledby="h"><div className="say">
        <div className="copy">
          <h1 id="h">Your factory may be paying for power it never uses</h1>
          <p className="lead">On an MSEDCL high-tension line you pay for a contract demand, used or not. Put in 12 bills and see the figure that costs you least.</p>
          {start}
        </div>
        <div className="push">
          {meter(load, (
            <div className="gauge" style={{ "--c": 1 / 1.35, "--f": FLOOR / 1.35 } as CSSProperties}>
              <input type="range" min={0} max={135} value={Math.round(load * 100)} onChange={(e) => setLoad(Number(e.target.value) / 100)} aria-label="Power the factory draws" aria-valuetext={`${kva(read(load).drawn)}, contract demand ${kva(contract)}`} />
              <span className="g75">75%</span><span className="g100">Contract {contract.toLocaleString("en-IN")}</span>
            </div>
          ))}
          <Magnet wrapperClassName="mag" padding={40} magnetStrength={7} maxOffset={9}>
            <button className="hold" onPointerDown={(e) => { if (e.button === 0) { e.preventDefault(); hold(); } }} onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); hold(); } }} onKeyUp={release} onBlur={release} onContextMenu={(e) => e.preventDefault()}>Hold to push the load</button>
          </Magnet>
        </div>
      </div></section>

      <section className="beat" data-beat="light" aria-labelledby="b1"><div className="say">
        <div className="copy">
          <h2 id="b1">Switch it off. Still pay for 75%.</h2>
          <p className="lead">Shut the machines down. <b className="k-cold">Lilac</b> is power you are billed for anyway.</p>
        </div>
        {meter(running, (
          <div className="switches" role="group" aria-label="Machines">
            {MACHINES.map((m, i) => <button key={m.name} role="switch" aria-checked={on[i]} onClick={() => setOn(on.map((x, j) => (j === i ? !x : x)))}><i />{m.name}</button>)}
          </div>
        ), true)}
      </div></section>

      <section className="beat" data-beat="over" aria-labelledby="b2"><div className="say">
        <div className="copy">
          <h2 id="b2">Break the line. Pay 2½ times.</h2>
          <p className="lead">Every kVA over contract costs {inr(rate * (1 + EXCESS))} instead of {inr(rate)}.</p>
        </div>
        {meter(pushed, (
          <div className="more">
            <ClickSpark sparkColor={["#ffc15a", "#fff0da", "#ff6a2b"]} sparkCount={18} sparkRadius={110} sparkSize={18} shape="streak" gravity={0.7} duration={800} randomness={0.8} glow={0.6}>
              <button className="hold" onClick={() => setExtra(extra >= 4 ? 0 : extra + 1)}>{extra >= 4 ? "Shut them down" : extra ? "Start another" : "Start one more machine"}</button>
            </ClickSpark>
          </div>
        ))}
      </div></section>

      <section className="beat" data-beat="year" id="year" aria-labelledby="b3"><div className="say">
        <div className="copy">
          <h2 id="b3">{demo ? "Twelve months. One level." : "Your twelve months."}</h2>
          {a && t ? (
            <div className="desk">
              <p className="lead">Drag the level. <b className="k-fire">Fire</b> is the charge for going over. <b className="k-cold">Lilac</b> is paid for, never used.</p>
              <p className="cost"><b>{inr(t.cost)}</b> a year for demand, with duty{t.incentive > 0 && ", less load factor incentive"}</p>
              <label htmlFor="try" className="sr">Contract demand to try</label>
              <input id="try" type="range" min={0} max={a.options.length - 1} value={slot} aria-valuetext={`${kva(trial)}, ${inr(t.cost)} a year`} onChange={(e) => take(a.options[Number(e.target.value)].contract)} />
              <dl className="reads">
                <div className="k-fire"><dt>Burning</dt><dd>{short(t.penalty)}</dd></div>
                <div className="k-cold"><dt>Never used</dt><dd>{short(unused)}</dd></div>
                <div><dt>Months over</dt><dd>{t.over} of 12</dd></div>
              </dl>
              <button className="btn" onClick={settle}>{trial === a.advice.contract ? "That’s the one" : "Find the level"}</button>
            </div>
          ) : <p className="lead">{filled ? `${filled} of 12 months are in. Each bill you add raises a pillar.` : "Each bill you add raises a pillar here."} <a href="#bills">Add your bills</a></p>}
        </div>
      </div></section>

      <section className="beat" data-beat="pay" aria-label="The answer"><div className="say"><div className="copy">{answer(beat === "pay")}</div></div></section>

      {a && s && kase && (
        <section className="beat" data-beat="moves" aria-labelledby="b5"><div className="say"><div className="copy">
          <h2 id="b5">And if next year is different?</h2>
          <div className="desk">
            <p className="cost" role="status"><b className={moved && kase.saving < 0 ? "k-fire" : ""}>{inr(moved ? Math.abs(kase.saving) : kase.now)}</b>{moved ? <>{kase.saving < 0 ? "lost" : "saved"} in the first year at {kva(a.pick.contract)}</> : <>a year at {kva(s.contract)}</>}</p>
            <div className="steps" role="group" aria-label="Demand next year">
              {CASES.map((c) => <button key={c} aria-pressed={c === shift} onClick={() => setShift(c)}>{c === 0 ? "Same" : `${c > 0 ? "+" : "−"}${Math.abs(c)}%`}</button>)}
            </div>
            <p className="lead">{shift === 0 ? "Demand and units as they were." : `Demand and units ${Math.abs(shift)}% ${shift > 0 ? "higher" : "lower"}.`} {moved ? kase.over : kase.nowOver} of 12 months go over.{(moved ? kase.over : kase.nowOver) >= FORCED_AT && <> Three in a financial year lets MSEDCL <a href="/rules#three">raise your contract</a>.</>}</p>
          </div>
        </div></div></section>
      )}

      {a && s && t && (
        <section className="beat" data-beat="curve" aria-labelledby="b6"><div className="say"><div className="copy">
          <div>
            <h2 id="b6">Every level, priced</h2>
            <p className="cost"><b>{inr(t.cost)}</b>{Math.abs(t.cost - a.now.cost) < 0.5 ? "a year, as now" : `a year, ${inr(Math.abs(t.cost - a.now.cost))} ${t.cost < a.now.cost ? "less" : "more"} than now`}</p>
          </div>
          <Curve a={a} current={s.contract} value={trial} onTry={take} />
        </div></div></section>
      )}

      <div className="beat flow" data-beat="bills">{bills}</div>
    </div>
  );
}
