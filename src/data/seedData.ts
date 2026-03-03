import {
  FxRateRecord,
  Holding,
  HoldingEvent,
  HoldingValuation,
  Household,
  HouseholdMember,
  User,
} from "../types/domain";

const DAY_MS = 24 * 60 * 60 * 1000;

const isoDaysAgo = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * DAY_MS).toISOString();

export const seedUsers: User[] = [
  { id: "user-alex", displayName: "Alex" },
  { id: "user-nimali", displayName: "Nimali" },
];

export const seedHouseholds: Household[] = [
  {
    id: "household-1",
    name: "Alex & Nimali Household",
    baseCurrency: "GBP",
    memberIds: ["user-alex", "user-nimali"],
  },
];

export const seedMembers: HouseholdMember[] = [
  { householdId: "household-1", userId: "user-alex", role: "OWNER" },
  { householdId: "household-1", userId: "user-nimali", role: "EDITOR" },
];

export const seedHoldings: Holding[] = [
  {
    id: "holding-uk-home",
    householdId: "household-1",
    name: "London Primary Residence",
    kind: "ASSET",
    subtype: "GB_PRIMARY_RESIDENCE",
    countryIso: "GB",
    nativeCurrency: "GBP",
    visibility: "SHARED",
    ownershipSplits: [
      { userId: "user-alex", percentage: 50 },
      { userId: "user-nimali", percentage: 50 },
    ],
    createdAt: isoDaysAgo(400),
    metadata: {
      address: "Southwark, London",
      valuationMethod: "Comparable sales",
      linkedMortgageId: "holding-uk-mortgage",
    },
  },
  {
    id: "holding-uk-mortgage",
    householdId: "household-1",
    name: "UK Mortgage",
    kind: "LIABILITY",
    subtype: "GB_MORTGAGE",
    countryIso: "GB",
    nativeCurrency: "GBP",
    visibility: "SHARED",
    ownershipSplits: [
      { userId: "user-alex", percentage: 50 },
      { userId: "user-nimali", percentage: 50 },
    ],
    createdAt: isoDaysAgo(400),
    metadata: {
      principal: 340000,
      rateType: "Fixed",
      interestRatePct: 4.8,
      termYears: 25,
      fixedEndDate: isoDaysAgo(-320),
      monthlyPayment: 1750,
    },
  },
  {
    id: "holding-uk-sipp",
    householdId: "household-1",
    name: "Alex SIPP",
    kind: "ASSET",
    subtype: "GB_SIPP",
    countryIso: "GB",
    nativeCurrency: "GBP",
    visibility: "PRIVATE_INCLUDED_IN_TOTAL",
    ownershipSplits: [{ userId: "user-alex", percentage: 100 }],
    createdAt: isoDaysAgo(350),
    metadata: {
      provider: "Vanguard",
      growthProjectionPct: 6.2,
      employerContributionPct: 4,
    },
  },
  {
    id: "holding-lk-epf",
    householdId: "household-1",
    name: "Nimali EPF",
    kind: "ASSET",
    subtype: "LK_EPF",
    countryIso: "LK",
    nativeCurrency: "LKR",
    visibility: "PRIVATE_INCLUDED_IN_TOTAL",
    ownershipSplits: [{ userId: "user-nimali", percentage: 100 }],
    createdAt: isoDaysAgo(330),
    metadata: {
      contributionType: "Manual",
      growthProjectionPct: 8.1,
    },
  },
  {
    id: "holding-lk-fd",
    householdId: "household-1",
    name: "Sri Lanka Fixed Deposit",
    kind: "ASSET",
    subtype: "LK_FIXED_DEPOSIT",
    countryIso: "LK",
    nativeCurrency: "LKR",
    visibility: "SHARED",
    ownershipSplits: [
      { userId: "user-alex", percentage: 30 },
      { userId: "user-nimali", percentage: 70 },
    ],
    createdAt: isoDaysAgo(180),
    metadata: {
      bank: "Commercial Bank",
      maturityDate: isoDaysAgo(-160),
      ratePct: 10.5,
    },
  },
  {
    id: "holding-lk-land",
    householdId: "household-1",
    name: "Galle Land Parcel",
    kind: "ASSET",
    subtype: "LK_LAND",
    countryIso: "LK",
    nativeCurrency: "LKR",
    visibility: "SHARED",
    ownershipSplits: [
      { userId: "user-alex", percentage: 50 },
      { userId: "user-nimali", percentage: 50 },
    ],
    createdAt: isoDaysAgo(500),
    metadata: {
      valuationMethod: "Index-based",
      district: "Galle",
    },
  },
  {
    id: "holding-uk-student-loan",
    householdId: "household-1",
    name: "Alex Student Loan Plan 2",
    kind: "LIABILITY",
    subtype: "GB_STUDENT_LOAN",
    countryIso: "GB",
    nativeCurrency: "GBP",
    visibility: "PRIVATE_INCLUDED_IN_TOTAL",
    ownershipSplits: [{ userId: "user-alex", percentage: 100 }],
    createdAt: isoDaysAgo(700),
    metadata: {
      plan: "Plan 2",
      interestRatePct: 7.3,
    },
  },
];

