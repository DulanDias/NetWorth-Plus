import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useWealth } from "../store/WealthStore";
import { formatCurrency, formatShortDate } from "../utils/format";

export const EventsScreen: React.FC = () => {
  const { state } = useWealth();
  const events = [...state.events].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const typeCounts = events.reduce<Record<string, number>>((acc, event) => {
    acc[event.eventType] = (acc[event.eventType] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Immutable event ledger</Text>
      <Text style={styles.subtitle}>
        Append-only history powering valuations and snapshots
      </Text>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Event type volume</Text>
        {Object.entries(typeCounts).map(([eventType, count]) => (
          <Text key={eventType} style={styles.summaryLine}>
            {eventType}: {count}
          </Text>
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recent events</Text>
        {events.slice(0, 100).map((event) => (
          <View key={event.eventId} style={styles.eventRow}>
            <Text style={styles.eventType}>{event.eventType}</Text>
            <Text style={styles.eventMeta}>
              {event.holdingId} • {event.source} • {formatShortDate(event.timestamp)}
            </Text>
            {typeof event.valueNative === "number" ? (
              <Text style={styles.value}>
                {formatCurrency(event.valueNative, event.currency ?? "GBP")}
              </Text>
            ) : null}
            <Text style={styles.actor}>actor: {event.actorUserId}</Text>
          </View>
        ))}
      </View>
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
    fontSize: 24,
    fontWeight: "700",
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
    marginBottom: 8,
  },
  summaryLine: {
    color: "#D6DFF7",
    marginBottom: 4,
  },
  eventRow: {
    borderBottomColor: "#1B2540",
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  eventType: {
    color: "#9FC0FF",
    fontWeight: "700",
    marginBottom: 2,
  },
  eventMeta: {
    color: "#A1ADCF",
    fontSize: 12,
  },
  value: {
    color: "#E2EAFF",
    marginTop: 4,
    fontWeight: "600",
  },
  actor: {
    color: "#7D8AAF",
    marginTop: 2,
    fontSize: 11,
  },
});
