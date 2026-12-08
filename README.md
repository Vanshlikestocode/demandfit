# Demandfit

**[Try it live](https://demandfit.vercel.app)**: no sign-up needed.

[![Demandfit home page](docs/images/home.jpg)](https://demandfit.vercel.app)

![Demandfit in use](docs/images/in-use.jpg)

Which contract demand costs your factory least? For high-tension industry (HT-I A) on MSEDCL in Maharashtra, India.

Enter 12 electricity bills, or import a CSV. Demandfit re-prices the year at every contract demand under the tariff in force
(MERC Case 75 of 2025, from 1 April 2026), shows the cheapest, the saving after fees, and what happens if demand rises or
falls. It says "don't change" when that is right. Everything runs in the browser; bills are never uploaded.

- What it is based on: [docs/TARIFF-EVIDENCE.md](docs/TARIFF-EVIDENCE.md)
- Checked against six real bills MSEDCL publishes. The load factor incentive amount and the recommendation itself are not yet
  checked against real bills.
- Not for rooftop solar, open access, captive power, single-shift or seasonal connections.

## Run

    npm install
    npm run dev      # http://localhost:3913
    npm test && npm run lint && npm run types
    npm run build && npm run e2e

When the tariff changes, edit `src/lib/tariff.ts` only. Not connected with MSEDCL or MERC. MIT licence, except
`src/components/react-bits/`, which is MIT + Commons Clause.
