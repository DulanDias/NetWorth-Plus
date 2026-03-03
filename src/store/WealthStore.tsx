import React, { createContext, useContext, useMemo, useReducer } from "react";
import {
  ActivityItem,
  CompositionDimension,
  CompositionValueMode,
  CurrencyCode,
  CurrencyViewMode,
  FxRateRecord,
  HoldingEvent,
  HoldingValuation,
  OwnershipSplit,
  TrendRange,
  WealthState,
} from "../types/domain";
import {
  seedEvents,
  seedFxRates,
  seedHoldings,
  seedHouseholds,
  seedMembers,
  seedUsers,
  seedValuations,
} from "../data/seedData";
import { getLatestValuationAtOrBefore } from "../engine/wealthEngine";
import { rebuildHouseholdSnapshots } from "../engine/snapshotEngine";
import { formatCurrency, formatShortDate } from "../utils/format";

const defaultHousehold = seedHouseholds[0];
if (!defaultHousehold) {
  throw new Error("At least one seed household is required.");
}

const selectedHouseholdId = defaultHousehold.id;
const selectedBaseCurrency = defaultHousehold.baseCurrency;

const initialState: WealthState = {
  users: seedUsers,
  households: seedHouseholds,
  householdMembers: seedMembers,
  holdings: seedHoldings,
  events: seedEvents,
  valuations: seedValuations,
  fxRates: seedFxRates,
  snapshots: rebuildHouseholdSnapshots({
    householdId: selectedHouseholdId,
    baseCurrency: selectedBaseCurrency,
    holdings: seedHoldings,
    valuations: seedValuations,
    fxRates: seedFxRates,
    events: seedEvents,
  }),
  selectedHouseholdId,
  selectedBaseCurrency,
  currencyViewMode: "CONVERTED",
  compositionDimension: "CURRENCY",
  compositionValueMode: "CONVERTED",
  trendRange: "90D",
};

type Action =
  | { type: "SET_BASE_CURRENCY"; payload: CurrencyCode }
  | { type: "SET_VIEW_MODE"; payload: CurrencyViewMode }
  | { type: "SET_COMPOSITION_DIMENSION"; payload: CompositionDimension }
  | { type: "SET_COMPOSITION_VALUE_MODE"; payload: CompositionValueMode }
  | { type: "SET_TREND_RANGE"; payload: TrendRange }
  | {
      type: "ADD_MANUAL_VALUATION";
      payload: { holdingId: string; valueNative: number; actorUserId: string };
    }
  | {
      type: "ADD_FX_RATE";
      payload: {
        baseCurrency: CurrencyCode;
        quoteCurrency: CurrencyCode;
        rate: number;
        source: string;
        actorUserId: string;
      };
    }
  | { type: "APPLY_API_REFRESH"; payload: { actorUserId: string } }
  | {
      type: "UPDATE_OWNERSHIP";
      payload: { holdingId: string; splits: OwnershipSplit[]; actorUserId: string };
    };

const byTimestampAsc = <T extends { timestamp: string }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

const nextVersionForHolding = (
  holdingId: string,
  valuations: HoldingValuation[]
): number =>
  valuations
    .filter((valuation) => valuation.holdingId === holdingId)
    .reduce((max, valuation) => Math.max(max, valuation.version), 0) + 1;

const nextFxVersion = (fxRates: FxRateRecord[]): number =>
  fxRates.reduce((max, rate) => Math.max(max, rate.version), 0) + 1;

const nextEventId = (events: HoldingEvent[], prefix: string): string =>
  `${prefix}-${events.length + 1}-${Math.random().toString(36).slice(2, 8)}`;

const recalcSnapshots = (state: WealthState): WealthState => ({
  ...state,
  snapshots: rebuildHouseholdSnapshots({
    householdId: state.selectedHouseholdId,
    baseCurrency: state.selectedBaseCurrency,
    holdings: state.holdings,
    valuations: state.valuations,
    fxRates: state.fxRates,
    events: state.events,
  }),
});

