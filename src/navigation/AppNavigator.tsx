import React from "react";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DashboardScreen } from "../screens/DashboardScreen";
import { HoldingsScreen } from "../screens/HoldingsScreen";
import { AnalyticsScreen } from "../screens/AnalyticsScreen";
import { ActivityScreen } from "../screens/ActivityScreen";
import { EventsScreen } from "../screens/EventsScreen";
import { CountryPacksScreen } from "../screens/CountryPacksScreen";

export type RootTabParamList = {
  Dashboard: undefined;
  Holdings: undefined;
  Analytics: undefined;
  Activity: undefined;
  Events: undefined;
  Countries: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const appTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#0B1020",
    card: "#11182A",
    text: "#F6F9FF",
    border: "#1D2742",
    primary: "#2F7AF8",
  },
};

export const AppNavigator: React.FC = () => (
  <NavigationContainer theme={appTheme}>
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: "#11182A" },
        headerTintColor: "#F6F9FF",
        tabBarStyle: { backgroundColor: "#11182A", borderTopColor: "#1D2742" },
        tabBarActiveTintColor: "#2F7AF8",
        tabBarInactiveTintColor: "#7E8AAE",
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Holdings" component={HoldingsScreen} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Events" component={EventsScreen} />
      <Tab.Screen name="Countries" component={CountryPacksScreen} />
    </Tab.Navigator>
  </NavigationContainer>
);
