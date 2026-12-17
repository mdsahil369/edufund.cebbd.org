"use client";

import { useCallback } from "react";
import { useDemoData } from "@/lib/store/demo-store";
import {
  formatCompactCurrency,
  formatCurrency,
  normaliseRate,
  toBdt,
  toUsd,
  type CurrencyCode,
} from "@/lib/currency";

/**
 * Currency helpers bound to the visitor's choice (header toggle) and the
 * admin-configured rate from Site Settings.
 */
export function useCurrency() {
  const { currency, setCurrency, siteSettings } = useDemoData();
  const rate = normaliseRate(siteSettings.usdToBdt);

  const format = useCallback(
    (amountInBdt: number) => formatCurrency(amountInBdt, currency, rate),
    [currency, rate],
  );

  const formatCompact = useCallback(
    (amountInBdt: number) => formatCompactCurrency(amountInBdt, currency, rate),
    [currency, rate],
  );

  const toggleCurrency = useCallback(() => {
    setCurrency(currency === "USD" ? "BDT" : "USD");
  }, [currency, setCurrency]);

  /** Convert a value the visitor typed (in the active currency) to BDT. */
  const toBdtFromDisplay = useCallback(
    (value: number) =>
      currency === "USD" ? toBdt(value, rate) : Math.round(value),
    [currency, rate],
  );

  /** Convert a stored BDT amount to a whole number in the active currency. */
  const toDisplayFromBdt = useCallback(
    (amountInBdt: number) =>
      currency === "USD" ? toUsd(amountInBdt, rate) : Math.round(amountInBdt),
    [currency, rate],
  );

  return {
    currency,
    setCurrency,
    toggleCurrency,
    rate,
    format,
    formatCompact,
    toBdtFromDisplay,
    toDisplayFromBdt,
    symbol: currency === "USD" ? "$" : "৳",
  };
}

/** Inline money text that re-renders when the currency changes. */
export function Money({
  amount,
  className,
}: {
  amount: number;
  className?: string;
}) {
  const { format } = useCurrency();
  return <span className={className}>{format(amount)}</span>;
}

export type { CurrencyCode };
