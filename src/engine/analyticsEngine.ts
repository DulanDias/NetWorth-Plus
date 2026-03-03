import {
  CurrencyCode,
  DriverImpact,
  FxRateRecord,
  Holding,
  HoldingEvent,
  HoldingValuation,
  NetWorthPoint,
  RiskMetrics,
  TrendRange,
} from "../types/domain";
import { convertAmountAtTimestamp, getFxRateAtTimestamp } from "./fxEngine";
import {
  buildHoldingValuesAsOf,
  buildHistoricalSnapshots,
  shouldIncludeInTotals,
} from "./wealthEngine";

const DAY_MS = 24 * 60 * 60 * 1000;

const clampPct = (value: number): number => Math.max(0, Math.min(100, value));

const rangeStartTimestamp = (range: TrendRange): string | null => {
  if (range === "ALL") {
    return null;
  }
  const daysMap: Record<Exclude<TrendRange, "ALL">, number> = {
    "7D": 7,
    "30D": 30,
    "90D": 90,
    "1Y": 365,
  };
  const days = daysMap[range];
  return new Date(Date.now() - days * DAY_MS).toISOString();
};

export const buildNetWorthTrend = (
  snapshots: ReturnType<typeof buildHistoricalSnapshots>,
  range: TrendRange
): NetWorthPoint[] => {
  const start = rangeStartTimestamp(range);
  return snapshots
    .filter((snapshot) => (start ? snapshot.timestamp.localeCompare(start) >= 0 : true))
    .map((snapshot) => ({
      timestamp: snapshot.timestamp,
      networthTotal: snapshot.networthTotal,
    }));
};

interface DriversBetweenDates {
  topGainers: DriverImpact[];
  topDecliners: DriverImpact[];
  fxEffectBaseTotal: number;
}

export const buildDriversBetweenDates = ({
  householdId,
  startTimestamp,
  endTimestamp,
  baseCurrency,
  holdings,
  valuations,
  fxRates,
  events = [],
}: {
  householdId: string;
  startTimestamp: string;
  endTimestamp: string;
  baseCurrency: CurrencyCode;
  holdings: Holding[];
  valuations: HoldingValuation[];
  fxRates: FxRateRecord[];
  events?: HoldingEvent[];
}): DriversBetweenDates => {
  const startValues = buildHoldingValuesAsOf(
    householdId,
    startTimestamp,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events
  ).filter((value) => shouldIncludeInTotals(value.visibility));

  const endValues = buildHoldingValuesAsOf(
    householdId,
    endTimestamp,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events
  ).filter((value) => shouldIncludeInTotals(value.visibility));

  const startMap = new Map(startValues.map((item) => [item.holdingId, item]));
  const drivers: DriverImpact[] = [];
  let fxEffectBaseTotal = 0;

  for (const endValue of endValues) {
    const startValue = startMap.get(endValue.holdingId);
    if (!startValue) {
      drivers.push({
        holdingId: endValue.holdingId,
        holdingName: endValue.name,
        impactBase: endValue.convertedValue,
        reason: "VALUATION",
      });
      continue;
    }

    const startFx =
      getFxRateAtTimestamp(
        fxRates,
        endValue.nativeCurrency,
        baseCurrency,
        startTimestamp
      ) ?? 1;
    const endFx =
      getFxRateAtTimestamp(fxRates, endValue.nativeCurrency, baseCurrency, endTimestamp) ?? 1;

    const valuationOnlyEffect = (endValue.nativeValue - startValue.nativeValue) * startFx;
    const fxOnlyEffect = endValue.nativeValue * (endFx - startFx);
    const totalEffect = valuationOnlyEffect + fxOnlyEffect;
    fxEffectBaseTotal += fxOnlyEffect;

    drivers.push({
      holdingId: endValue.holdingId,
      holdingName: endValue.name,
      impactBase: totalEffect,
      reason: Math.abs(fxOnlyEffect) > Math.abs(valuationOnlyEffect) ? "FX" : "VALUATION",
    });
  }

  const sorted = [...drivers].sort((a, b) => b.impactBase - a.impactBase);
  const topGainers = sorted.slice(0, 5);
  const topDecliners = [...sorted].reverse().slice(0, 5);

  return {
    topGainers,
    topDecliners,
    fxEffectBaseTotal,
  };
};

