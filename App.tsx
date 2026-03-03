import "react-native-gesture-handler";
import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { WealthProvider } from "./src/store/WealthStore";
import { AppNavigator } from "./src/navigation/AppNavigator";

export default function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <WealthProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </WealthProvider>
    </SafeAreaProvider>
  );
}
