# Demandfit PRD

**User.** Owner, plant head or accountant of a factory on an MSEDCL high-tension connection (tariff HT-I A), Maharashtra.
**Job.** "Which contract demand should we pay for, what would it save, and is it safe to change?"

## v1
- Type 12 months or import a CSV. Everything runs in the browser.
- Replay the year at every contract demand: demand charge, excess charge, load factor incentive, electricity duty.
- Show the cheapest, the pick, the first-year saving after fees, and the result if demand moves up to 10% either way.
- Say "don't change" when that is right. Show the clause behind each charge. Printable report.
- Show the cost of poor power factor in kVAh, never as a penalty (there is none for HT in Maharashtra).

**Out of v1:** bill PDF reading, rooftop solar net metering, open access, captive power, single-shift discount, seasonal
(HT-I B), other states, other Mumbai suppliers, Hindi and Marathi.

## Payer and price
Rs 999 an analysis. Planned: Rs 499/month monitoring; Rs 2,999/month white-label. No payment flow yet.

## Edge, re-checked 2026-12-07
| Rival | What they do | Where Demandfit is better | Where it isn't |
|---|---|---|---|
| Zerowatt, Rs 14,999 | One-off consulting service | 15x cheaper, instant | They visit the plant |
| VoltSpark, free | Flags overshoot | Recommends a contract demand | Free |
| **Konduktor, free** (found 2026-12-07) | Emailed bill check in 2 working days for any Indian DISCOM, covering contract demand. Its paid monitoring system has a contract-demand optimiser | Instant; bills never leave the browser (Konduktor may train on them); prices the load factor incentive and the 3-excess rule where its public guide says "about 5% above the highest MD" | **Free, reads PDFs, all states.** Rs 999 is not a price edge here |
| MSEDCL's own bill | Prints "Review your Contract Demand ... to save Demand Charges" | Gives the number and the saving | Free, and already in front of the user |

Konduktor does not kill the idea, but it weakens the Rs 999 price. Sell to auditors, who need a repeatable tool with their own
name on it, before selling to factories.

## The one-off problem
A factory needs this once or twice a year. Retention therefore rests on **auditor white-label (planned, not built)**: an
energy auditor's logo and contact on the report, many clients, a re-run after each April tariff step (the demand charge
goes 650, 700, 730, 750 through 2029-30).

## Metrics
Completed analyses; share with a "change" verdict; reports printed; saving found per analysis; auditors using it on 3+ clients.
**Month-6 kill line:** fewer than 100 paid analyses, or fewer than 5 auditor resellers.

## Risks
- The tariff is litigated and changes each April: rates live in one file with a "checked on" date shown to users.
- No published bill with a load factor incentive was found, so that rupee figure is checked against the text only.