const wealthReducer = (state: WealthState, action: Action): WealthState => {
  switch (action.type) {
    case "SET_BASE_CURRENCY": {
      return recalcSnapshots({ ...state, selectedBaseCurrency: action.payload });
    }
    case "SET_VIEW_MODE":
      return { ...state, currencyViewMode: action.payload };
    case "SET_COMPOSITION_DIMENSION":
      return { ...state, compositionDimension: action.payload };
    case "SET_COMPOSITION_VALUE_MODE":
      return { ...state, compositionValueMode: action.payload };
    case "SET_TREND_RANGE":
      return { ...state, trendRange: action.payload };
    case "ADD_MANUAL_VALUATION": {
      const { holdingId, valueNative, actorUserId } = action.payload;
      const holding = state.holdings.find((entry) => entry.id === holdingId);
      if (!holding) {
        return state;
      }

      const timestamp = new Date().toISOString();
      const valuation: HoldingValuation = {
        holdingId,
        timestamp,
        valueNative,
        currency: holding.nativeCurrency,
        source: "MANUAL",
        confidence: "HIGH",
        version: nextVersionForHolding(holdingId, state.valuations),
      };
      const event: HoldingEvent = {
        eventId: nextEventId(state.events, "event-manual"),
        householdId: holding.householdId,
        holdingId,
        eventType: "MANUAL_VALUE_SET",
        source: "MANUAL",
        timestamp,
        valueNative,
        currency: holding.nativeCurrency,
        metadata: { version: valuation.version },
        actorUserId,
      };

      return recalcSnapshots({
        ...state,
        valuations: byTimestampAsc([...state.valuations, valuation]),
        events: byTimestampAsc([...state.events, event]),
      });
    }
    case "ADD_FX_RATE": {
      const { baseCurrency, quoteCurrency, rate, source, actorUserId } = action.payload;
      const timestamp = new Date().toISOString();
      const fxRate: FxRateRecord = {
        baseCurrency,
        quoteCurrency,
        rate,
        source,
        timestamp,
        version: nextFxVersion(state.fxRates),
      };
      const event: HoldingEvent = {
        eventId: nextEventId(state.events, "event-fx"),
        householdId: state.selectedHouseholdId,
        holdingId: "system-fx",
        eventType: "FX_RATE_UPDATE",
        source: "SYSTEM",
        timestamp,
        valueNative: rate,
        currency: quoteCurrency,
        metadata: { baseCurrency, quoteCurrency, source, version: fxRate.version },
        actorUserId,
      };

      return recalcSnapshots({
        ...state,
        fxRates: byTimestampAsc([...state.fxRates, fxRate]),
        events: byTimestampAsc([...state.events, event]),
      });
    }
    case "APPLY_API_REFRESH": {
      const now = new Date().toISOString();
      const valuationTargets = state.holdings.filter((holding) =>
        ["GB_SIPP", "LK_EPF", "LK_FIXED_DEPOSIT", "GB_PRIMARY_RESIDENCE"].includes(
          holding.subtype
        )
      );

      const newValuations: HoldingValuation[] = [];
      const newEvents: HoldingEvent[] = [];

      valuationTargets.forEach((holding) => {
        const latest = getLatestValuationAtOrBefore(holding.id, state.valuations, now);
        if (!latest) {
          return;
        }
        const changeFactor = 1 + (Math.random() * 0.04 - 0.01);
        const nextValue = Math.round(latest.valueNative * changeFactor);
        const valuation: HoldingValuation = {
          ...latest,
          timestamp: now,
          valueNative: nextValue,
          source: "API",
          confidence: "MEDIUM",
          version: nextVersionForHolding(holding.id, [...state.valuations, ...newValuations]),
        };
        newValuations.push(valuation);
        newEvents.push({
          eventId: nextEventId([...state.events, ...newEvents], "event-api"),
          householdId: holding.householdId,
          holdingId: holding.id,
          eventType: "API_VALUE_UPDATE",
          source: "API",
          timestamp: now,
          valueNative: nextValue,
          currency: holding.nativeCurrency,
          metadata: { integration: "market-data-refresh", confidence: "MEDIUM" },
          actorUserId: action.payload.actorUserId,
        });
      });

      const latestGbpLkr = [...state.fxRates]
        .filter((fx) => fx.baseCurrency === "GBP" && fx.quoteCurrency === "LKR")
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
      const fxRate = latestGbpLkr ? latestGbpLkr.rate * (1 + (Math.random() * 0.01 - 0.005)) : 385;
      const fxVersion = nextFxVersion(state.fxRates);
      const newFx: FxRateRecord = {
        baseCurrency: "GBP",
        quoteCurrency: "LKR",
        rate: Number(fxRate.toFixed(4)),
        source: "ECB",
        timestamp: now,
        version: fxVersion,
      };
      newEvents.push({
        eventId: nextEventId([...state.events, ...newEvents], "event-fx"),
        householdId: state.selectedHouseholdId,
        holdingId: "system-fx",
        eventType: "FX_RATE_UPDATE",
        source: "SYSTEM",
        timestamp: now,
        valueNative: newFx.rate,
        currency: "LKR",
        metadata: { baseCurrency: "GBP", quoteCurrency: "LKR", version: fxVersion },
        actorUserId: action.payload.actorUserId,
      });

      return recalcSnapshots({
        ...state,
        valuations: byTimestampAsc([...state.valuations, ...newValuations]),
        fxRates: byTimestampAsc([...state.fxRates, newFx]),
        events: byTimestampAsc([...state.events, ...newEvents]),
      });
    }
    case "UPDATE_OWNERSHIP": {
      const { holdingId, splits, actorUserId } = action.payload;
      const target = state.holdings.find((holding) => holding.id === holdingId);
      if (!target) {
        return state;
      }
      const event: HoldingEvent = {
        eventId: nextEventId(state.events, "event-owner"),
        householdId: target.householdId,
        holdingId,
        eventType: "OWNERSHIP_CHANGED",
        source: "MANUAL",
        timestamp: new Date().toISOString(),
        currency: target.nativeCurrency,
        metadata: {
          ownership: splits.map((split) => `${split.userId}:${split.percentage}`).join(","),
        },
        actorUserId,
      };
      return recalcSnapshots({
        ...state,
        events: byTimestampAsc([...state.events, event]),
      });
    }
    default:
      return state;
  }
};

