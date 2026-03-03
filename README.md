# NetWorth Plus (Expo React Native)

Cross-Border Household Net Worth Platform mobile application.

This project is a React Native Expo app implementing a native-first, event-sourced household wealth intelligence system for multi-country and multi-currency households (phase 1: UK + Sri Lanka).

## Product highlights implemented

- Native-currency holding storage
- Immutable append-only event ledger
- Historical FX conversion with closest-prior rate selection
- Household net worth snapshots and time-series trending
- Country pack abstraction (GB + LK) for extensibility
- Couples mode (ownership splits, roles, visibility states)
- Analytics (trend, drivers, and risk metrics)
- API-style valuation refresh simulation

## Architecture in app

- **UI (Expo React Native):**
  - Dashboard (converted/native/composition views)
  - Holdings (assets/liabilities, ownership, manual + API updates)
  - Analytics (trends, drivers, risk ratios)
  - Activity feed
  - Immutable event ledger explorer
  - Country pack explorer
- **Core engines (pure TS):**
  - `fxEngine.ts` (historical FX lookup and conversion)
  - `wealthEngine.ts` (as-of valuation, snapshots, composition)
  - `analyticsEngine.ts` (trends, drivers, risk metrics)
- **Event store/state:**
  - `WealthStore.tsx` reducer-based event sourcing approach
  - Events and valuations are append-only in arrays; history is never overwritten

## Country abstraction

Country packs are defined in `src/config/countryPacks.ts` with:

- ISO code
- Default currency
- Asset and liability templates
- Validation rules
- Regulatory notes
- Integration adapters

Adding a new country requires adding a pack (and FX data support), with no schema redesign.

## Data model coverage

The domain model (`src/types/domain.ts`) covers:

- users, households, household members
- holdings
- holding events
- holding valuations
- fx rates
- household net worth snapshots

## Run locally

```bash
npm install
npm run start
```

Then open Expo on iOS/Android/Web.

## Useful scripts

```bash
npm run typecheck
npm run android
npm run ios
npm run web
```

## Notes

- This implementation is mobile-first and self-contained with seeded data.
- Integration adapters (open banking, land registry, market feeds) are represented as pluggable interfaces/config placeholders in the current phase and simulated by API refresh events.