# Tariff evidence (checked 2026-12-07)

MSEDCL's tariff page still listed the 25 March 2026 order as the latest on that date.

| Rule | Text | Source |
|---|---|---|
| Rates from 1 Apr 2026, HT I(A) | Rs 650/kVA/month; energy Rs 8.44/kVAh; wheeling Rs 0.81/kVAh (EHV none) | MERC Case 75 of 2025, 25 Mar 2026, p. 100 |
| Rates from 1 Apr 2027 | Rs 700; Rs 8.23; Rs 0.82 | same, FY 2027-28 table |
| What else stands | "All other parts of the MYT Order remain unchanged." | same, p. 90 |
| Billing demand | Highest of: actual MD; "75% of the highest Billing Demand recorded during the preceding eleven months, subject to the limit of Contract Demand"; 75% of contract demand | MERC Case 217 of 2024, 28 Mar 2025, p. 787 |
| Reset | "In case of a change in Contract Demand, the above period will be reckoned from the month following the month in which the change of Contract Demand is effected." | p. 788 |
| Hours counted | Schedule p. 788 says 0600-2200; ruling 7.28.11 (p. 611) says 0600-2400 once ToD meters are set. July 2026 bills use "except A Zone" (00:00-06:00), so we ask for that figure | p. 611, 788; bills |
| Excess | "billed at the applicable Demand Charge rate for the Demand actually recorded, and also be charged an additional amount at the rate of 150% of the applicable Demand Charge (only for the Demand in excess of the Contract Demand)" | p. 785 |
| Load factor incentive | 0.75% of energy charges per point from 75% to 85%, then 1% per point, at most 15%; paid within 7 days, no arrears; none in a month contract demand is exceeded | p. 784-785 |
| Forced revision | Three times in a financial year: MSEDCL asks you to regularise, else revises "to the highest recorded Maximum Demand in that Financial Year" | Supply Code and SoP Regs 2021, 7.6 |
| Also | "more than three occasions during a calendar year", 15 days' notice | Case 217, p. 785 |
| Time to change | Reduction takes effect by the second billing cycle | SoP Regs 2021, service table |
| Fee | Rs 2,780 (HT to 33 kV), Rs 5,650 (EHV), GST extra (we assume 18%) | Case 217, Table 459, p. 702 |
| Raising it | Works at schedule rates if any are needed | Supply Code 7.6; p. 694 note |

**Corrections to our research.** The "twice per billing cycle, 3 days' notice" rule was a COVID direction that lapsed on
31 July 2020. The 150% wording from 2016 is unchanged and now confirmed.

**Not settled.** (1) Whether demand above contract at night (00:00-06:00) pays the 150%: the text sets no hours, so we count
it. (2) The incentive's base: we use plain energy charges, without ToD or FAC. (3) Whether the Rs 2,780 fee is what each
circle office collects for a revision.

## Engine against published bills
MSEDCL publishes six redacted HT-I A bills (three factories). All six match on billed demand, demand charge, energy and
wheeling; the one with an excess matches it (63 kVA, Rs 61,425). Load factor matches where there is no solar set-off, using
kVAh. None earned a load factor incentive, so **that amount is unchecked**. Values are in `tests/bills.fixture.ts`.
No 12-month history was found to test the recommendation itself on.
