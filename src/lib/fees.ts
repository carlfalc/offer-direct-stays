// ─────────────────────────────────────────────────────────────────────────────
// FindAStay traveller commitment fee — the ONE shared fee config.
//
// Carl's recorded decision (Dec 2026):
//   stay total under $500        → $8.99
//   stay total $500 – $1,500     → $14.99
//   stay total over $1,500       → $24.99
// The traveller pays it ONLY after the property accepts their offer. It is
// non-refundable and it is the only thing FindAStay charges.
//
// Currency: NZ properties are charged in NZD, AU properties in AUD with the
// SAME numbers (A$8.99 / A$14.99 / A$24.99). The older flat A$12.00 / NZ$9.99
// values were a pre-tier leftover, not a deliberate AU rule, and are retired.
//
// Every page (FAQ, offer modal, offer payment/confirmation, business settings,
// onboarding, home, stay page) must read from here — never hard-code a fee.
// NOTE: the Stripe edge function supabase/functions/create-bcf-payment keeps
// its own copy (Deno cannot import from src/); keep FEE_TIERS in step with it.
// ─────────────────────────────────────────────────────────────────────────────

export type FeeCountry = 'NZ' | 'AU';

/** Ordered tiers. `max` is inclusive; the last tier has no ceiling. */
export const FEE_TIERS: { min: number; max: number | null; fee: number; label: string }[] = [
  { min: 0, max: 499.99, fee: 8.99, label: 'Stays under $500' },
  { min: 500, max: 1500, fee: 14.99, label: 'Stays $500–$1,500' },
  { min: 1500.01, max: null, fee: 24.99, label: 'Stays over $1,500' },
];

export const FEE_MIN = FEE_TIERS[0].fee;
export const FEE_MAX = FEE_TIERS[FEE_TIERS.length - 1].fee;

export const FEE_CURRENCY: Record<FeeCountry, { code: 'NZD' | 'AUD'; prefix: string }> = {
  NZ: { code: 'NZD', prefix: 'NZ$' },
  AU: { code: 'AUD', prefix: 'A$' },
};

export function feeCountry(country?: string | null): FeeCountry {
  const c = (country || '').trim().toUpperCase();
  return c === 'AU' || c === 'AUSTRALIA' ? 'AU' : 'NZ';
}

/** Fee for a stay total (same numbers in NZD and AUD). */
export function commitmentFee(total: number, _country?: string | null): number {
  const t = Number(total) || 0;
  if (t > 1500) return 24.99;
  if (t >= 500) return 14.99;
  return 8.99;
}

/** What the property receives directly after the fee comes off the total. */
export function balancePayable(total: number): number {
  return Math.max(0, (Number(total) || 0) - commitmentFee(total));
}

/** "NZ$8.99" / "A$14.99" */
export function formatFee(fee: number, country?: string | null): string {
  return `${FEE_CURRENCY[feeCountry(country)].prefix}${fee.toFixed(2)}`;
}

/** "NZ$8.99–$24.99" — for places that don't know the stay total yet. */
export function feeRangeLabel(country?: string | null): string {
  return `${formatFee(FEE_MIN, country)}–$${FEE_MAX.toFixed(2)}`;
}

/** One-line summary of the tiers. */
export const FEE_BANDS_LABEL = 'Under $500: $8.99 · $500–$1,500: $14.99 · Over $1,500: $24.99';

/** The same tiers, structured for tables on public pages. */
export const FEE_BANDS: { label: string; fee: number }[] = FEE_TIERS.map(({ label, fee }) => ({ label, fee }));

/** When the fee is charged — reuse this wording so every page says the same thing. */
export const FEE_WHEN =
  'Charged only if the property accepts your offer — never for making an offer. Non-refundable once paid.';
