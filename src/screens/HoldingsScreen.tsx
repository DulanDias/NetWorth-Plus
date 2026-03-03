import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  buildHoldingValuesAsOf,
  getLatestValuationAtOrBefore,
  getOwnershipSplitsAsOf,
} from "../engine/wealthEngine";
import { estimateInterestSavedWithOverpayment } from "../engine/mortgageEngine";
import { useWealth } from "../store/WealthStore";
import { formatCurrency, formatPercent } from "../utils/format";

const ownershipString = (
  splits: { userId: string; percentage: number }[],
  nameMap: Map<string, string>
): string =>
  splits
    .map((split) => `${nameMap.get(split.userId) ?? split.userId}: ${formatPercent(split.percentage)}`)
    .join(" • ");

export const HoldingsScreen: React.FC = () => {
  const { state, actions } = useWealth();
  const latestSnapshot = state.snapshots[state.snapshots.length - 1];
  const asOf = latestSnapshot?.timestamp ?? new Date().toISOString();

  const holdingValues = useMemo(
    () =>
      buildHoldingValuesAsOf(
        state.selectedHouseholdId,
        asOf,
        state.selectedBaseCurrency,
        state.holdings,
        state.valuations,
        state.fxRates,
        state.events
      ),
    [
      asOf,
      state.events,
      state.fxRates,
      state.holdings,
      state.selectedBaseCurrency,
      state.selectedHouseholdId,
      state.valuations,
    ]
  );

  const nameMap = useMemo(
    () => new Map(state.users.map((user) => [user.id, user.displayName])),
    [state.users]
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Holdings & liabilities</Text>
      <Text style={styles.subtitle}>
        Native-first storage with immutable valuation events
      </Text>
      <Pressable
        style={styles.refreshButton}
        onPress={() => actions.applyApiRefresh("user-alex")}
      >
        <Text style={styles.refreshButtonText}>Run API valuation refresh</Text>
      </Pressable>

      {state.holdings.map((holding) => {
        const value = holdingValues.find((entry) => entry.holdingId === holding.id);
        const latestNative = getLatestValuationAtOrBefore(holding.id, state.valuations, asOf);
        const nativeValue = latestNative?.valueNative ?? 0;
        const ownershipSplits = getOwnershipSplitsAsOf(holding, state.events, asOf);
        const ownership = ownershipString(ownershipSplits, nameMap);
        const firstSplit = ownershipSplits[0];
        const secondSplit = ownershipSplits[1];
        const isMortgage = holding.subtype.includes("MORTGAGE");
        const mortgagePrincipal = Number(holding.metadata.principal ?? nativeValue);
        const mortgageRatePct = Number(holding.metadata.interestRatePct ?? 0);
        const mortgageTermYears = Number(holding.metadata.termYears ?? 25);
        const mortgagePayment = Number(holding.metadata.monthlyPayment ?? 0);
        const mortgageImpact =
          isMortgage && mortgagePrincipal > 0 && mortgageRatePct > 0
            ? estimateInterestSavedWithOverpayment(
                {
                  principal: mortgagePrincipal,
                  annualRatePct: mortgageRatePct,
                  termYears: mortgageTermYears,
                  monthlyPayment: mortgagePayment > 0 ? mortgagePayment : undefined,
                },
                200
              )
            : null;

        return (
          <View key={holding.id} style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.cardTitle}>{holding.name}</Text>
              <Text
                style={[
                  styles.kindPill,
                  holding.kind === "ASSET" ? styles.assetPill : styles.liabilityPill,
                ]}
              >
                {holding.kind}
              </Text>
            </View>
            <Text style={styles.meta}>
              {holding.countryIso} • {holding.subtype} • {holding.visibility}
            </Text>
            <Text style={styles.valueLine}>
              Native: {formatCurrency(nativeValue, holding.nativeCurrency)}
            </Text>
            <Text style={styles.valueLine}>
              Converted:{" "}
              {formatCurrency(value?.convertedValue ?? 0, state.selectedBaseCurrency)}
            </Text>
            <Text style={styles.meta}>Ownership: {ownership}</Text>
            {mortgageImpact ? (
              <Text style={styles.meta}>
                Mortgage simulator (+200/mo): save{" "}
                {formatCurrency(mortgageImpact.interestSaved, holding.nativeCurrency)} interest,{" "}
                {mortgageImpact.monthsSaved} months faster
              </Text>
            ) : null}

            <View style={styles.actionsRow}>
              <Pressable
                style={styles.cardAction}
                onPress={() =>
                  actions.addManualValuation(
                    holding.id,
                    Math.round(nativeValue * 1.02),
                    "user-alex"
                  )
                }
              >
                <Text style={styles.cardActionText}>Manual +2%</Text>
              </Pressable>
              <Pressable
                style={styles.cardAction}
                onPress={() =>
                  actions.addManualValuation(
                    holding.id,
                    Math.round(nativeValue * 0.98),
                    "user-nimali"
                  )
                }
              >
                <Text style={styles.cardActionText}>Manual -2%</Text>
              </Pressable>
              {firstSplit && secondSplit ? (
                <Pressable
                  style={styles.cardAction}
                  onPress={() =>
                    actions.updateOwnership(
                      holding.id,
                      [
                        { userId: firstSplit.userId, percentage: 60 },
                        { userId: secondSplit.userId, percentage: 40 },
                      ],
                      "user-alex"
                    )
                  }
                >
                  <Text style={styles.cardActionText}>Set 60/40</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}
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
  refreshButton: {
    backgroundColor: "#2F7AF8",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 4,
  },
  refreshButtonText: {
    color: "#F8FBFF",
    fontWeight: "700",
    fontSize: 13,
  },
  card: {
    backgroundColor: "#11182A",
    borderRadius: 12,
    padding: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cardTitle: {
    color: "#F6F9FF",
    fontWeight: "700",
    flex: 1,
    marginRight: 10,
  },
  kindPill: {
    fontSize: 11,
    fontWeight: "700",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: "hidden",
  },
  assetPill: {
    color: "#65E286",
    backgroundColor: "#173724",
  },
  liabilityPill: {
    color: "#FF9191",
    backgroundColor: "#351919",
  },
  meta: {
    color: "#9FA9C6",
    fontSize: 12,
    marginBottom: 4,
  },
  valueLine: {
    color: "#D8E1F8",
    fontWeight: "600",
    marginBottom: 4,
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  cardAction: {
    backgroundColor: "#1D2742",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  cardActionText: {
    color: "#BDD0FF",
    fontSize: 12,
    fontWeight: "600",
  },
});
