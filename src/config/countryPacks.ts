import { CountryPack, CountryTemplate } from "../types/domain";

const gbAssetTemplates: CountryTemplate[] = [
  { templateId: "GB_CURRENT_ACCOUNT", label: "Current account", kind: "ASSET" },
  { templateId: "GB_SAVINGS_ACCOUNT", label: "Savings account", kind: "ASSET" },
  { templateId: "GB_PREMIUM_BONDS", label: "Premium Bonds", kind: "ASSET" },
  { templateId: "GB_ISA", label: "ISA", kind: "ASSET" },
  { templateId: "GB_SIPP", label: "SIPP", kind: "ASSET" },
  {
    templateId: "GB_WORKPLACE_PENSION",
    label: "Workplace pension",
    kind: "ASSET",
  },
  {
    templateId: "GB_PRIMARY_RESIDENCE",
    label: "Primary residence",
    kind: "ASSET",
  },
  { templateId: "GB_RENTAL_PROPERTY", label: "Rental property", kind: "ASSET" },
  {
    templateId: "GB_INVESTMENT_ACCOUNT",
    label: "Stocks / ETFs / funds",
    kind: "ASSET",
  },
];

const gbLiabilityTemplates: CountryTemplate[] = [
  { templateId: "GB_MORTGAGE", label: "Mortgage", kind: "LIABILITY" },
  { templateId: "GB_STUDENT_LOAN", label: "Student loan", kind: "LIABILITY" },
  { templateId: "GB_CREDIT_CARD", label: "Credit card", kind: "LIABILITY" },
  { templateId: "GB_TAX_LIABILITY", label: "Tax liability", kind: "LIABILITY" },
  { templateId: "GB_PERSONAL_LOAN", label: "Personal loan", kind: "LIABILITY" },
];

const lkAssetTemplates: CountryTemplate[] = [
  { templateId: "LK_CURRENT_ACCOUNT", label: "Current account", kind: "ASSET" },
  { templateId: "LK_FIXED_DEPOSIT", label: "Fixed deposit", kind: "ASSET" },
  { templateId: "LK_EPF", label: "EPF", kind: "ASSET" },
  { templateId: "LK_ETF", label: "ETF", kind: "ASSET" },
  { templateId: "LK_CSE_EQUITY", label: "CSE equities", kind: "ASSET" },
  { templateId: "LK_LAND", label: "Land parcel", kind: "ASSET" },
  { templateId: "LK_PENSION_MANUAL", label: "Manual pension", kind: "ASSET" },
];

const lkLiabilityTemplates: CountryTemplate[] = [
  { templateId: "LK_MORTGAGE", label: "Mortgage", kind: "LIABILITY" },
  { templateId: "LK_PERSONAL_LOAN", label: "Personal loan", kind: "LIABILITY" },
  { templateId: "LK_CREDIT_CARD", label: "Credit card", kind: "LIABILITY" },
  { templateId: "LK_TAX_LIABILITY", label: "Tax liability", kind: "LIABILITY" },
];

export const COUNTRY_PACKS: Record<string, CountryPack> = {
  GB: {
    isoCode: "GB",
    defaultCurrency: "GBP",
    assetTemplates: gbAssetTemplates,
    liabilityTemplates: gbLiabilityTemplates,
    validationRules: [
      {
        field: "ownershipPercentage",
        rule: "sum == 100",
        message: "Ownership splits must sum to 100%",
      },
      {
        field: "mortgageTermYears",
        rule: "1 <= value <= 40",
        message: "Mortgage term must be between 1 and 40 years",
      },
    ],
    labels: {
      pension: "Pension",
      studentLoanPlan: "Student loan plan",
      regulator: "FCA",
    },
    regulatoryNotes: [
      "Open Banking consent renewal required every 90 days.",
      "Land Registry data may lag by several weeks.",
    ],
    integrationAdapters: ["open-banking-uk", "land-registry-uk", "market-data"],
  },
  LK: {
    isoCode: "LK",
    defaultCurrency: "LKR",
    assetTemplates: lkAssetTemplates,
    liabilityTemplates: lkLiabilityTemplates,
    validationRules: [
      {
        field: "fixedDepositMaturityDate",
        rule: "date > openedDate",
        message: "FD maturity date must be after open date",
      },
      {
        field: "ownershipPercentage",
        rule: "sum == 100",
        message: "Ownership splits must sum to 100%",
      },
    ],
    labels: {
      pension: "EPF / ETF",
      market: "CSE",
      regulator: "CBSL",
    },
    regulatoryNotes: [
      "EPF and ETF often require manual updates.",
      "CSE feeds can be imported manually or by CSV.",
    ],
    integrationAdapters: ["epf-manual", "etf-manual", "cse-csv"],
  },
};

export const getCountryPack = (isoCode: string): CountryPack | undefined =>
  COUNTRY_PACKS[isoCode];

export const getAllCountryPacks = (): CountryPack[] =>
  Object.values(COUNTRY_PACKS);