const buildActivityMessage = (
  event: HoldingEvent,
  state: WealthState
): string => {
  const actor = state.users.find((user) => user.id === event.actorUserId)?.displayName ?? "System";
  const holding = state.holdings.find((entry) => entry.id === event.holdingId);
  switch (event.eventType) {
    case "MANUAL_VALUE_SET":
      return `${actor} updated ${holding?.name ?? "holding"} to ${formatCurrency(event.valueNative ?? 0, event.currency ?? "GBP")}`;
    case "API_VALUE_UPDATE":
      return `API refreshed ${holding?.name ?? "holding"} to ${formatCurrency(event.valueNative ?? 0, event.currency ?? "GBP")}`;
    case "FX_RATE_UPDATE":
      {
        const snapshotsAtOrBefore = state.snapshots.filter(
          (snapshot) => snapshot.timestamp.localeCompare(event.timestamp) <= 0
        );
        const current = snapshotsAtOrBefore[snapshotsAtOrBefore.length - 1];
        const previous = snapshotsAtOrBefore[snapshotsAtOrBefore.length - 2];
        const exposureMove =
          current && previous
            ? current.networthTotal - previous.networthTotal
            : 0;
        return `FX moved ${String(event.metadata.quoteCurrency ?? event.currency ?? "LKR")} exposure by ${formatCurrency(exposureMove, state.selectedBaseCurrency)}`;
      }
    case "OWNERSHIP_CHANGED":
      return `${actor} changed ownership on ${holding?.name ?? "holding"}`;
    case "HOLDING_CREATED":
      return `${actor} added ${holding?.name ?? "holding"}`;
    case "HOLDING_ARCHIVED":
      return `${actor} archived ${holding?.name ?? "holding"}`;
    case "CORRECTION":
      return `${actor} posted correction for ${holding?.name ?? "holding"}`;
    default:
      return `${actor} updated ${holding?.name ?? "holding"}`;
  }
};

const toActivityItems = (state: WealthState): ActivityItem[] =>
  [...state.events]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 80)
    .map((event) => ({
      id: event.eventId,
      timestamp: event.timestamp,
      message: `${buildActivityMessage(event, state)} (${formatShortDate(event.timestamp)})`,
    }));

interface WealthContextValue {
  state: WealthState;
  activityFeed: ActivityItem[];
  actions: {
    setBaseCurrency: (currency: CurrencyCode) => void;
    setViewMode: (mode: CurrencyViewMode) => void;
    setCompositionDimension: (dimension: CompositionDimension) => void;
    setCompositionValueMode: (mode: CompositionValueMode) => void;
    setTrendRange: (range: TrendRange) => void;
    addManualValuation: (holdingId: string, valueNative: number, actorUserId: string) => void;
    addFxRate: (
      baseCurrency: CurrencyCode,
      quoteCurrency: CurrencyCode,
      rate: number,
      source: string,
      actorUserId: string
    ) => void;
    applyApiRefresh: (actorUserId: string) => void;
    updateOwnership: (holdingId: string, splits: OwnershipSplit[], actorUserId: string) => void;
  };
}

const WealthContext = createContext<WealthContextValue | undefined>(undefined);

export const WealthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(wealthReducer, initialState);

  const value = useMemo<WealthContextValue>(
    () => ({
      state,
      activityFeed: toActivityItems(state),
      actions: {
        setBaseCurrency: (currency) =>
          dispatch({ type: "SET_BASE_CURRENCY", payload: currency }),
        setViewMode: (mode) => dispatch({ type: "SET_VIEW_MODE", payload: mode }),
        setCompositionDimension: (dimension) =>
          dispatch({ type: "SET_COMPOSITION_DIMENSION", payload: dimension }),
        setCompositionValueMode: (mode) =>
          dispatch({ type: "SET_COMPOSITION_VALUE_MODE", payload: mode }),
        setTrendRange: (range) => dispatch({ type: "SET_TREND_RANGE", payload: range }),
        addManualValuation: (holdingId, valueNative, actorUserId) =>
          dispatch({
            type: "ADD_MANUAL_VALUATION",
            payload: { holdingId, valueNative, actorUserId },
          }),
        addFxRate: (baseCurrency, quoteCurrency, rate, source, actorUserId) =>
          dispatch({
            type: "ADD_FX_RATE",
            payload: { baseCurrency, quoteCurrency, rate, source, actorUserId },
          }),
        applyApiRefresh: (actorUserId) =>
          dispatch({ type: "APPLY_API_REFRESH", payload: { actorUserId } }),
        updateOwnership: (holdingId, splits, actorUserId) =>
          dispatch({
            type: "UPDATE_OWNERSHIP",
            payload: { holdingId, splits, actorUserId },
          }),
      },
    }),
    [state]
  );

  return <WealthContext.Provider value={value}>{children}</WealthContext.Provider>;
};

export const useWealth = (): WealthContextValue => {
  const context = useContext(WealthContext);
  if (!context) {
    throw new Error("useWealth must be used inside WealthProvider");
  }
  return context;
};
