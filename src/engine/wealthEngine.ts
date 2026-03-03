import {
  CompositionDimension,
  CompositionValueMode,
  CompositionSlice,
  CurrencyCode,
  DriverImpact,
  Holding,
  HoldingEvent,
  HoldingValuation,
  HouseholdNetWorthSnapshot,
  OwnershipSplit,
  SnapshotCurrencyBreakdown,
  VisibilityMode,
  FxRateRecord,
} from "../types/domain";
import { convertAmountAtTimestamp, getFxSnapshotVersion } from "./fxEngine";

interface SnapshotInput {
  householdId: string;
  timestamp: string;
  baseCurrency: CurrencyCode;
  holdings: Holding[];
  valuations: HoldingValuation[];
  fxRates: FxRateRecord[];
  events?: HoldingEvent[];
  previousSnapshot?: HouseholdNetWorthSnapshot;
}

export interface HoldingValueAsOf {
  holdingId: string;
  name: string;
  kind: Holding["kind"];
  subtype: string;
  countryIso: string;
  nativeCurrency: CurrencyCode;
  nativeValue: number;
  convertedValue: number;
  visibility: VisibilityMode;
}

const byMostRecent = <T extends { timestamp: string }>(rows: T[]): T[] =>
  [...rows].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

export const shouldIncludeInTotals = (visibility: VisibilityMode): boolean =>
  visibility === "SHARED" || visibility === "PRIVATE_INCLUDED_IN_TOTAL";

const parseOwnershipSplits = (serialized: string): OwnershipSplit[] =>
  serialized
    .split(",")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .flatMap((chunk) => {
      const [userId, percentageString] = chunk.split(":");
      const percentage = Number(percentageString);
      if (!userId || Number.isNaN(percentage)) {
        return [];
      }
      return [{ userId, percentage }];
    });

export const getOwnershipSplitsAsOf = (
  holding: Holding,
  events: HoldingEvent[],
  timestamp: string
): OwnershipSplit[] => {
  const latestOwnershipEvent = byMostRecent(
    events.filter(
      (event) =>
        event.holdingId === holding.id &&
        event.eventType === "OWNERSHIP_CHANGED" &&
        event.timestamp.localeCompare(timestamp) <= 0
    )
  )[0];
  const serialized = String(latestOwnershipEvent?.metadata.ownership ?? "");
  const fromEvent = serialized ? parseOwnershipSplits(serialized) : [];
  return fromEvent.length > 0 ? fromEvent : holding.ownershipSplits;
};

export const getOwnershipFactor = (splits: OwnershipSplit[]): number => {
  if (splits.length === 0) {
    return 1;
  }
  const total = splits.reduce(
    (sum, split) => sum + split.percentage,
    0
  );
  return Math.max(total, 0) / 100;
};

export const getLatestValuationAtOrBefore = (
  holdingId: string,
  valuations: HoldingValuation[],
  timestamp: string
): HoldingValuation | undefined => {
  const valid = valuations.filter(
    (valuation) =>
      valuation.holdingId === holdingId &&
      valuation.timestamp.localeCompare(timestamp) <= 0
  );
  return byMostRecent(valid)[0];
};

const isHoldingActiveAtTimestamp = (holding: Holding, timestamp: string): boolean => {
  if (holding.createdAt.localeCompare(timestamp) > 0) {
    return false;
  }
  if (holding.archivedAt && holding.archivedAt.localeCompare(timestamp) <= 0) {
    return false;
  }
  return true;
};

export const buildHoldingValuesAsOf = (
  householdId: string,
  timestamp: string,
  baseCurrency: CurrencyCode,
  holdings: Holding[],
  valuations: HoldingValuation[],
  fxRates: FxRateRecord[],
  events: HoldingEvent[] = []
): HoldingValueAsOf[] => {
  return holdings
    .filter(
      (holding) =>
        holding.householdId === householdId && isHoldingActiveAtTimestamp(holding, timestamp)
    )
    .flatMap((holding): HoldingValueAsOf[] => {
      const latestValuation = getLatestValuationAtOrBefore(
        holding.id,
        valuations,
        timestamp
      );
      if (!latestValuation) {
        return [];
      }

      const ownershipSplits = getOwnershipSplitsAsOf(holding, events, timestamp);
      const ownedNativeValue = latestValuation.valueNative * getOwnershipFactor(ownershipSplits);
      const converted = convertAmountAtTimestamp(
        ownedNativeValue,
        latestValuation.currency,
        baseCurrency,
        timestamp,
        fxRates
      );
      if (Number.isNaN(converted)) {
        return [];
      }

      return [
        {
          holdingId: holding.id,
          name: holding.name,
          kind: holding.kind,
          subtype: holding.subtype,
          countryIso: holding.countryIso,
          nativeCurrency: latestValuation.currency,
          nativeValue: ownedNativeValue,
          convertedValue: converted,
          visibility: holding.visibility,
        },
      ];
    });
};