const valuationSeries = [
  { daysAgo: 120, suffix: "v1" },
  { daysAgo: 90, suffix: "v2" },
  { daysAgo: 60, suffix: "v3" },
  { daysAgo: 30, suffix: "v4" },
  { daysAgo: 7, suffix: "v5" },
  { daysAgo: 0, suffix: "v6" },
] as const;

const holdingValueMap: Record<string, number[]> = {
  "holding-uk-home": [430000, 435000, 440000, 446000, 449000, 452000],
  "holding-uk-mortgage": [305000, 302500, 300200, 297800, 296900, 295700],
  "holding-uk-sipp": [78000, 80500, 82000, 84500, 86000, 87100],
  "holding-lk-epf": [8300000, 8450000, 8600000, 8810000, 8950000, 9100000],
  "holding-lk-fd": [3900000, 3950000, 4010000, 4080000, 4130000, 4190000],
  "holding-lk-land": [6500000, 6580000, 6660000, 6780000, 6880000, 6950000],
  "holding-uk-student-loan": [26000, 25800, 25500, 25300, 25150, 24980],
};

export const seedValuations: HoldingValuation[] = seedHoldings.flatMap((holding) => {
  const values = holdingValueMap[holding.id] ?? [];
  return valuationSeries.map((point, index) => ({
    holdingId: holding.id,
    timestamp: isoDaysAgo(point.daysAgo),
    valueNative: values[index] ?? 0,
    currency: holding.nativeCurrency,
    source:
      point.daysAgo % 30 === 0
        ? "API"
        : holding.countryIso === "LK"
          ? "MANUAL"
          : "INDEX",
    confidence: point.daysAgo <= 7 ? "HIGH" : "MEDIUM",
    version: index + 1,
  }));
});

export const seedFxRates: FxRateRecord[] = [
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 368.1, timestamp: isoDaysAgo(130), source: "ECB", version: 1 },
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 370.8, timestamp: isoDaysAgo(90), source: "ECB", version: 2 },
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 374.2, timestamp: isoDaysAgo(60), source: "ECB", version: 3 },
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 379.5, timestamp: isoDaysAgo(30), source: "ECB", version: 4 },
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 382.4, timestamp: isoDaysAgo(7), source: "ECB", version: 5 },
  { baseCurrency: "GBP", quoteCurrency: "LKR", rate: 385.0, timestamp: isoDaysAgo(0), source: "ECB", version: 6 },
  { baseCurrency: "GBP", quoteCurrency: "USD", rate: 1.28, timestamp: isoDaysAgo(30), source: "ECB", version: 7 },
  { baseCurrency: "GBP", quoteCurrency: "EUR", rate: 1.17, timestamp: isoDaysAgo(30), source: "ECB", version: 8 },
  { baseCurrency: "GBP", quoteCurrency: "AUD", rate: 1.95, timestamp: isoDaysAgo(30), source: "ECB", version: 9 },
];

const createdEvents: HoldingEvent[] = seedHoldings.map((holding, index) => ({
  eventId: `event-create-${index + 1}`,
  householdId: holding.householdId,
  holdingId: holding.id,
  eventType: "HOLDING_CREATED",
  source: "SYSTEM",
  timestamp: holding.createdAt,
  valueNative: undefined,
  currency: holding.nativeCurrency,
  metadata: {
    subtype: holding.subtype,
    visibility: holding.visibility,
    country: holding.countryIso,
  },
  actorUserId: index % 2 === 0 ? "user-alex" : "user-nimali",
}));

const valuationEvents: HoldingEvent[] = seedValuations.map((valuation, index) => ({
  eventId: `event-valuation-${index + 1}`,
  householdId: "household-1",
  holdingId: valuation.holdingId,
  eventType: valuation.source === "MANUAL" ? "MANUAL_VALUE_SET" : "API_VALUE_UPDATE",
  source: valuation.source === "MANUAL" ? "MANUAL" : "API",
  timestamp: valuation.timestamp,
  valueNative: valuation.valueNative,
  currency: valuation.currency,
  metadata: {
    valuationSource: valuation.source,
    confidence: valuation.confidence,
    version: valuation.version,
  },
  actorUserId: valuation.source === "MANUAL" ? "user-nimali" : "user-alex",
}));

const fxEvents: HoldingEvent[] = seedFxRates.map((rate, index) => ({
  eventId: `event-fx-${index + 1}`,
  householdId: "household-1",
  holdingId: "system-fx",
  eventType: "FX_RATE_UPDATE",
  source: "SYSTEM",
  timestamp: rate.timestamp,
  valueNative: rate.rate,
  currency: rate.quoteCurrency,
  metadata: {
    base: rate.baseCurrency,
    quote: rate.quoteCurrency,
    source: rate.source,
    version: rate.version,
  },
  actorUserId: "user-alex",
}));

export const seedEvents: HoldingEvent[] = [
  ...createdEvents,
  ...valuationEvents,
  ...fxEvents,
].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
