// Figures from redacted HT-I A bills MSEDCL publishes on mahadiscom.in (read 2026-12-07). lf is null where solar set-off applies.
export const PUBLISHED = [
  { bill: "Jan 2026, 280 kVA", month: "2026-01", year: "2025-26", contract: 280, md: 124, peak: 123, kvah: 13008, billed: 210, demand: 126000, energy: 112909.44, wheeling: 9625.92, excess: 0, lf: 6, other: -10531.01 + 3902.4, duty: 18143.01 },
  { bill: "Feb 2026, 280 kVA", month: "2026-02", year: "2025-26", contract: 280, md: 142, peak: 124, kvah: 18678, billed: 210, demand: 126000, energy: 162125.04, wheeling: 13821.72, excess: 0, lf: 10, other: -11229.75 + 7471.2, duty: 22364.12 },
  { bill: "Jul 2026, 280 kVA", month: "2026-07", year: "2026-27", contract: 280, md: 115, peak: 142, kvah: 39712, billed: 210, demand: 136500, energy: 335169.28, wheeling: 32166.72, excess: 0, lf: 19, other: 8431.98 + 13899.2, duty: 39462.54 },
  { bill: "Jan 2026 solar, 190 kVA", month: "2026-01", year: "2025-26", contract: 190, md: 65, peak: 98, kvah: 5065, billed: 143, demand: 85800, energy: 43964.2, wheeling: 3748.1, excess: 0, lf: null, other: null, duty: null },
  { bill: "Apr 2026 solar, 950 kVA", month: "2026-04", year: "2026-27", contract: 950, md: 845, peak: 704, kvah: 239005, billed: 845, demand: 549250, energy: 2017202.2, wheeling: 193594.05, excess: 0, lf: 35, other: null, duty: null },
  { bill: "May 2026 solar, 950 kVA", month: "2026-05", year: "2026-27", contract: 950, md: 1013, peak: 845, kvah: 299842, billed: 1013, demand: 658450, energy: 2530666.48, wheeling: 242872.02, excess: 61425, lf: null, other: 249606.25 + 59968.4, duty: 285224.11 },
] as const;
