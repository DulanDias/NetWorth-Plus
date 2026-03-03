import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SegmentedControl } from "../components/SegmentedControl";
import { BreakdownBar } from "../components/BreakdownBar";
import { SummaryCard } from "../components/SummaryCard";
import {
  buildDriversBetweenDates,
  buildNetWorthTrend,
  buildRiskMetrics,
} from "../engine/analyticsEngine";
import { useWealth } from "../store/WealthStore";
import { TrendRange } from "../types/domain";
import { formatCurrency, formatPercent, formatSignedCurrency, formatShortDate } from "../utils/format";

const trendRanges: TrendRange[] = ["7D", "30D", "90D", "1Y", "ALL"];

export const AnalyticsScreen: React.FC = () => {
  const { state, actions } = useWealth();

  const trend = useMemo(
    () => buildNetWorthTrend(state.snapshots, state.trendRange),
    [state.snapshots, state.trendRange]
  );

  const firstPoint = trend[0];
  const lastPoint = trend[trend.length - 1];

  const drivers = useMemo(() => {
    if (!firstPoint || !lastPoint) {
      return { topGainers: [], topDecliners: [], fxEffectBaseTotal: 0 };
    }
    return buildDriversBetweenDates({
      householdId: state.selectedHouseholdId,
      startTimestamp: firstPoint.timestamp,
      endTimestamp: lastPoint.timestamp,
      baseCurrency: state.selectedBaseCurrency,
      holdings: state.holdings,
      valuations: state.valuations,
      fxRates: state.fxRates,
      events: state.events,
    });
  }, [
    firstPoint,
    lastPoint,
    state.events,
    state.fxRates,
    state.holdings,
    state.selectedBaseCurrency,
    state.selectedHouseholdId,
    state.valuations,
  ]);

  const risk = useMemo(
    () =>
      buildRiskMetrics({
        householdId: state.selectedHouseholdId,
        timestamp: lastPoint?.timestamp ?? new Date().toISOString(),
        baseCurrency: state.selectedBaseCurrency,
        holdings: state.holdings,
        valuations: state.valuations,
        fxRates: state.fxRates,
        events: state.events,
      }),
    [
      lastPoint?.timestamp,
      state.events,
      state.fxRates,
      state.holdings,
      state.selectedBaseCurrency,
      state.selectedHouseholdId,
      state.valuations,
    ]
  );

  const trendMin = trend.length ? Math.min(...trend.map((point) => point.networthTotal)) : 0;
  const trendMax = trend.length ? Math.max(...trend.map((point) => point.networthTotal)) : 0;
  const trendSpan = Math.max(trendMax - trendMin, 1);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Analytics & intelligence</Text>
      <Text style={styles.subtitle}>
        Drivers, risk metrics, and trend intelligence
      </Text>

      <SegmentedControl<TrendRange>
        options={trendRanges.map((range) => ({ label: range, value: range }))}
        value={state.trendRange}
        onChange={actions.setTrendRange}
      />

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Net worth trend ({state.trendRange})</Text>
        <View style={styles.sparklineRow}>
          {trend.slice(-24).map((point) => {
            const height = ((point.networthTotal - trendMin) / trendSpan) * 64 + 10;
            return <View key={point.timestamp} style={[styles.sparklineBar, { height }]} />;
          })}
        </View>
        {firstPoint && lastPoint ? (
          <Text style={styles.panelMeta}>
            {formatShortDate(firstPoint.timestamp)} → {formatShortDate(lastPoint.timestamp)} •{" "}
            {formatSignedCurrency(
              lastPoint.networthTotal - firstPoint.networthTotal,
              state.selectedBaseCurrency
            )}
          </Text>
        ) : null}
      </View>

      <View style={styles.grid}>
        <SummaryCard
          label="Debt / asset ratio"
          value={formatPercent(risk.debtToAssetRatioPct)}
          tone={risk.debtToAssetRatioPct < 50 ? "positive" : "negative"}
        />
        <SummaryCard
          label="Loan / value ratio"
          value={formatPercent(risk.loanToValueRatioPct)}
          tone={risk.loanToValueRatioPct < 75 ? "positive" : "negative"}
        />
        <SummaryCard
          label="Retirement readiness"
          value={formatPercent(risk.retirementReadinessPct)}
          tone={risk.retirementReadinessPct > 70 ? "positive" : "neutral"}
        />
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Top gainers</Text>
        {drivers.topGainers.map((driver) => (
          <Text key={`g-${driver.holdingId}`} style={styles.rowText}>
            {driver.holdingName}:{" "}
            {formatSignedCurrency(driver.impactBase, state.selectedBaseCurrency)}
          </Text>
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Top declines</Text>
        {drivers.topDecliners.map((driver) => (
          <Text key={`d-${driver.holdingId}`} style={styles.rowText}>
            {driver.holdingName}:{" "}
            {formatSignedCurrency(driver.impactBase, state.selectedBaseCurrency)}
          </Text>
        ))}
        <Text style={styles.panelMeta}>
          FX effect:{" "}
          {formatSignedCurrency(drivers.fxEffectBaseTotal, state.selectedBaseCurrency)}
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Currency exposure</Text>
        {Object.entries(risk.currencyExposurePct).map(([currency, pct]) => (
          <BreakdownBar
            key={`exp-${currency}`}
            label={currency}
            valueLabel={formatPercent(pct)}
            percentage={pct}
          />
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Investment allocation</Text>
        {Object.entries(risk.investmentAllocationPct).map(([bucket, pct]) => (
          <BreakdownBar
            key={`alloc-${bucket}`}
            label={bucket}
            valueLabel={formatPercent(pct)}
            percentage={pct}
          />
        ))}
      </View>

      {lastPoint ? (
        <Text style={styles.footer}>
          Latest net worth: {formatCurrency(lastPoint.networthTotal, state.selectedBaseCurrency)}
        </Text>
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
    paddingBottom: 36,
    gap: 12,
  },
  title: {
    color: "#F6F9FF",
    fontWeight: "700",
    fontSize: 24,
  },
  subtitle: {
    color: "#9FA9C6",
    fontSize: 13,
  },
  panel: {
    backgroundColor: "#11182A",
    borderRadius: 12,
    padding: 12,
  },
  panelTitle: {
    color: "#F6F9FF",
    fontWeight: "700",
    marginBottom: 10,
  },
  panelMeta: {
    color: "#9FA9C6",
    marginTop: 8,
    fontSize: 12,
  },
  sparklineRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    minHeight: 80,
  },
  sparklineBar: {
    width: 6,
    borderRadius: 3,
    backgroundColor: "#2F7AF8",
  },
  grid: {
    gap: 10,
  },
  rowText: {
    color: "#D6DFF7",
    marginBottom: 6,
  },
  footer: {
    color: "#9FA9C6",
    textAlign: "center",
    marginTop: 6,
    fontSize: 12,
  },
});
