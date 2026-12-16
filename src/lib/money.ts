/**
 * Money is stored as whole paise (Database design 8). These helpers turn what people type
 * ("1,20,000" or "1.5") into paise and back, and format amounts the Indian way (₹1,20,000;
 * ₹25.0L; ₹1.2Cr). Shared by the server (labels) and the forms (inputs only, never totals).
 */

/** ₹100 crore: far above any wedding, low enough to stay exact in JavaScript numbers. */
export const MAX_PAISE = 100_00_00_000 * 100;

/** Paise from typed rupees, or null for an empty box, or NaN for something that isn't an amount. */
export function parseRupees(input: string): number | null {
  const s = input.replace(/[₹,\s]/g, "");
  if (!s) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return Number.NaN;
  const [whole, frac = ""] = s.split(".");
  const paise = Number(whole) * 100 + Number((frac + "00").slice(0, 2));
  return paise > MAX_PAISE ? Number.NaN : paise;
}

const grouped = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** For an input box: 6800000 → "68,000", 6800050 → "68,000.5". */
export function rupeesInput(paise: number | null | undefined): string {
  return paise == null ? "" : grouped.format(paise / 100);
}

/** ₹8,50,000 (paise kept only when there are any). */
export function formatINR(paise: number): string {
  const sign = paise < 0 ? "−" : "";
  return `${sign}₹${grouped.format(Math.abs(paise) / 100)}`;
}

/** Short form for summary tiles: ₹85,000 · ₹25.0L · ₹1.2Cr. */
export function formatINRShort(paise: number): string {
  const rupees = Math.abs(paise) / 100;
  const sign = paise < 0 ? "−" : "";
  // Round to tenths first so ₹99.96L shows as ₹1.0Cr, not ₹100.0L.
  if (Math.round(rupees / 10_000) >= 1_00_00_000 / 10_000) return `${sign}₹${(rupees / 1_00_00_000).toFixed(1)}Cr`;
  if (rupees >= 1_00_000) return `${sign}₹${(rupees / 1_00_000).toFixed(1)}L`;
  return formatINR(paise);
}
