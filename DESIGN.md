# Design

1. **Product.** Tells a factory which contract demand costs least.
2. **Users.** Plant head or accountant, at a desk with a stack of bills, once or twice a year; opens the link on a phone first.
3. **Industry.** Indian HT power. They trust panel meters, rating plates and the MSEDCL bill's own words.
4. **Personality.** Exact, sturdy, calm. Must not feel like a green-energy start-up.
5. **Colour.** A 1960s hydro-station control room: eau-de-nil enamel walls, ivory dials, bakelite.
   Enamel base, ivory surfaces, bakelite ink and panel. **Cobalt = contract demand** (and every action that sets it).
   **Red = demand above contract**, nothing else. Bottle green = saved. Brass = load factor incentive.
6. **Type.** Archivo (rating-plate grotesque), wide for headings, tabular figures throughout. B612 Mono was tried for figures and dropped: it spaces Indian commas badly.
7. **References.** Maximum-demand indicator with its red drag hand; switchyard rating plates; substation mimic diagrams; the MSEDCL bill.
8. **Components.** Dial, slider, verdict, bill grid, cost curve, stress table, month table, clause note, buttons, errors, print sheet.
9. **Information.** The answer first (demo, labelled synthetic), then your bills, then why, then rules.
10. **Signature.** **The maximum-demand dial**: ivory face, red drag hand at the year's highest demand, cobalt marker at the
    contract demand you are trying. Drag it and the year's bill moves.

Motion: the dial hands sweep when the numbers change (anime.js). Nothing loops. Off under reduced motion.
Libraries: ECharts and anime.js. React Bits CountUp was read and left out: it groups digits 100,000, not 1,00,000.
