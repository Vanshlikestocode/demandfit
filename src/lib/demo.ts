import type { Draft, SettingsDraft } from "./bills";

// Synthetic. An invented steel foundry, not a customer.
const ROWS: [string, number, number, number, number, number][] = [
  ["2025-12", 1480, 517600, 496900, 1372, 4], ["2026-01", 1395, 487800, 468300, 1290, 3], ["2026-02", 1530, 483200, 463900, 1418, 2],
  ["2026-03", 1690, 591000, 567400, 1574, 5], ["2026-04", 1880, 622700, 597800, 1716, 6], ["2026-05", 1895, 666200, 639500, 1772, 9],
  ["2026-06", 1870, 595600, 571800, 1633, 14], ["2026-07", 1385, 484300, 464900, 1288, 16], ["2026-08", 1290, 451100, 433100, 1196, 11],
  ["2026-09", 1420, 480500, 461300, 1320, 7], ["2026-10", 1610, 563000, 540500, 1495, 5], ["2026-11", 1555, 526200, 505200, 1446, 3],
];
export const DEMO_DRAFTS: Draft[] = ROWS.map(([month, md, kvah, kwh, night, off]) => ({ month, md: `${md}`, kvah: `${kvah}`, kwh: `${kwh}`, night: `${night}`, off: `${off}` }));
export const DEMO_SETTINGS: SettingsDraft = { contract: "2400", duty: "7.5", works: "", supply: "ht", year: "2026-27", prompt: true };
