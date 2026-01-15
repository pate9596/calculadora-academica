import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { ApplicationProvider, IconRegistry } from "@ui-kitten/components";
import { EvaIconsPack } from "@ui-kitten/eva-icons";
import * as eva from "@eva-design/eva";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";

import CalculatorScreen from "./src/screens/CalculatorScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import MoreStack from "./src/navigation/MoreStack";
import { SettingsProvider, useAppSettings } from "./src/settings/SettingsContext";

const Tab = createBottomTabNavigator();

function AppInner() {
  const { settings, ready } = useAppSettings();
  const isDark = settings.darkMode;

  const kittenTheme = isDark ? eva.dark : eva.light;
  const navTheme = isDark ? DarkTheme : DefaultTheme;

  const [appReady, setAppReady] = useState(false);

  // ✅ bloquea auto-hide SOLO una vez
  useEffect(() => {
    SplashScreen.preventAutoHideAsync().catch(() => {});
  }, []);

  // ✅ cuando Settings esté listo, marcamos appReady
  useEffect(() => {
    if (ready) setAppReady(true);
  }, [ready]);

  // ✅ se esconde cuando ya está lista y la vista se layout-eó
  const onLayoutRootView = useCallback(async () => {
    if (appReady) {
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady]);

  if (!appReady) return null;

  return (
    <View style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <StatusBar style={isDark ? "light" : "dark"} backgroundColor={isDark ? "#0B1220" : "#F5F6FA"} />
      <IconRegistry icons={EvaIconsPack} />

      <ApplicationProvider {...eva} theme={kittenTheme}>
        <NavigationContainer theme={navTheme}>
          <Tab.Navigator
            screenOptions={({ route }) => ({
              headerShown: false,
              tabBarActiveTintColor: isDark ? "#E5E7EB" : "#3366FF",
              tabBarInactiveTintColor: isDark ? "#9CA3AF" : "#8F9BB3",
              tabBarStyle: {
                backgroundColor: isDark ? "#111827" : "#FFFFFF",
                borderTopColor: isDark ? "#1F2937" : "#E5E7EB",
              },
              tabBarIcon: ({ color, size }) => {
                let iconName: any;
                if (route.name === "Calculadora") iconName = "calculator-variant-outline";
                else if (route.name === "Más opciones") iconName = "apps";
                else iconName = "cog-outline";
                return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
              },
            })}
          >
            <Tab.Screen name="Calculadora" component={CalculatorScreen} />
            <Tab.Screen name="Más opciones" component={MoreStack} />
            <Tab.Screen name="Configuración" component={SettingsScreen} />
          </Tab.Navigator>
        </NavigationContainer>
      </ApplicationProvider>
    </View>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <AppInner />
    </SettingsProvider>
  );
}
