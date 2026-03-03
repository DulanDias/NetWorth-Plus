import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>): React.JSX.Element {
  return (
    <View style={styles.container}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.button, selected && styles.buttonSelected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#171D30",
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  button: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  buttonSelected: {
    backgroundColor: "#2F7AF8",
  },
  label: {
    color: "#9FA9C6",
    fontSize: 12,
    fontWeight: "600",
  },
  labelSelected: {
    color: "#F6F9FF",
  },
});
