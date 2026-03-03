export type CurrencyCode = "GBP" | "LKR" | "USD" | "EUR" | "AUD" | string;

export type CountryIsoCode = "GB" | "LK" | "US" | "EU" | "AU" | string;

export type HoldingKind = "ASSET" | "LIABILITY";

export type VisibilityMode =
  | "SHARED"
  | "PRIVATE"
  | "PRIVATE_INCLUDED_IN_TOTAL";

export type HouseholdRole = "OWNER" | "EDITOR" | "VIEWER";

export type EventSource =
  | "MANUAL"
  | "API"
  | "SYSTEM"
  | "INTEGRATION"
  | "CORRECTION";

export type HoldingEventType =
  | "HOLDING_CREATED"
  | "MANUAL_VALUE_SET"
  | "API_VALUE_UPDATE"
  | "FX_RATE_UPDATE"
  | "HOLDING_METADATA_UPDATED"
  | "OWNERSHIP_CHANGED"
  | "HOLDING_ARCHIVED"
  | "CORRECTION";

export type ValuationConfidence = "LOW" | "MEDIUM" | "HIGH";

export type ValuationSource = "MANUAL" | "API" | "INDEX" | "MODEL" | "CSV";

export type CurrencyViewMode = "CONVERTED" | "NATIVE" | "COMPOSITION";

export type CompositionDimension = "CURRENCY" | "COUNTRY" | "ASSET_TYPE";

export type CompositionValueMode = "CONVERTED" | "NATIVE";

export type TrendRange = "7D" | "30D" | "90D" | "1Y" | "ALL";

export interface CountryTemplate {
  templateId: string;
  label: string;
  kind: HoldingKind;
  notes?: string;
}

export interface CountryPackValidationRule {
  field: string;
  rule: string;
  message: string;
}

export interface CountryPack {
  isoCode: CountryIsoCode;
  defaultCurrency: CurrencyCode;
  assetTemplates: CountryTemplate[];
  liabilityTemplates: CountryTemplate[];
  validationRules: CountryPackValidationRule[];
  labels: Record<string, string>;
  regulatoryNotes: string[];
  integrationAdapters: string[];
}

export interface User {
  id: string;
  displayName: string;
}

export interface Household {
  id: string;
  name: string;
  baseCurrency: CurrencyCode;
  memberIds: string[];
}

export interface HouseholdMember {
  householdId: string;
  userId: string;
  role: HouseholdRole;
}

export interface OwnershipSplit {
  userId: string;
  percentage: number;
}

export interface Holding {
  id: string;
  householdId: string;
  name: string;
  kind: HoldingKind;
  subtype: string;
  countryIso: CountryIsoCode;
  nativeCurrency: CurrencyCode;
  visibility: VisibilityMode;
  ownershipSplits: OwnershipSplit[];
  createdAt: string;
  archivedAt?: string;
  metadata: Record<string, string | number | boolean | null>;
}

export interface HoldingEvent {
  eventId: string;
  householdId: string;
  holdingId: string;
  eventType: HoldingEventType;
  source: EventSource;
  timestamp: string;
  valueNative?: number;
  currency?: CurrencyCode;
  metadata: Record<string, string | number | boolean | null>;
  actorUserId: string;
}

export interface HoldingValuation {
  holdingId: string;
  timestamp: string;
  valueNative: number;
  currency: CurrencyCode;
  source: ValuationSource;
  confidence: ValuationConfidence;
  version: number;
}

export interface FxRateRecord {
  baseCurrency: CurrencyCode;
  quoteCurrency: CurrencyCode;
  rate: number;
  timestamp: string;
  source: string;
  version: number;
}

export interface SnapshotCurrencyBreakdown {
  currency: CurrencyCode;
  assetsTotal: number;
  liabilitiesTotal: number;
  networthTotal: number;
}

export interface CompositionSlice {
  label: string;
  valueBase: number;
  valueNative: number;
  nativeCurrency: CurrencyCode;
}

export interface DriverImpact {
  holdingId: string;
  holdingName: string;
  impactBase: number;
  reason: "VALUATION" | "FX";
}

export interface HouseholdNetWorthSnapshot {
  householdId: string;
  timestamp: string;
  baseCurrency: CurrencyCode;
  assetsTotal: number;
  liabilitiesTotal: number;
  networthTotal: number;
  nativeBreakdown: SnapshotCurrencyBreakdown[];
  fxSnapshotVersion: number;
  drivers: DriverImpact[];
}

export interface NetWorthPoint {
  timestamp: string;
  networthTotal: number;
}

export interface RiskMetrics {
  debtToAssetRatioPct: number;
  loanToValueRatioPct: number;
  currencyExposurePct: Record<CurrencyCode, number>;
  investmentAllocationPct: Record<string, number>;
  retirementReadinessPct: number;
}

export interface ActivityItem {
  id: string;
  timestamp: string;
  message: string;
}

export interface WealthState {
  users: User[];
  households: Household[];
  householdMembers: HouseholdMember[];
  holdings: Holding[];
  events: HoldingEvent[];
  valuations: HoldingValuation[];
  fxRates: FxRateRecord[];
  snapshots: HouseholdNetWorthSnapshot[];
  selectedHouseholdId: string;
  selectedBaseCurrency: CurrencyCode;
  currencyViewMode: CurrencyViewMode;
  compositionDimension: CompositionDimension;
  compositionValueMode: CompositionValueMode;
  trendRange: TrendRange;
}
