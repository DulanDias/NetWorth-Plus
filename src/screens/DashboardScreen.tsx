import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SegmentedControl } from "../components/SegmentedControl";
import { SummaryCard } from "../components/SummaryCard";
import { BreakdownBar } from "../components/BreakdownBar";
import { useWealth } from "../store/WealthStore";
import { buildCompositionSlices, buildHoldingValuesAsOf } from "../engine/wealthEngine";
import { formatCurrency, formatShortDate, formatSignedCurrency } from "../utils/format";
import {
  CompositionDimension,
  CompositionValueMode,
  CurrencyCode,
  CurrencyViewMode,
} from "../types/domain";

const baseCurrencyOptions: CurrencyCode[] = ["GBP", "LKR", "USD", "EUR", "AUD"];

export const DashboardScreen: React.FC = () => {
  const { state, actions } = useWealth();

  const latestSnapshot = state.snapshots[state.snapshots.length - 1];
  const timestamp = latestSnapshot?.timestamp ?? new Date().toISOString();

  const holdingValues = useMemo(
    () =>
      buildHoldingValuesAsOf(
        state.selectedHouseholdId,
        timestamp,
        state.selectedBaseCurrency,
        state.holdings,
        state.valuations,
        state.fxRates,
        state.events
      ),
    [
      state.events,
      state.fxRates,
      state.holdings,
      state.selectedBaseCurrency,
      state.selectedHouseholdId,
      state.valuations,
      timestamp,
    ]
  );

  const compositionSlices = useMemo(
    () =>
      buildCompositionSlices(
        holdingValues,
        state.compositionDimension,
        state.compositionValueMode
      ),
    [holdingValues, state.compositionDimension, state.compositionValueMode]
  );

  const totalCompositionValue =
    state.compositionValueMode === "CONVERTED"
      ? compositionSlices.reduce((sum, slice) => sum + Math.abs(slice.valueBase), 0)
      : compositionSlices.reduce((sum, slice) => sum + Math.abs(slice.valueNative), 0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Cross-Border Household Net Worth</Text>
      <Text style={styles.subheading}>
        Last snapshot {formatShortDate(timestamp)} • FX version {latestSnapshot?.fxSnapshotVersion ?? 0}
      </Text>

      <Text style={styles.sectionLabel}>Base currency</Text>
      <View style={styles.rowWrap}>
        {baseCurrencyOptions.map((currency) => {
          const selected = currency === state.selectedBaseCurrency;
          return (
            <Text
              key={currency}
              style={[styles.currencyChip, selected && styles.currencyChipSelected]}
              onPress={() => actions.setBaseCurrency(currency)}
            >
              {currency}
            </Text>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Currency mode</Text>
      <SegmentedControl<CurrencyViewMode>
        options={[
          { label: "Converted", value: "CONVERTED" },
          { label: "Native", value: "NATIVE" },
          { label: "Composition", value: "COMPOSITION" },
        ]}
        value={state.currencyViewMode}
        onChange={actions.setViewMode}
      />

      {state.currencyViewMode === "CONVERTED" && latestSnapshot ? (
        <View style={styles.grid}>
          <SummaryCard
            label="Assets"
            value={formatCurrency(latestSnapshot.assetsTotal, state.selectedBaseCurrency)}
          />
          <SummaryCard
            label="Liabilities"
            value={formatCurrency(latestSnapshot.liabilitiesTotal, state.selectedBaseCurrency)}
            tone="negative"
          />
          <SummaryCard
            label="Net worth"
            value={formatCurrency(latestSnapshot.networthTotal, state.selectedBaseCurrency)}
            tone={latestSnapshot.networthTotal >= 0 ? "positive" : "negative"}
          />
        </View>
      ) : null}

      {state.currencyViewMode === "NATIVE" && latestSnapshot ? (
        <View style={styles.panel}>
          {latestSnapshot.nativeBreakdown.map((entry) => (
            <View key={entry.currency} style={styles.nativeCard}>
              <Text style={styles.nativeTitle}>{entry.currency}</Text>
              <Text style={styles.nativeLine}>
                Assets: {formatCurrency(entry.assetsTotal, entry.currency)}
              </Text>
              <Text style={styles.nativeLine}>
                Liabilities: {formatCurrency(entry.liabilitiesTotal, entry.currency)}
              </Text>
              <Text style={styles.nativeNet}>
                Net: {formatSignedCurrency(entry.networthTotal, entry.currency)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {state.currencyViewMode === "COMPOSITION" ? (
        <View style={styles.panel}>
          <Text style={styles.sectionLabel}>Composition by</Text>
          <SegmentedControl<CompositionDimension>
            options={[
              { label: "Currency", value: "CURRENCY" },
              { label: "Country", value: "COUNTRY" },
              { label: "Asset type", value: "ASSET_TYPE" },
            ]}
            value={state.compositionDimension}
            onChange={actions.setCompositionDimension}
          />
          <View style={styles.compositionMode}>
            <SegmentedControl<CompositionValueMode>
              options={[
                { label: "Converted", value: "CONVERTED" },
                { label: "Native", value: "NATIVE" },
              ]}
              value={state.compositionValueMode}
              onChange={actions.setCompositionValueMode}
            />
          </View>
          <View style={styles.breakdownWrap}>
            {compositionSlices.map((slice) => {
              const value =
                state.compositionValueMode === "CONVERTED"
                  ? slice.valueBase
                  : slice.valueNative;
              const pct = totalCompositionValue > 0 ? (Math.abs(value) / totalCompositionValue) * 100 : 0;
              const valueLabel =
                state.compositionValueMode === "CONVERTED"
                  ? formatSignedCurrency(slice.valueBase, state.selectedBaseCurrency)
                  : formatSignedCurrency(slice.valueNative, slice.nativeCurrency);
              return (
                <BreakdownBar
                  key={slice.label}
                  label={slice.label}
                  valueLabel={valueLabel}
                  percentage={pct}
                />
              );
            })}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0B1020",
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 14,
  },
  heading: {
    color: "#F6F9FF",
    fontSize: 24,
    fontWeight: "700",
  },
  subheading: {
    color: "#9FA9C6",
    fontSize: 12,
  },
  sectionLabel: {
    color: "#D7DEEE",
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  currencyChip: {
    color: "#B9C5E5",
    borderColor: "#2A3556",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "600",
  },
  currencyChipSelected: {
    borderColor: "#2F7AF8",
    color: "#2F7AF8",
  },
  grid: {
    gap: 10,
  },
  panel: {
    marginTop: 8,
    backgroundColor: "#11182A",
    borderRadius: 12,
    padding: 12,
  },
  nativeCard: {
    paddingVertical: 10,
    borderBottomColor: "#1D2742",
    borderBottomWidth: 1,
  },
  nativeTitle: {
    color: "#F6F9FF",
    fontWeight: "700",
    marginBottom: 6,
  },
  nativeLine: {
    color: "#C2CCE7",
    fontSize: 13,
    marginBottom: 2,
  },
  nativeNet: {
    color: "#4CD964",
    fontWeight: "700",
    marginTop: 2,
  },
  breakdownWrap: {
    marginTop: 10,
  },
  compositionMode: {
    marginTop: 10,
  },
});
