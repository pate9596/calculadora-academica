import React, { useMemo } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { Layout, Text, useTheme } from "@ui-kitten/components";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppSettings } from "../settings/SettingsContext";
import { textScale } from "../settings/settings";

export type MoreStackParamList = {
  MoreMenu: undefined;
  Grades: undefined;
  Percentages: undefined;
  Fractions: undefined;
};

type Props = NativeStackScreenProps<MoreStackParamList, "MoreMenu">;

type Item = {
  title: string;
  desc: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  route: keyof MoreStackParamList;
};

export default function MoreMenuScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { settings } = useAppSettings();

  const S = useMemo(() => textScale(settings.textSize), [settings.textSize]);

  const colors = useMemo(() => {
    const bg = theme["background-basic-color-1"];
    const card = theme["background-basic-color-2"];
    const border = theme["border-basic-color-3"];
    const title = theme["text-basic-color"];
    const subtitle = theme["text-hint-color"];
    const iconBg = theme["background-basic-color-3"];
    return { bg, card, border, title, subtitle, iconBg };
  }, [theme]);

  const borderWidth = settings.highContrast ? 2 : 1;

  const items: Item[] = [
    { title: "Ponderaciones de notas", desc: "Promedio ponderado y nota necesaria en examen", icon: "notebook-edit-outline", route: "Grades" },
    { title: "Porcentajes", desc: "Regla de 3, descuentos y aumentos", icon: "percent-outline", route: "Percentages" },
    { title: "Fracciones", desc: "Sumar, restar, multiplicar y dividir", icon: "division", route: "Fractions" },
  ];

  return (
    <Layout style={[styles.root, { backgroundColor: colors.bg, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 10 }]}>
      <View style={styles.header}>
        <Text style={[styles.h1, { color: colors.title, fontSize: 26 * S , textAlign: "center" }]}>Más opciones</Text>
        <Text style={[styles.h2, { color: colors.subtitle, fontSize: 14 * S, textAlign: "center" }]}>Herramientas rápidas de estudio</Text>
      </View>

      <View style={styles.list}>
        {items.map((item) => (
          <Pressable
            key={item.route}
            onPress={() => navigation.navigate(item.route)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth,
                opacity: pressed ? 0.92 : 1,
                transform: [{ scale: pressed ? 0.99 : 1 }],
              },
            ]}
          >
            <View style={styles.row}>
              <View style={[styles.iconBadge, { backgroundColor: colors.iconBg }]}>
                <MaterialCommunityIcons name={item.icon} size={24} color={colors.title} />
              </View>

              <View style={styles.textWrap}>
                <Text style={{ color: colors.title, fontSize: 16 * S, fontWeight: "700" }}>{item.title}</Text>
                <Text style={{ color: colors.subtitle, fontSize: 12 * S, lineHeight: 16 * S }} numberOfLines={2}>
                  {item.desc}
                </Text>
              </View>

              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.subtitle} />
            </View>
          </Pressable>
        ))}
      </View>
    </Layout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },
  header: { marginBottom: 14, gap: 5, textAlign: "center", marginTop: 10 },
  h1: { fontWeight: "800" },
  h2: {},
  list: { gap: 12, marginTop: 20 },
  card: { borderRadius: 18, padding: 14},
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBadge: { width: 46, height: 46, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  textWrap: { flex: 1, gap: 3 },
});
