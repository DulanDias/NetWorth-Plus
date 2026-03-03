import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface BreakdownBarProps {
  label: string;
  valueLabel: string;
  percentage: number;
  color?: string;
}

export const BreakdownBar: React.FC<BreakdownBarProps> = ({
  label,
  valueLabel,
  percentage,
  color = "#2F7AF8",
}) => (
  <View style={styles.container}>
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{valueLabel}</Text>
    </View>
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, percentage))}%`, backgroundColor: color }]} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: {
    color: "#D7DEEE",
    fontSize: 13,
    fontWeight: "500",
  },
  value: {
    color: "#A8B4D3",
    fontSize: 12,
  },
  track: {
    backgroundColor: "#202841",
    height: 8,
    borderRadius: 6,
    overflow: "hidden",
  },
  fill: {
    height: 8,
    borderRadius: 6,
  },
});
