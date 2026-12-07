import type { Metadata } from "next";
import { CHECKED, CLAUSES } from "@/lib/tariff";

export const metadata: Metadata = { title: "Rules and accuracy" };

export default function Rules() {
  return (
    <div className="wrap rules">
      <h1>The rules we use, and how far to trust the answer</h1>
      <p className="lead">Read from the orders themselves on {CHECKED}, for MSEDCL tariff HT-I A.</p>
      <div className="clauses">
        {CLAUSES.map((c) => (
          <article key={c.id} id={c.id}>
            <h2>{c.title}</h2>
            <p>{c.plain}</p>
            {c.quote && <blockquote>“{c.quote}”</blockquote>}
            <p className="src"><a href={c.url} rel="noreferrer">{c.source}</a> (large PDF)</p>
          </article>
        ))}
      </div>

      <section id="accuracy" aria-labelledby="acc">
        <h2 id="acc">How accurate it is</h2>
        <p>MSEDCL publishes a few real bills with the names hidden. We checked the engine against all six HT-I A bills we found, from three factories.</p>
        <table className="data">
          <caption className="sr">Engine results against six published bills</caption>
          <thead><tr><th scope="col">What</th><th scope="col">Result</th></tr></thead>
          <tbody>
            <tr><th scope="row">Billed demand and demand charge</th><td>6 of 6 exact</td></tr>
            <tr><th scope="row">Energy and wheeling rates</th><td>6 of 6, to the rupee</td></tr>
            <tr><th scope="row">Excess demand charge</th><td>1 of 1 exact: 63 kVA over, ₹61,425. The other five had none</td></tr>
            <tr><th scope="row">Load factor</th><td>4 of 4 without a solar set-off worth counting</td></tr>
            <tr><th scope="row">Load factor incentive</th><td><b>Not checked.</b> None of the six earned it. We follow the order’s wording</td></tr>
            <tr><th scope="row">The recommendation itself</th><td><b>Not tested</b> on a real factory’s later bills. We found no public history to test it on</td></tr>
          </tbody>
        </table>
      </section>

      <section aria-labelledby="pick">
        <h2 id="pick">How we pick</h2>
        <ul>
          <li>We re-price your 12 months at each contract demand, as if the year repeats.</li>
          <li>We do it five times: your demand as it was, and 5% and 10% lower and higher. The pick has the lowest average cost among figures that also saved money on your past bills. Those five cases are our choice, not a forecast.</li>
          <li>A figure you would have gone over three times, or by more than 20% in any month, is never picked.</li>
          <li>We say “don’t change” unless the first year saves at least ₹10,000 after fees, both on your past bills and on that average. If you already go over three times a year, any saving counts.</li>
        </ul>
      </section>

      <section aria-labelledby="assume">
        <h2 id="assume">What we had to assume</h2>
        <ul>
          <li><b>Night demand.</b> The order sets no hours for the 150% charge, so we apply it to A Zone (00:00–06:00) too. Leave that column empty to ignore it.</li>
          <li><b>Incentive.</b> We work it out on plain energy charges, without time-of-day or fuel charges, and on whole points.</li>
          <li><b>Duty.</b> Electricity duty is added to demand and excess charges, as on the published bills, but not taken off the incentive.</li>
          <li><b>Hours counted.</b> The tariff schedule says 06:00–22:00, but current bills count everything except A Zone. We use the figure on your bill.</li>
        </ul>
      </section>

      <section aria-labelledby="not">
        <h2 id="not">Not covered yet</h2>
        <p>Rooftop solar, open access, captive power, the single-shift discount, seasonal industry (HT-I B), new connections with under 12 months of bills, other states, and Mumbai’s other suppliers. The answer would be wrong for these.</p>
      </section>
    </div>
  );
}
