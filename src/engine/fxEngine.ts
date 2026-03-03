import { CurrencyCode, FxRateRecord } from "../types/domain";

const toTime = (timestamp: string): number => new Date(timestamp).getTime();

const sortedByTimestampAsc = (rates: FxRateRecord[]): FxRateRecord[] =>
  [...rates].sort((a, b) => toTime(a.timestamp) - toTime(b.timestamp));

const getClosestPriorDirectRate = (
  rates: FxRateRecord[],
  base: CurrencyCode,
  quote: CurrencyCode,
  atTimestamp: string
): number | null => {
  const at = toTime(atTimestamp);
  const candidates = sortedByTimestampAsc(
    rates.filter(
      (rate) =>
        rate.baseCurrency === base &&
        rate.quoteCurrency === quote &&
        toTime(rate.timestamp) <= at
    )
  );

  const last = candidates[candidates.length - 1];
  return last?.rate ?? null;
};

export const getFxRateAtTimestamp = (
  rates: FxRateRecord[],
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  atTimestamp: string
): number | null => {
  if (fromCurrency === toCurrency) {
    return 1;
  }

  const direct = getClosestPriorDirectRate(
    rates,
    fromCurrency,
    toCurrency,
    atTimestamp
  );
  if (direct) {
    return direct;
  }

  const inverse = getClosestPriorDirectRate(
    rates,
    toCurrency,
    fromCurrency,
    atTimestamp
  );
  if (inverse) {
    return 1 / inverse;
  }

  const currencies = Array.from(
    new Set(
      rates.flatMap((rate) => [rate.baseCurrency, rate.quoteCurrency]).filter(Boolean)
    )
  );

  for (const pivot of currencies) {
    if (pivot === fromCurrency || pivot === toCurrency) {
      continue;
    }
    const leg1 = getClosestPriorDirectRate(rates, fromCurrency, pivot, atTimestamp);
    const leg1Inverse =
      leg1 ?? (getClosestPriorDirectRate(rates, pivot, fromCurrency, atTimestamp) ?? 0);
    const normalizedLeg1 = leg1 ? leg1 : leg1Inverse ? 1 / leg1Inverse : null;
    const leg2 = getClosestPriorDirectRate(rates, pivot, toCurrency, atTimestamp);
    const leg2Inverse =
      leg2 ?? (getClosestPriorDirectRate(rates, toCurrency, pivot, atTimestamp) ?? 0);
    const normalizedLeg2 = leg2 ? leg2 : leg2Inverse ? 1 / leg2Inverse : null;

    if (normalizedLeg1 && normalizedLeg2) {
      return normalizedLeg1 * normalizedLeg2;
    }
  }

  return null;
};

export const convertAmountAtTimestamp = (
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  atTimestamp: string,
  rates: FxRateRecord[]
): number => {
  const rate = getFxRateAtTimestamp(rates, fromCurrency, toCurrency, atTimestamp);
  if (rate === null) {
    return Number.NaN;
  }
  return amount * rate;
};

export const getFxSnapshotVersion = (
  rates: FxRateRecord[],
  atTimestamp: string
): number => {
  const at = toTime(atTimestamp);
  const eligible = rates.filter((rate) => toTime(rate.timestamp) <= at);
  if (!eligible.length) {
    return 0;
  }
  return Math.max(...eligible.map((rate) => rate.version));
};
