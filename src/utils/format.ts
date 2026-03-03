import { CurrencyCode } from "../types/domain";

const currencyLocaleMap: Record<string, string> = {
  GBP: "en-GB",
  LKR: "en-LK",
  USD: "en-US",
  EUR: "de-DE",
  AUD: "en-AU",
};

export const formatCurrency = (
  value: number,
  currency: CurrencyCode,
  maximumFractionDigits = 0
): string => {
  const locale = currencyLocaleMap[currency] ?? "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits,
  }).format(value);
};

export const formatSignedCurrency = (
  value: number,
  currency: CurrencyCode,
  maximumFractionDigits = 0
): string => {
  const abs = formatCurrency(Math.abs(value), currency, maximumFractionDigits);
  if (value > 0) {
    return `+${abs}`;
  }
  if (value < 0) {
    return `-${abs}`;
  }
  return abs;
};

export const formatPercent = (value: number, digits = 1): string =>
  `${value.toFixed(digits)}%`;

export const formatShortDate = (isoTimestamp: string): string => {
  const date = new Date(isoTimestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
};