export const buildNativeCurrencyBreakdown = (
  holdingValues: HoldingValueAsOf[]
): SnapshotCurrencyBreakdown[] => {
  const map = new Map<CurrencyCode, SnapshotCurrencyBreakdown>();

  for (const value of holdingValues) {
    const entry = map.get(value.nativeCurrency) ?? {
      currency: value.nativeCurrency,
      assetsTotal: 0,
      liabilitiesTotal: 0,
      networthTotal: 0,
    };

    if (value.kind === "ASSET") {
      entry.assetsTotal += value.nativeValue;
    } else {
      entry.liabilitiesTotal += value.nativeValue;
    }
    entry.networthTotal = entry.assetsTotal - entry.liabilitiesTotal;
    map.set(value.nativeCurrency, entry);
  }

  return Array.from(map.values()).sort((a, b) =>
    a.currency.localeCompare(b.currency)
  );
};

const computeDriverImpact = (
  currentValues: HoldingValueAsOf[],
  previousValues: HoldingValueAsOf[] | undefined
): DriverImpact[] => {
  if (!previousValues) {
    return [];
  }

  const previousMap = new Map(
    previousValues.map((value) => [value.holdingId, value.convertedValue])
  );

  const drivers = currentValues.map((value) => {
    const previous = previousMap.get(value.holdingId) ?? 0;
    const delta = value.convertedValue - previous;
    return {
      holdingId: value.holdingId,
      holdingName: value.name,
      impactBase: delta,
      reason: "VALUATION" as const,
    };
  });

  return drivers
    .sort((a, b) => Math.abs(b.impactBase) - Math.abs(a.impactBase))
    .slice(0, 5);
};

export const buildHouseholdSnapshot = ({
  householdId,
  timestamp,
  baseCurrency,
  holdings,
  valuations,
  fxRates,
  events = [],
  previousSnapshot,
}: SnapshotInput): HouseholdNetWorthSnapshot => {
  const values = buildHoldingValuesAsOf(
    householdId,
    timestamp,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events
  ).filter((value) => shouldIncludeInTotals(value.visibility));

  const assetsTotal = values
    .filter((value) => value.kind === "ASSET")
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const liabilitiesTotal = values
    .filter((value) => value.kind === "LIABILITY")
    .reduce((sum, value) => sum + value.convertedValue, 0);

  const networthTotal = assetsTotal - liabilitiesTotal;

  const previousValues = previousSnapshot
    ? buildHoldingValuesAsOf(
        householdId,
        previousSnapshot.timestamp,
        baseCurrency,
        holdings,
        valuations,
        fxRates,
        events
      ).filter((value) => shouldIncludeInTotals(value.visibility))
    : undefined;

  return {
    householdId,
    timestamp,
    baseCurrency,
    assetsTotal,
    liabilitiesTotal,
    networthTotal,
    nativeBreakdown: buildNativeCurrencyBreakdown(values),
    fxSnapshotVersion: getFxSnapshotVersion(fxRates, timestamp),
    drivers: computeDriverImpact(values, previousValues),
  };
};

export const buildHistoricalSnapshots = (
  householdId: string,
  baseCurrency: CurrencyCode,
  holdings: Holding[],
  valuations: HoldingValuation[],
  fxRates: FxRateRecord[],
  events: HoldingEvent[] = []
): HouseholdNetWorthSnapshot[] => {
  const timeline = Array.from(
    new Set([
      ...valuations.map((v) => v.timestamp),
      ...fxRates.map((fx) => fx.timestamp),
      ...events.map((event) => event.timestamp),
    ])
  ).sort((a, b) => a.localeCompare(b));

  const snapshots: HouseholdNetWorthSnapshot[] = [];
  for (const point of timeline) {
    const previous = snapshots[snapshots.length - 1];
    snapshots.push(
      buildHouseholdSnapshot({
        householdId,
        timestamp: point,
        baseCurrency,
        holdings,
        valuations,
        fxRates,
        events,
        previousSnapshot: previous,
      })
    );
  }
  return snapshots;
};

export const buildCompositionSlices = (
  holdingValues: HoldingValueAsOf[],
  dimension: CompositionDimension,
  mode: CompositionValueMode
): CompositionSlice[] => {
  const filtered = holdingValues.filter((value) => shouldIncludeInTotals(value.visibility));
  const buckets = new Map<string, CompositionSlice>();

  for (const value of filtered) {
    const label =
      dimension === "CURRENCY"
        ? value.nativeCurrency
        : dimension === "COUNTRY"
          ? value.countryIso
          : value.subtype;

    const entry = buckets.get(label) ?? {
      label,
      valueBase: 0,
      valueNative: 0,
      nativeCurrency: value.nativeCurrency,
    };

    const sign = value.kind === "ASSET" ? 1 : -1;
    entry.valueBase += value.convertedValue * sign;
    entry.valueNative += value.nativeValue * sign;
    buckets.set(label, entry);
  }

  const slices = Array.from(buckets.values()).sort(
    (a, b) =>
      Math.abs(mode === "CONVERTED" ? b.valueBase : b.valueNative) -
      Math.abs(mode === "CONVERTED" ? a.valueBase : a.valueNative)
  );

  return slices;
};
