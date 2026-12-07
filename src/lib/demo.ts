import type { Draft, SettingsDraft } from "./bills";

// Synthetic. An invented three-shift auto-parts plant, not a customer.
const ROWS: [string, number, number, number, number, number][] = [
  ["2025-12", 702, 371000, 356200, 640, 4], ["2026-01", 715, 382400, 367500, 655, 3], ["2026-02", 708, 349800, 336200, 648, 2],
  ["2026-03", 731, 398600, 383100, 672, 5], ["2026-04", 742, 394100, 377900, 688, 6], ["2026-05", 756, 416300, 398400, 701, 9],
  ["2026-06", 728, 386900, 370800, 664, 14], ["2026-07", 697, 377200, 362500, 630, 16], ["2026-08", 704, 381500, 367000, 641, 11],
  ["2026-09", 719, 379600, 365200, 652, 7], ["2026-10", 688, 358700, 345400, 618, 5], ["2026-11", 711, 372800, 358600, 644, 3],
];
export const DEMO_DRAFTS: Draft[] = ROWS.map(([month, md, kvah, kwh, night, off]) => ({ month, md: `${md}`, kvah: `${kvah}`, kwh: `${kwh}`, night: `${night}`, off: `${off}` }));
export const DEMO_SETTINGS: SettingsDraft = { contract: "1000", duty: "7.5", works: "", supply: "ht", year: "2026-27", prompt: true };
