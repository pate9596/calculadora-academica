// src/screens/SettingsScreen.tsx
import React from "react";
import {
  Alert,
  StyleSheet,
  View,
  ScrollView,
  Modal,
  Pressable,
  Platform,
} from "react-native";
import {
  Card,
  Divider,
  Layout,
  Text,
  Toggle,
  Button,
  useTheme,
} from "@ui-kitten/components";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useAppSettings } from "../settings/SettingsContext";
import type { RoundingMode, TextSize } from "../settings/settings";

type Option<T> = { label: string; value: T; icon?: keyof typeof MaterialCommunityIcons.glyphMap };

type SheetConfig<T> = {
  title: string;
  options: Option<T>[];
  selected?: T;
  onPick: (v: T) => void;
};

function Row({
  icon,
  title,
  subtitle,
  right,
  onPress,
  disabled,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const text = theme["text-basic-color"];
  const hint = theme["text-hint-color"];
  const border = theme["border-basic-color-3"];
  const bg3 = theme["background-basic-color-3"];

  const clickable = !!onPress && !disabled;

  return (
    <Pressable
      disabled={!clickable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          opacity: disabled ? 0.55 : pressed ? 0.92 : 1,
          backgroundColor: pressed ? bg3 : "transparent",
          borderBottomColor: border,
        },
      ]}
    >
      <View style={styles.rowLeft}>
        <View style={[styles.iconBadge, { backgroundColor: bg3 }]}>
          <MaterialCommunityIcons name={icon} size={18} color={text} />
        </View>

        <View style={{ flex: 1 }}>
          <Text category="s1">{title}</Text>
          {!!subtitle && (
            <Text appearance="hint" style={{ marginTop: 2 }}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.rowRight}>
        {right}
        {clickable && (
          <MaterialCommunityIcons name="chevron-right" size={22} color={hint} />
        )}
      </View>
    </Pressable>
  );
}

