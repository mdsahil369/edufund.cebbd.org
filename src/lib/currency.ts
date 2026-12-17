/**
 * Currency rules for the whole site.
 *
 * Every amount is stored in Supabase as BDT (the canonical currency). Visitors
 * see one currency at a time: US dollars by default, or BDT after they switch
 * the currency from the header. The admin sets the conversion rate in Site
 * Settings and the rate is stored in `public.site_settings` (`site.usdToBdt`).
 */

export type CurrencyCode = "USD" | "BDT";

/** Default rate: 1 USD = 123 BDT. Admins can change it in Site Settings. */
export const DEFAULT_USD_TO_BDT = 123;

/** Kept for older imports; new code should use the rate from settings. */
export const USD_TO_BDT = DEFAULT_USD_TO_BDT;

/** A safe, positive conversion rate. */
export function normaliseRate(value: unknown): number {
  const rate = Number(value);
  if (!Number.isFinite(rate) || rate <= 0) return DEFAULT_USD_TO_BDT;
  return Math.round(rate * 100) / 100;
}

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const bdtFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

/** Convert a BDT amount to whole US dollars. */
export function toUsd(
  amountInBdt: number,
  rate: number = DEFAULT_USD_TO_BDT,
): number {
  if (!Number.isFinite(amountInBdt)) return 0;
  return Math.round(amountInBdt / normaliseRate(rate));
}

/** Convert a USD amount to BDT. */
export function toBdt(
  amountInUsd: number,
  rate: number = DEFAULT_USD_TO_BDT,
): number {
  if (!Number.isFinite(amountInUsd)) return 0;
  return Math.round(amountInUsd * normaliseRate(rate));
}

/** `$17` — USD only. */
export function formatUsd(
  amountInBdt: number,
  rate: number = DEFAULT_USD_TO_BDT,
): string {
  return usdFormatter.format(toUsd(amountInBdt, rate));
}

/** `৳ 2,100` — BDT only. */
export function formatBdt(amount: number, withSymbol = true): string {
  const value = bdtFormatter.format(Math.round(amount || 0));
  return withSymbol ? `৳ ${value}` : value;
}

/** Show an amount in one currency only (never both). */
export function formatCurrency(
  amountInBdt: number,
  currency: CurrencyCode,
  rate: number = DEFAULT_USD_TO_BDT,
): string {
  return currency === "BDT"
    ? formatBdt(amountInBdt)
    : formatUsd(amountInBdt, rate);
}

/** Compact totals for charts and stat cards. */
export function formatCompactCurrency(
  amountInBdt: number,
  currency: CurrencyCode,
  rate: number = DEFAULT_USD_TO_BDT,
): string {
  return formatCurrency(amountInBdt, currency, rate);
}

/**
 * Single-currency formatter for server-side code and non-reactive messages.
 * Defaults to USD, which is the site's default currency.
 */
export function formatMoney(
  amountInBdt: number,
  currency: CurrencyCode = "USD",
  rate: number = DEFAULT_USD_TO_BDT,
): string {
  return formatCurrency(amountInBdt, currency, rate);
}

/** Legacy alias used by older imports. */
export function formatUSD(
  amountInBdt: number,
  rate: number = DEFAULT_USD_TO_BDT,
): string {
  return formatUsd(amountInBdt, rate);
}

/** Legacy alias used by older imports. */
export function formatCompactMoney(amountInBdt: number): string {
  return formatUsd(amountInBdt);
}

/** Monthly sponsorship tiers in BDT: $17 / $13 / $9 at the default rate. */
export const MONTHLY_TIERS: { amountBdt: number; label: string }[] = [
  { amountBdt: 2100, label: "Full support" },
  { amountBdt: 1600, label: "Partial support" },
  { amountBdt: 1100, label: "Partial support" },
];

/** One-time donations cannot be smaller than this (about $8 at 123 BDT/USD). */
export const MIN_ONE_TIME_BDT = 1000;

/** One semester costs 7,000 BDT; a diploma is 8 semesters = 56,000 BDT. */
export const SEMESTER_BDT = 7000;
export const FULL_DIPLOMA_BDT = 56000;
