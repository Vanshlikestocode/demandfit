# Architecture

Static Next.js export. No server, accounts, analytics or cookies.

- `src/lib/tariff.ts`: every rate and clause, with source and date. The only file to edit when the tariff changes.
- `src/lib/engine.ts`: pure functions. `yearCost` (replay), `analyse` (search, stress cases, verdict).
- `src/lib/bills.ts`: CSV and form validation (the trust boundary), also applied to what is read back from localStorage.
- `src/lib/scene.ts`: the WebGL2 furnace and skyline, one fragment shader. Knows nothing about tariffs.
- `src/components/Story.tsx`: the scenes; turns scroll, bills and the level into what `scene.ts` draws.
- `src/components/`: the rest of the UI. `react-bits/` is vendored, see its LICENSE.md.

Bills are kept in this browser's localStorage until "Clear"; they are never sent anywhere (the CSP allows only same-origin).

## The model
For contract demand C and each month with recorded demand M (outside 00:00-06:00), night demand N, units E:

    billed   = round(max(M, min(75% x highest M of the other 11 months, C), 75% x C))
    excess   = max(0, max(M, N) - C)
    demand   = billed x R + 1.5 x R x excess
    LF       = E / (C x (hours - interruptions)); incentive only if excess = 0 and paid in 7 days
    cost     = demand x (1 + duty - 1% if paid in 7 days) - incentive x 99%

- The year is treated as repeating, so one month's peak also affects the 11 that follow it.
- A contract demand exceeded 3+ times in the year is never recommended (Supply Code 7.6), nor one exceeded by over 20%.
- The pick passes the saving test below and has the lowest average cost over demand -10%, -5%, same, +5%, +10%.
- "Don't change" unless the first-year net saving is at least Rs 10,000 both on the past year and on that average.
