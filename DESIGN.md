# Design

1. **Product.** Tells a factory which contract demand costs least.
2. **Users.** Plant head or accountant, at a desk with a stack of bills, once or twice a year; opens the link on a phone first.
3. **Industry.** Indian HT power. They trust panel meters, rating plates and the MSEDCL bill's own words.
4. **Personality.** Exact, sturdy, calm. Must not feel like a green-energy start-up.
5. **Colour.** Inside an induction furnace. Soot plum ground, molten orange, white heat, copper level.
   **Fire = above contract. Lilac = paid for, never used. Copper = contract demand.** Bills and tables are warm paper.
6. **Type.** Sofia Sans Extra Condensed, heavy, for headings and figures; Sofia Sans for reading. Tabular figures.
7. **References.** Foundry melts; doomscalise.com for one continuous scene the visitor drives.
8. **Components.** Scene, load meter, level handle and slider, month pillars, verdict plate, steps, cost curve, one-bill sheet, bill grid, print sheet.
9. **Information.** The problem, what causes it (two things you set off yourself), your year, the answer, next year, every level, your bills, the working.
10. **Signature.** **The melt**: twelve months rise from it as pillars, and dragging one copper level across them reprices the year.

Motion: one WebGL2 scene, camera moved by scroll, events caused by the visitor. Under reduced motion it draws one still frame
per change. Without WebGL the page keeps every control. Print is plain black on white.
Libraries: anime.js; React Bits ClickSpark and Magnet. React Bits CountUp was left out: it groups digits 100,000, not 1,00,000.
