"use client";
import { useEffect, useMemo, useState } from "react";
import { blankYear, monthName, readDrafts, readSaved, readSettings, type Draft, type Saved, type SettingsDraft } from "@/lib/bills";
import { DEMO_DRAFTS, DEMO_SETTINGS } from "@/lib/demo";
import { analyse, powerFactor, yearCost } from "@/lib/engine";
import { inr, kva, short } from "@/lib/format";
import { CHECKED, FORCED_AT, LT_LIMIT } from "@/lib/tariff";
import { BillForm } from "./BillForm";
import { Curve } from "./Curve";
import { Dial } from "./Dial";

const KEY = "demandfit-v1";
const DEMO: Saved = { drafts: DEMO_DRAFTS, settings: DEMO_SETTINGS };
const fresh = (): Saved => {
  const n = new Date();
  return { drafts: blankYear(new Date(Date.UTC(n.getFullYear(), n.getMonth() - 1, 1)).toISOString().slice(0, 7)), settings: { ...DEMO_SETTINGS, contract: "", prompt: false } };
};
const store = (v: Saved | null) => {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the bills just aren't kept */ }
};
const load = () => {
  try { return readSaved(localStorage.getItem(KEY)); } catch { return null; }
};

export function Workbench() {
  const [demo, setDemo] = useState<Saved>(DEMO);
  const [mine, setMine] = useState<Saved | null>(null);
  const [tried, setTried] = useState<number | null>(null);
  useEffect(() => {
    // Saved bills exist only in the browser, so they load after the static page.
    const saved = load();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setMine(saved);
  }, []);

  const isDemo = !mine;
  const { drafts, settings: sd } = mine ?? demo;
  const { months, problems } = useMemo(() => readDrafts(drafts), [drafts]);
  const { settings: s, errors } = useMemo(() => readSettings(sd), [sd]);
  const a = useMemo(() => (s && !problems.length ? analyse(months, s) : null), [months, problems, s]);

  const update = (v: Saved) => {
    if (mine) { setMine(v); store(v); } else setDemo(v);
    setTried(null);
  };
  const useMine = () => {
    setMine(load() ?? fresh());
    setTried(null);
    setTimeout(() => {
      document.getElementById("bills")?.scrollIntoView();
      document.querySelector<HTMLInputElement>(".settings input")?.focus({ preventScroll: true });
    }, 0);
  };

  const peak = a ? Math.max(...months.map((b) => Math.max(b.md, b.night))) : 0;
  const trial = a && s ? (tried ?? a.advice.contract) : 0;
  const t = useMemo(() => (a && s ? yearCost(months, trial, s) : null), [a, s, months, trial]);
  const pf = a && s ? powerFactor(months, s) : null;
  const slot = a ? a.options.findIndex((o) => o.contract === trial) : 0;
  const change = !!a && a.verdict !== "keep";

  return (
    <>
      <section className="hero wrap">
        <div className="pitch">
          <h1>Find the contract demand that costs your factory least</h1>
          <p className="lead">For high-tension industry on MSEDCL, Maharashtra. Put in 12 bills. We re-price your year at every contract demand, under the tariff in force.</p>
          <div className="acts noprint">
            {isDemo ? <button className="btn" onClick={useMine}>Use my bills</button> : <a className="btn" href="#bills">Edit my bills</a>}
            {a && <button className="btn quiet" onClick={() => window.print()}>Print or save as PDF</button>}
          </div>
          <div className="plate" aria-live="polite">
            <p className="tag">{isDemo ? "Demo factory. Synthetic figures" : "Your factory"}</p>
            {a && s ? (
              <>
                <p className="verdict">{change ? <>{a.verdict === "lower" ? "Lower" : "Raise"} it from {s.contract.toLocaleString("en-IN")} to <b>{kva(a.pick.contract)}</b></> : <>Don’t change. Stay at <b>{kva(s.contract)}</b></>}</p>
                <p>{change ? <>Saves <b className="good">{inr(a.saving)}</b> in the first year, after {inr(a.fee)} in fees, if that year is like these 12 months.</> : a.pick.contract === s.contract ? <>No other figure we would recommend costs less on average when demand moves.</> : <>The best we found, {kva(a.pick.contract)}, would {a.saving > 0 ? <>save only {inr(a.saving)}</> : <>lose {inr(-a.saving)}</>} in the first year after fees{a.saving >= 10_000 ? ", and not reliably" : ""}.</>}</p>
                {a.now.over >= FORCED_AT && !change && <p className="hot"><b>But you went over {a.now.over} times.</b> MSEDCL can raise it without asking you.</p>}
                {a.verdict === "lower" && months.some((b) => !b.night) && <p><b>First check</b> that A Zone (night) MD stayed below {kva(a.pick.contract)}. Some months are blank, so we took it as lower.</p>}
                {a.advice.incentive > 0 && change && <p className="fine">Counts {inr(a.advice.incentive)} of load factor incentive, the one figure <a href="/rules#accuracy">we could not check on a real bill</a>.</p>}
              </>
            ) : <p className="verdict">Your answer appears here once 12 months and your contract demand are in.</p>}
          </div>
        </div>
        <div className="panel">
          <i /><i /><i /><i />
          {a && s && t ? (
            <>
              <Dial contract={trial} peak={Math.round(peak)} top={Math.max(peak, s.contract) * 1.12} />
              <div className="try noprint">
                <label htmlFor="try">Try a contract demand <output>{kva(trial)}</output></label>
                <input id="try" type="range" min={0} max={a.options.length - 1} value={slot} aria-valuetext={`${kva(trial)}, ${inr(t.cost)} a year`} onChange={(e) => setTried(a.options[Number(e.target.value)].contract)} />
              </div>
              <dl className="reads">
                <div><dt>Demand cost, a year</dt><dd>{inr(t.cost)}</dd></div>
                <div><dt>Months over</dt><dd className={t.over ? "hot" : ""}>{t.over} of 12</dd></div>
                <div><dt>Against now</dt><dd>{Math.abs(t.cost - a.now.cost) < 0.5 ? "the same" : t.cost < a.now.cost ? inr(a.now.cost - t.cost) + " less" : inr(t.cost - a.now.cost) + " more"}</dd></div>
              </dl>
              <ul className="key"><li className="k-red">highest demand</li><li className="k-cob">contract demand</li><li className="k-brass">75% billed anyway</li></ul>
            </>
          ) : <div aria-hidden="true"><Dial contract={100} peak={0} top={100} /></div>}
        </div>
      </section>

      <BillForm key={isDemo ? "demo" : "mine"} drafts={drafts} settings={sd} problems={problems} errors={errors} demo={isDemo}
        onDrafts={(d: Draft[]) => update({ drafts: d, settings: sd })} onSettings={(x: SettingsDraft) => update({ drafts, settings: x })}
        onMine={useMine} onDemo={() => { setMine(null); setDemo(DEMO); setTried(null); }} onClear={() => { store(null); setMine(fresh()); setTried(null); }} />

      {a && s && (
        <div className="result" id="result">
          <section className="wrap" aria-labelledby="why">
            <h2 id="why">What your year would have cost</h2>
            <p className="lead">
              {a.flat.length > 1
                ? <>On these bills, anything from {a.flat[0].toLocaleString("en-IN")} to {kva(a.flat.at(-1)!)} cost the same. {a.pick.contract.toLocaleString("en-IN")} holds up best if demand moves.</>
                : <>On these bills the cheapest was {kva(a.cheapest.contract)}.{a.pick.contract !== a.cheapest.contract && <> {a.pick.contract.toLocaleString("en-IN")} holds up better if demand moves.</>}</>}
              {" "}Too high and you pay for 75% of it regardless. Too low and each kVA over costs 2½ times as much.
            </p>
            <Curve a={a} current={s.contract} />
            <p className="fine">Demand charge, excess charge and load factor incentive, with duty. Energy is left out: it is the same at every contract demand.</p>
          </section>

          <section className="wrap" aria-labelledby="moves">
            <h2 id="moves">If your demand rises or falls</h2>
            <div className="scroll" tabIndex={0} role="region" aria-labelledby="moves">
              <table className="data">
                <thead><tr><th scope="col">Demand and units</th>{a.pick.contract !== s.contract && <th scope="col">First-year saving</th>}<th scope="col">At {kva(s.contract)}</th>{a.pick.contract !== s.contract && <><th scope="col">At {kva(a.pick.contract)}</th><th scope="col">Months over</th></>}</tr></thead>
                <tbody>
                  {a.cases.map((c) => (
                    <tr key={c.change} className={c.change === 0 ? "same" : ""}>
                      <th scope="row">{c.change === 0 ? "As it was" : `${Math.abs(c.change)}% ${c.change > 0 ? "higher" : "lower"}`}</th>
                      {a.pick.contract !== s.contract && <td className={c.saving >= 0 ? "good" : "hot"}>{c.saving >= 0 ? inr(c.saving) : `${inr(-c.saving)} worse`}</td>}
                      <td>{inr(c.now)}</td>
                      {a.pick.contract !== s.contract && <><td>{inr(c.pick)}</td><td className={c.over >= FORCED_AT ? "hot" : ""}>{c.over}</td></>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {a.pick.contract !== s.contract && a.cases.some((c) => c.over >= FORCED_AT) && <p className="fine">Three or more months over in a financial year lets MSEDCL <a href="/rules#three">raise your contract demand</a>.</p>}
          </section>

          <section className="wrap" aria-labelledby="mm">
            <h2 id="mm">Month by month{change && `, at ${kva(a.pick.contract)}`}</h2>
            <div className="scroll" tabIndex={0} role="region" aria-labelledby="mm">
              <table className="data">
                <thead><tr><th scope="col">Month</th><th scope="col">Recorded</th><th scope="col"><a href="/rules#billing">Billed</a></th><th scope="col">Why</th><th scope="col"><a href="/rules#rates">Demand charge</a></th><th scope="col"><a href="/rules#excess">Excess</a></th><th scope="col"><a href="/rules#lf">Load factor</a></th><th scope="col"><a href="/rules#lf">Incentive</a></th></tr></thead>
                <tbody>
                  {a.advice.rows.map((r, i) => (
                    <tr key={r.month}><th scope="row">{monthName(r.month)}</th><td>{months[i].md.toLocaleString("en-IN")}</td><td>{r.billed.toLocaleString("en-IN")}</td><td>{{ recorded: "as recorded", "11 months": "75% of highest", "75% floor": "75% of contract" }[r.why]}</td><td>{inr(r.demand)}</td><td className={r.penalty ? "hot" : ""}>{r.penalty ? inr(r.penalty) : "–"}</td><td>{Math.floor(r.lf)}%</td><td>{r.incentive ? inr(r.incentive) : "–"}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr><th scope="row">Year</th><td /><td /><td /><td>{inr(a.advice.demand)}</td><td>{inr(a.advice.penalty)}</td><td /><td>{inr(a.advice.incentive)}</td></tr></tfoot>
              </table>
            </div>
            <p className="fine">Before duty and prompt payment discount. {change && <>At {kva(s.contract)} now: demand {inr(a.now.demand)}, excess {inr(a.now.penalty)}, incentive {inr(a.now.incentive)}.</>}</p>
          </section>

          <section className="wrap two">
            <div>
              <h2 id="pf">Power factor</h2>
              {pf ? (
                <>
                  <p className="big">{pf.cost > 0.5 ? short(pf.cost) : "₹0"}</p>
                  <p>{pf.cost > 0.5 ? <>is about what months below {pf.target} cost you, out of {pf.months}: {Math.round(pf.units).toLocaleString("en-IN")} extra kVAh. Your average was {pf.pf.toFixed(3)}. MSEDCL charges HT by kVAh, so <a href="/rules#pf">there is no separate penalty</a>.</> : <>lost. Your power factor averages {pf.pf.toFixed(3)}, so there is nothing worth fixing.</>}</p>
                  {pf.cost > 0.5 && <p className="fine">At energy and wheeling rates with duty. Time-of-day and fuel charges are left out. A better power factor would also lower your recorded kVA, which is not counted here.</p>}
                </>
              ) : <p>Add kWh to your bills to see what poor power factor costs you.</p>}
            </div>
            <div>
              <h2 id="next">{change ? "Before you apply" : "Keep an eye on"}</h2>
              <ul>
                {a.now.over >= FORCED_AT && <li><b>You went over {a.now.over} times.</b> MSEDCL can <a href="/rules#three">raise your contract demand</a> itself.</li>}
                {change && a.verdict === "lower" && <li>MSEDCL must <a href="/rules#change">give effect to a reduction</a> by the second billing cycle.</li>}
                {change && a.verdict === "lower" && <li>Plan new machines first. Going back up can cost more than the {inr(a.fee)} fee.</li>}
                {change && a.verdict === "lower" && a.pick.contract <= LT_LIMIT && <li>At {LT_LIMIT} kVA or less, the normal supply is low tension. Ask MSEDCL whether you would stay on HT.</li>}
                {change && a.verdict === "raise" && <li><b>Get MSEDCL’s quote first.</b> Raising it can need paid works, and above 3,000 kVA a higher voltage. Add the quote above and check again.</li>}
                {a.advice.rows.every((r) => r.lf < 76) && <li>No month gets far enough past 75% load factor to earn the <a href="/rules#lf">incentive</a>.</li>}
                {!s.prompt && <li>Paying within 7 days takes 1% off the bill and is needed for the <a href="/rules#lf">incentive</a>.</li>}
                {!change && <li>Check again after each April’s rate change, or when you add or stop a machine.</li>}
                <li>Not for plants with <a href="/rules#not">solar, open access or captive power</a>, or on the single-shift discount.</li>
              </ul>
            </div>
          </section>
          <p className="wrap printonly">Demandfit report{isDemo ? ", demo factory, synthetic figures" : ""}. MSEDCL HT-I A, {s.year} rates. Sources: MERC Case 75 of 2025 (25 March 2026), MERC Case 217 of 2024 (28 March 2025), Supply Code and SoP Regulations 2021. Tariff checked {CHECKED}. An estimate, not a bill.</p>
        </div>
      )}
    </>
  );
}
