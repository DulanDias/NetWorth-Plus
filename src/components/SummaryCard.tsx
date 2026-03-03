import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface SummaryCardProps {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  label,
  value,
  tone = "neutral",
}) => (
  <View style={styles.card}>
    <Text style={styles.label}>{label}</Text>
    <Text
      style={[
        styles.value,
        tone === "positive"
          ? styles.positive
          : tone === "negative"
            ? styles.negative
            : null,
      ]}
    >
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#171D30",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flex: 1,
  },
  label: {
    color: "#9FA9C6",
    fontSize: 12,
    marginBottom: 8,
  },
  value: {
    color: "#F6F9FF",
    fontSize: 20,
    fontWeight: "700",
  },
  positive: {
    color: "#4CD964",
  },
  negative: {
    color: "#FF7A7A",
  },
});
