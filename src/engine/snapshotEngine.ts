import {
  CurrencyCode,
  FxRateRecord,
  Holding,
  HoldingEvent,
  HoldingValuation,
} from "../types/domain";
import { buildHistoricalSnapshots, buildHouseholdSnapshot } from "./wealthEngine";

export const rebuildHouseholdSnapshots = ({
  householdId,
  baseCurrency,
  holdings,
  valuations,
  fxRates,
  events = [],
}: {
  householdId: string;
  baseCurrency: CurrencyCode;
  holdings: Holding[];
  valuations: HoldingValuation[];
  fxRates: FxRateRecord[];
  events?: HoldingEvent[];
}) =>
  buildHistoricalSnapshots(
    householdId,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events
  );

export const buildCurrentSnapshot = ({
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
}) =>
  buildHouseholdSnapshot({
    householdId,
    timestamp,
    baseCurrency,
    holdings,
    valuations,
    fxRates,
    events,
  });
