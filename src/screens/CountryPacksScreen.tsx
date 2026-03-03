import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { getAllCountryPacks } from "../config/countryPacks";

export const CountryPacksScreen: React.FC = () => {
  const packs = getAllCountryPacks();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Country abstraction layer</Text>
      <Text style={styles.subtitle}>
        Add country packs without schema redesign
      </Text>

      {packs.map((pack) => (
        <View key={pack.isoCode} style={styles.card}>
          <Text style={styles.packTitle}>
            {pack.isoCode} • default {pack.defaultCurrency}
          </Text>

          <Text style={styles.sectionLabel}>Asset templates</Text>
          {pack.assetTemplates.map((template) => (
            <Text key={template.templateId} style={styles.line}>
              • {template.label}
            </Text>
          ))}

          <Text style={styles.sectionLabel}>Liability templates</Text>
          {pack.liabilityTemplates.map((template) => (
            <Text key={template.templateId} style={styles.line}>
              • {template.label}
            </Text>
          ))}

          <Text style={styles.sectionLabel}>Integrations</Text>
          {pack.integrationAdapters.map((adapter) => (
            <Text key={adapter} style={styles.line}>
              • {adapter}
            </Text>
          ))}
        </View>
      ))}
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
  card: {
    backgroundColor: "#11182A",
    borderRadius: 12,
    padding: 12,
  },
  packTitle: {
    color: "#F6F9FF",
    fontWeight: "700",
    marginBottom: 8,
  },
  sectionLabel: {
    color: "#AFC5F7",
    marginTop: 6,
    marginBottom: 4,
    fontWeight: "600",
  },
  line: {
    color: "#D4DDF6",
    fontSize: 12,
    marginBottom: 2,
  },
});