function BottomSheet<T>({
  visible,
  onClose,
  config,
}: {
  visible: boolean;
  onClose: () => void;
  config: SheetConfig<T> | null;
}) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const bg = theme["background-basic-color-1"];
  const card = theme["background-basic-color-2"];
  const text = theme["text-basic-color"];
  const hint = theme["text-hint-color"];
  const border = theme["border-basic-color-3"];
  const primary = theme["color-primary-500"];

  if (!config) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* overlay */}
      <Pressable style={styles.overlay} onPress={onClose} />

      {/* sheet */}
      <View style={[styles.sheetWrap, { paddingBottom: insets.bottom + 10 }]}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: card,
              borderColor: border,
              shadowColor: "#000",
            },
          ]}
        >
          <View style={styles.sheetHandleWrap}>
            <View style={[styles.sheetHandle, { backgroundColor: border }]} />
          </View>

          <Text category="h6" style={{ color: text, textAlign: "center", marginBottom: 10 }}>
            {config.title}
          </Text>

          <View style={{ gap: 8 }}>
            {config.options.map((op) => {
              const selected = config.selected === op.value;

              return (
                <Pressable
                  key={String(op.label)}
                  onPress={() => {
                    config.onPick(op.value);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      borderColor: border,
                      backgroundColor: pressed ? theme["background-basic-color-3"] : bg,
                    },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                    {op.icon ? (
                      <MaterialCommunityIcons name={op.icon} size={20} color={text} />
                    ) : null}
                    <Text style={{ color: text, flex: 1 }}>{op.label}</Text>
                  </View>

                  {selected ? (
                    <MaterialCommunityIcons name="check" size={20} color={primary} />
                  ) : (
                    <Text style={{ color: hint }} />
                  )}
                </Pressable>
              );
            })}
          </View>

          <Button
            appearance="outline"
            style={{ marginTop: 12, borderRadius: 14 }}
            onPress={onClose}
          >
            Cerrar
          </Button>
        </View>
      </View>
    </Modal>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const { settings, patchSettings, reset } = useAppSettings();

  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [sheetConfig, setSheetConfig] = React.useState<SheetConfig<any> | null>(null);

  const bg = theme["background-basic-color-1"];
  const text = theme["text-basic-color"];
  const hint = theme["text-hint-color"];

  const maybeHaptic = () => {
    if (!settings.haptics) return;
    Haptics.selectionAsync().catch(() => {});
  };

  const openSheet = <T,>(cfg: SheetConfig<T>) => {
    setSheetConfig(cfg as any);
    setSheetOpen(true);
  };

  const textSizeLabel =
    settings.textSize === "normal" ? "Normal" :
    settings.textSize === "large" ? "Grande" : "Extra grande";

  const roundingLabel =
    settings.rounding === "normal" ? "Normal" :
    settings.rounding === "up" ? "Hacia arriba" : "Hacia abajo";

  const textSizeOptions: Option<TextSize>[] = [
    { label: "Normal", value: "normal", icon: "format-size" },
    { label: "Grande", value: "large", icon: "format-size" },
    { label: "Extra grande", value: "xlarge", icon: "format-size" },
  ];

  const decimalsOptions: Option<number>[] = Array.from({ length: 7 }).map((_, i) => ({
    label: `${i} decimales`,
    value: i,
    icon: "numeric",
  }));

  const roundingOptions: Option<RoundingMode>[] = [
    { label: "Normal", value: "normal", icon: "equal" },
    { label: "Hacia arriba", value: "up", icon: "arrow-up" },
    { label: "Hacia abajo", value: "down", icon: "arrow-down" },
  ];

  return (
    <Layout style={[styles.root, { paddingTop: insets.top + 10, backgroundColor: bg }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Text category="h4" style={styles.title}>Configuración</Text>
        <Text appearance="hint" style={styles.subtitle}>
          Personaliza la app a tu gusto
        </Text>

        {/* Apariencia */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.sectionTitle}>Apariencia</Text>

          <Row
            icon="theme-light-dark"
            title="Modo oscuro"
            subtitle="Cambia el tema de la app"
            right={
              <Toggle
                checked={settings.darkMode}
                onChange={(checked) => {
                  maybeHaptic();
                  patchSettings({ darkMode: checked });
                }}
              />
            }
          />

          <Row
            icon="format-size"
            title="Tamaño de texto"
            subtitle="Mejora la lectura"
            right={<Text style={{ color: hint }}>{textSizeLabel}</Text>}
            onPress={() => {
              maybeHaptic();
              openSheet<TextSize>({
                title: "Tamaño de texto",
                options: textSizeOptions,
                selected: settings.textSize,
                onPick: (v) => {
                  maybeHaptic();
                  patchSettings({ textSize: v });
                },
              });
            }}
          />
        </Card>

        {/* Accesibilidad */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.sectionTitle}>Accesibilidad</Text>

          <Row
            icon="vibrate"
            title="Vibración al tocar"
            subtitle="Feedback al presionar"
            right={
              <Toggle
                checked={settings.haptics}
                onChange={(checked) => {
                  patchSettings({ haptics: checked });
                  if (checked) Haptics.selectionAsync().catch(() => {});
                }}
              />
            }
          />

          <Row
            icon="animation-outline"
            title="Reducir animaciones"
            subtitle="Transiciones más simples"
            right={
              <Toggle
                checked={settings.reduceMotion}
                onChange={(checked) => {
                  maybeHaptic();
                  patchSettings({ reduceMotion: checked });
                }}
              />
            }
          />

          <Row
            icon="contrast"
            title="Alto contraste"
            subtitle="Textos y bordes más marcados"
            right={
              <Toggle
                checked={settings.highContrast}
                onChange={(checked) => {
                  maybeHaptic();
                  patchSettings({ highContrast: checked });
                }}
              />
            }
          />
        </Card>

        {/* Cálculo */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.sectionTitle}>Cálculo</Text>

          <Row
            icon="decimal"
            title="Decimales"
            subtitle="0 a 6 decimales"
            right={<Text style={{ color: hint }}>{settings.decimals}</Text>}
            onPress={() => {
              maybeHaptic();
              openSheet<number>({
                title: "Decimales",
                options: decimalsOptions,
                selected: settings.decimals,
                onPick: (v) => {
                  maybeHaptic();
                  patchSettings({ decimals: v });
                },
              });
            }}
          />

          <Row
            icon="rounded-corner"
            title="Redondeo"
            subtitle="Solo afecta el resultado"
            right={<Text style={{ color: hint }}>{roundingLabel}</Text>}
            onPress={() => {
              maybeHaptic();
              openSheet<RoundingMode>({
                title: "Redondeo",
                options: roundingOptions,
                selected: settings.rounding,
                onPick: (v) => {
                  maybeHaptic();
                  patchSettings({ rounding: v });
                },
              });
            }}
          />
        </Card>

        {/* App */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.sectionTitle}>Aplicación</Text>

          <Row
            icon="information-outline"
            title="Acerca de"
            subtitle="Versión y detalles"
            right={<Text style={{ color: hint }}>1.0.0</Text>}
            onPress={() => {
              maybeHaptic();
              Alert.alert("Acerca de", "Calculadora & Herramientas de estudio.\nVersión: 1.0.0");
            }}
          />

          <Row
            icon="shield-lock-outline"
            title="Privacidad"
            subtitle="Datos y almacenamiento"
            onPress={() => {
              maybeHaptic();
              Alert.alert("Privacidad", "No requiere cuenta.\nLos ajustes se guardan localmente.");
            }}
          />

          <Divider style={{ marginVertical: 8 }} />

          <Button
            status="danger"
            appearance="outline"
            style={{ borderRadius: 14 }}
            onPress={() => {
              maybeHaptic();
              Alert.alert("Resetear", "¿Volver a valores por defecto?", [
                { text: "Cancelar", style: "cancel" },
                {
                  text: "Resetear",
                  style: "destructive",
                  onPress: () => reset(),
                },
              ]);
            }}
          >
            Resetear ajustes
          </Button>
        </Card>

        <View style={{ height: 8 }} />
      </ScrollView>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        config={sheetConfig}
      />
    </Layout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16 },

  title: { marginTop: 4, textAlign: "center" },
  subtitle: { textAlign: "center", marginTop: 6, marginBottom: 14 },

  card: { borderRadius: 18, marginBottom: 12, padding: 8 },
  sectionTitle: { marginBottom: 8, marginLeft: 6 },

  row: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },

  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },

  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
  },

  sheetWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },

  sheet: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    ...Platform.select({
      ios: {
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -6 },
      },
      android: {
        elevation: 18,
      },
    }),
  },

  sheetHandleWrap: {
    alignItems: "center",
    marginBottom: 10,
  },
  sheetHandle: {
    width: 48,
    height: 5,
    borderRadius: 999,
    opacity: 0.6,
  },

  option: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