export const buildRiskMetrics = ({
  householdId,
  timestamp,
  baseCurrency,
  holdings,
  valuations,
  fxRates,
  events = [],
}: {
  householdId: string;
  timestamp: string;
  baseCurrency: CurrencyCode;
  holdings: Holding[];
  valuations: HoldingValuation[];
  fxRates: FxRateRecord[];
  events?: HoldingEvent[];
}): RiskMetrics => {
  const values = buildHoldingValuesAsOf(
    householdId,
    timestamp,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events
  ).filter((value) => shouldIncludeInTotals(value.visibility));

  const assets = values
    .filter((value) => value.kind === "ASSET")
    .reduce((sum, value) => sum + value.convertedValue, 0);
  const liabilities = values
    .filter((value) => value.kind === "LIABILITY")
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const propertyAssets = values
    .filter(
      (value) =>
        value.kind === "ASSET" &&
        (value.subtype.includes("PROPERTY") ||
          value.subtype.includes("RESIDENCE") ||
          value.subtype.includes("LAND"))
    )
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const mortgageDebt = values
    .filter((value) => value.kind === "LIABILITY" && value.subtype.includes("MORTGAGE"))
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const currencyAssets = new Map<CurrencyCode, number>();
  for (const value of values) {
    if (value.kind !== "ASSET") {
      continue;
    }
    currencyAssets.set(
      value.nativeCurrency,
      (currencyAssets.get(value.nativeCurrency) ?? 0) + value.convertedValue
    );
  }

  const currencyExposurePct: Record<CurrencyCode, number> = {};
  for (const [currency, value] of currencyAssets.entries()) {
    currencyExposurePct[currency] = assets > 0 ? (value / assets) * 100 : 0;
  }

  const investmentBuckets = new Map<string, number>();
  for (const value of values) {
    if (value.kind !== "ASSET") {
      continue;
    }
    const bucket = value.subtype.includes("SIPP")
      ? "Retirement"
      : value.subtype.includes("EPF") || value.subtype.includes("ETF")
        ? "Retirement"
        : value.subtype.includes("INVESTMENT") || value.subtype.includes("EQUITY")
          ? "Market Investments"
          : value.subtype.includes("FIXED_DEPOSIT")
            ? "Deposits"
            : value.subtype.includes("LAND") || value.subtype.includes("RESIDENCE")
              ? "Property"
              : "Other";
    investmentBuckets.set(bucket, (investmentBuckets.get(bucket) ?? 0) + value.convertedValue);
  }

  const investmentAllocationPct: Record<string, number> = {};
  for (const [bucket, value] of investmentBuckets.entries()) {
    investmentAllocationPct[bucket] = assets > 0 ? (value / assets) * 100 : 0;
  }

  const retirementAssets = values
    .filter(
      (value) =>
        value.subtype.includes("SIPP") ||
        value.subtype.includes("PENSION") ||
        value.subtype.includes("EPF") ||
        value.subtype.includes("ETF")
    )
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const annualTarget = 50000;
  const targetPot = annualTarget * 25;
  const retirementReadinessPct =
    targetPot > 0 ? clampPct((retirementAssets / targetPot) * 100) : 0;

  return {
    debtToAssetRatioPct: assets > 0 ? (liabilities / assets) * 100 : 0,
    loanToValueRatioPct: propertyAssets > 0 ? (mortgageDebt / propertyAssets) * 100 : 0,
    currencyExposurePct,
    investmentAllocationPct,
    retirementReadinessPct,
  };
};

export const convertNativeValueForDisplay = (
  value: number,
  nativeCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  timestamp: string,
  fxRates: FxRateRecord[]
): number =>
  convertAmountAtTimestamp(value, nativeCurrency, baseCurrency, timestamp, fxRates);
