import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAppSettings } from "../settings/SettingsContext";

import MoreMenuScreen, { MoreStackParamList } from "../screens/MoreMenuScreen";
import GradesScreen from "../screens/GradesScreen";
import PercentagesScreen from "../screens/PercentagesScreen";
import FractionsScreen from "../screens/FractionsScreen";

const Stack = createNativeStackNavigator<MoreStackParamList>();

export default function MoreStack() {
  const { settings } = useAppSettings();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: settings.reduceMotion ? "none" : "default",
      }}
    >
      <Stack.Screen name="MoreMenu" component={MoreMenuScreen} />
      <Stack.Screen name="Grades" component={GradesScreen} />
      <Stack.Screen name="Percentages" component={PercentagesScreen} />
      <Stack.Screen name="Fractions" component={FractionsScreen} />
    </Stack.Navigator>
  );
}
