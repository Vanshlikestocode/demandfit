// Every rate used by the engine. Evidence: docs/TARIFF-EVIDENCE.md
export const CHECKED = "7 December 2026";

const ORDER_2026 = "https://www.mahadiscom.in/wp-content/uploads/2026/07/Tariff-Order_Case-No.-75-of-2025-dated-25th-March-2026.pdf";
const ORDER_2025 = "https://www.mahadiscom.in/consumer/wp-content/uploads/2025/08/MSEDCL-MYT-Order_Case_no_217-of-2024.pdf";
const SUPPLY_CODE = "https://www.mahadiscom.in/wp-content/uploads/2021/07/Gazette_Notification-.pdf";

export const RATES = {
  "2025-26": { demand: 600, energy: 8.68, wheeling: 0.74 },
  "2026-27": { demand: 650, energy: 8.44, wheeling: 0.81 },
  "2027-28": { demand: 700, energy: 8.23, wheeling: 0.82 },
} as const;
export type TariffYear = keyof typeof RATES;

export const FLOOR = 0.75;
export const EXCESS = 1.5;
export const PROMPT = 0.01;
export const GST = 0.18;
export const FEE = { ht: 2780, ehv: 5650 } as const;
export type Supply = keyof typeof FEE;
/** Exceeding contract demand this many times in a financial year lets MSEDCL raise it (Supply Code 7.6). */
export const FORCED_AT = 3;
/** Up to this, the Supply Code's normal supply is low tension. */
export const LT_LIMIT = 200;

export type Clause = { id: string; title: string; plain: string; quote?: string; source: string; url: string };
export const CLAUSES: Clause[] = [
  { id: "rates", title: "The rates", plain: "From 1 April 2026 HT-I A pays ₹650 per kVA of billed demand a month and ₹8.44 per kVAh, plus ₹0.81 per kVAh wheeling up to 33 kV. From 1 April 2027: ₹700, ₹8.23 and ₹0.82.", source: "MERC Case 75 of 2025, 25 March 2026, Annexure II", url: ORDER_2026 },
  { id: "billing", title: "Billed demand", plain: "You pay for the highest of three figures: the demand you recorded (00:00–06:00 is left out), 75% of your highest in the last 11 months (never more than contract demand), and 75% of contract demand.", quote: "75% of the highest Billing Demand recorded during the preceding eleven months, subject to the limit of Contract Demand", source: "MERC Case 217 of 2024, 28 March 2025, page 787", url: ORDER_2025 },
  { id: "excess", title: "Going over contract demand", plain: "All the demand you recorded is billed at the normal rate. Each kVA over contract demand then costs 150% more on top: ₹1,625 per kVA in all.", quote: "an additional amount at the rate of 150% of the applicable Demand Charge (only for the Demand in excess of the Contract Demand)", source: "MERC Case 217 of 2024, page 785", url: ORDER_2025 },
  { id: "lf", title: "Load factor incentive", plain: "Load factor is your units divided by contract demand × hours in the month. Above 75% you get 0.75% off energy charges per point, above 85% 1% per point, up to 15%. You must pay within 7 days with no arrears, and you lose it in any month you go over contract demand. A lower contract demand raises your load factor.", quote: "The total rebate will be subject to a ceiling of 15% of the Energy Charges", source: "MERC Case 217 of 2024, page 784", url: ORDER_2025 },
  { id: "three", title: "Three times over in a year", plain: "Go over three times in a financial year and MSEDCL asks you to raise contract demand. If you don’t, it sets it to your highest demand that year. We never recommend changing to a figure that would have done this.", source: "MERC Supply Code and SoP Regulations 2021, regulation 7.6", url: SUPPLY_CODE },
  { id: "change", title: "Changing it", plain: "You apply; MSEDCL must give effect to a reduction by the second billing cycle. The 11-month look-back restarts after the change. The processing charge is ₹2,780 (₹5,650 at EHV) plus GST, which we take as 18%. Raising it can also need paid works.", source: "SoP Regulations 2021; Case 217 of 2024, Table 459", url: ORDER_2025 },
  { id: "pf", title: "Power factor", plain: "HT bills are in kVAh, so there is no separate power factor penalty. A poor power factor simply makes you pay for more units.", source: "MERC Case 75 of 2025, 25 March 2026", url: ORDER_2026 },
];
