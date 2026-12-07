import { Workbench } from "@/components/Workbench";

export default function Home() {
  return (
    <>
      <Workbench />
      <section className="wrap price" id="price" aria-labelledby="price-h">
        <div>
          <h2 id="price-h">₹999 for each analysis</h2>
          <p className="lead">Free while we are starting out. There is nothing to pay on this site yet.</p>
        </div>
        <ul>
          <li><b>Planned: monthly watch, ₹499 a month.</b> Add each new bill and be told when the answer changes.</li>
          <li><b>Planned: for energy auditors, ₹2,999 a month.</b> Your name and logo on the report, for all your clients.</li>
        </ul>
      </section>
    </>
  );
}
