import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useWealth } from "../store/WealthStore";
import { formatShortDate } from "../utils/format";

export const ActivityScreen: React.FC = () => {
  const { state, activityFeed } = useWealth();

  const household = state.households.find(
    (entry) => entry.id === state.selectedHouseholdId
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Couples mode</Text>
      <Text style={styles.subtitle}>
        Roles, permissions, and household activity stream
      </Text>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>{household?.name}</Text>
        {state.householdMembers
          .filter((member) => member.householdId === state.selectedHouseholdId)
          .map((member) => {
            const user = state.users.find((entry) => entry.id === member.userId);
            return (
              <View key={member.userId} style={styles.memberRow}>
                <Text style={styles.memberName}>{user?.displayName ?? member.userId}</Text>
                <Text style={styles.memberRole}>{member.role}</Text>
              </View>
            );
          })}
        <Text style={styles.helperText}>
          Visibility modes: SHARED, PRIVATE, and PRIVATE_INCLUDED_IN_TOTAL are supported per holding.
        </Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Activity feed</Text>
        {activityFeed.map((item) => (
          <View key={item.id} style={styles.eventRow}>
            <Text style={styles.eventMessage}>{item.message}</Text>
            <Text style={styles.eventTime}>{formatShortDate(item.timestamp)}</Text>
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
    paddingBottom: 32,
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
  memberRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  memberName: {
    color: "#D6DFF7",
    fontWeight: "600",
  },
  memberRole: {
    color: "#8FB2FF",
    fontWeight: "700",
    fontSize: 12,
  },
  helperText: {
    color: "#9FA9C6",
    fontSize: 12,
    marginTop: 8,
  },
  eventRow: {
    borderBottomColor: "#1C2540",
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  eventMessage: {
    color: "#D6DFF7",
    fontSize: 13,
    marginBottom: 2,
  },
  eventTime: {
    color: "#8693B8",
    fontSize: 11,
  },
});
