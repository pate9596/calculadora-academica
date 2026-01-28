// src/screens/PercentagesScreen.tsx
import React, { useState, useCallback, useEffect } from "react";
import { StyleSheet, View, ScrollView } from "react-native";
import { Layout, Text, Card, Input, Button } from "@ui-kitten/components";
import * as Haptics from "expo-haptics";
import { useAppSettings } from "../settings/SettingsContext";
import { parseCLNumber, formatCLNumber } from "../utils/numberChile";
import { roundWithMode } from "../utils/numberFormat";

export default function PercentagesScreen() {
  const { settings } = useAppSettings();

  const maybeHaptic = useCallback(async () => {
    if (!settings.haptics) return;
    try {
      await Haptics.selectionAsync();
    } catch {}
  }, [settings.haptics]);

  // 1) Calcular el X% de un número
  const [percent1, setPercent1] = useState("");
  const [value1, setValue1] = useState("");
  const [result1, setResult1] = useState<string | null>(null);

  useEffect(() => {
    const p = parseCLNumber(percent1);
    const v = parseCLNumber(value1);
    if (p === null || v === null) {
      setResult1(null);
      return;
    }

    const raw = (v * p) / 100;
    const rounded = roundWithMode(raw, settings.decimals, settings.rounding);
    setResult1(formatCLNumber(rounded, settings.decimals));
  }, [percent1, value1, settings.decimals, settings.rounding]);

  // 2) ¿Qué % representa X de Y?
  const [part, setPart] = useState("");
  const [total, setTotal] = useState("");
  const [result2, setResult2] = useState<string | null>(null);

  useEffect(() => {
    const x = parseCLNumber(part);
    const y = parseCLNumber(total);
    if (x === null || y === null || y === 0) {
      setResult2(null);
      return;
    }

    const raw = (x / y) * 100;
    const rounded = roundWithMode(raw, settings.decimals, settings.rounding);
    setResult2(formatCLNumber(rounded, settings.decimals));
  }, [part, total, settings.decimals, settings.rounding]);

  // ✅ 3) Calcular el total (100%) sabiendo una parte y su %
  const [knownPart, setKnownPart] = useState(""); // ej: 30
  const [knownPercent, setKnownPercent] = useState(""); // ej: 15
  const [resultTotal, setResultTotal] = useState<string | null>(null);

  useEffect(() => {
    const P = parseCLNumber(knownPart);
    const p = parseCLNumber(knownPercent);

    if (P === null || p === null || p === 0) {
      setResultTotal(null);
      return;
    }

    const raw = (P * 100) / p; // total
    const rounded = roundWithMode(raw, settings.decimals, settings.rounding);
    setResultTotal(formatCLNumber(rounded, settings.decimals));
  }, [knownPart, knownPercent, settings.decimals, settings.rounding]);

  // 4) Aumentos / Descuentos
  const [baseValue, setBaseValue] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [isIncrease, setIsIncrease] = useState(false);
  const [result4, setResult4] = useState<{ final: string; change: string } | null>(null);

  useEffect(() => {
    const base = parseCLNumber(baseValue);
    const disc = parseCLNumber(discountPercent);
    if (base === null || disc === null) {
      setResult4(null);
      return;
    }

    const change = (base * disc) / 100;
    const final = isIncrease ? base + change : base - change;

    const roundedFinal = roundWithMode(final, settings.decimals, settings.rounding);
    const roundedChange = roundWithMode(change, settings.decimals, settings.rounding);

    setResult4({
      final: formatCLNumber(roundedFinal, settings.decimals),
      change: formatCLNumber(roundedChange, settings.decimals),
    });
  }, [baseValue, discountPercent, isIncrease, settings.decimals, settings.rounding]);

  return (
    <Layout style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text category="h5" style={styles.title}>
          Porcentajes
        </Text>

        {/* 1) Calcular el X% de un número */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.cardTitle}>
            1) Calcular el X% de una cantidad
          </Text>
          <Text appearance="hint" style={styles.hint}>
            Ej: ¿Cuánto es el 15% de 200?
          </Text>

          <View style={styles.inputRow}>
            <Input
              value={percent1}
              onChangeText={setPercent1}
              placeholder="15"
              keyboardType="numeric"
              label="Porcentaje (%)"
              style={styles.input}
            />
            <Input
              value={value1}
              onChangeText={setValue1}
              placeholder="200"
              keyboardType="numeric"
              label="Total"
              style={styles.input}
            />
          </View>

          {result1 !== null && (
            <View style={styles.result}>
              <Text appearance="hint">Resultado:</Text>
              <Text category="h6">{result1}</Text>
            </View>
          )}

          <Button
            size="small"
            appearance="outline"
            onPress={async () => {
              await maybeHaptic();
              setPercent1("");
              setValue1("");
            }}
          >
            Limpiar
          </Button>
        </Card>

        {/* 2) ¿Qué % representa X de Y? */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.cardTitle}>
            2) Calcular qué porcentaje representa una cifra
          </Text>
          <Text appearance="hint" style={styles.hint}>
            Ej: ¿Qué % es 40 dentro de 200?
          </Text>

          <View style={styles.inputRow}>
            <Input
              value={part}
              onChangeText={setPart}
              placeholder="40"
              keyboardType="numeric"
              label="Parte"
              style={styles.input}
            />
            <Input
              value={total}
              onChangeText={setTotal}
              placeholder="200"
              keyboardType="numeric"
              label="Total"
              style={styles.input}
            />
          </View>

          {result2 !== null && (
            <View style={styles.result}>
              <Text appearance="hint">Resultado:</Text>
              <Text category="h6">{result2}%</Text>
            </View>
          )}

          <Button
            size="small"
            appearance="outline"
            onPress={async () => {
              await maybeHaptic();
              setPart("");
              setTotal("");
            }}
          >
            Limpiar
          </Button>
        </Card>

        {/* ✅ 3) Calcular el total (100%) sabiendo una parte */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.cardTitle}>
            3) Calcular el total (100%) con una parte y su %
          </Text>
          <Text appearance="hint" style={styles.hint}>
            Ej: 30 es el 15% ⇒ Total = 200
          </Text>

          <View style={styles.inputRow}>
            <Input
              value={knownPart}
              onChangeText={setKnownPart}
              placeholder="30"
              keyboardType="numeric"
              label="Parte"
              style={styles.input}
            />
            <Input
              value={knownPercent}
              onChangeText={setKnownPercent}
              placeholder="15"
              keyboardType="numeric"
              label="Porcentaje (%)"
              style={styles.input}
            />
          </View>

          {resultTotal !== null && (
            <View style={styles.result}>
              <Text appearance="hint">Total (100%):</Text>
              <Text category="h6">{resultTotal}</Text>
            </View>
          )}

          <Button
            size="small"
            appearance="outline"
            onPress={async () => {
              await maybeHaptic();
              setKnownPart("");
              setKnownPercent("");
            }}
          >
            Limpiar
          </Button>
        </Card>

        {/* 4) Aumentos / Descuentos */}
        <Card style={styles.card}>
          <Text category="s1" style={styles.cardTitle}>
            4) Aumentos y Descuentos
          </Text>
          <Text appearance="hint" style={styles.hint}>
            Ej: 200 con 10% de descuento = 180
          </Text>

          <View style={styles.toggleRow}>
            <Button
              size="small"
              appearance={isIncrease ? "outline" : "filled"}
              status={isIncrease ? "basic" : "danger"}
              onPress={async () => {
                await maybeHaptic();
                setIsIncrease(false);
              }}
              style={styles.toggleBtn}
            >
              Descuento
            </Button>
            <Button
              size="small"
              appearance={isIncrease ? "filled" : "outline"}
              status={isIncrease ? "success" : "basic"}
              onPress={async () => {
                await maybeHaptic();
                setIsIncrease(true);
              }}
              style={styles.toggleBtn}
            >
              Aumento
            </Button>
          </View>

          <View style={styles.inputRow}>
            <Input
              value={baseValue}
              onChangeText={setBaseValue}
              placeholder="200"
              keyboardType="numeric"
              label="Valor base"
              style={styles.input}
            />
            <Input
              value={discountPercent}
              onChangeText={setDiscountPercent}
              placeholder="10"
              keyboardType="numeric"
              label="Porcentaje (%)"
              style={styles.input}
            />
          </View>

          {result4 && (
            <View style={styles.result}>
              <Text appearance="hint">
                {isIncrease ? "Aumento" : "Descuento"}: {result4.change}
              </Text>
              <Text appearance="hint">Valor final:</Text>
              <Text category="h6">{result4.final}</Text>
            </View>
          )}

          <Button
            size="small"
            appearance="outline"
            onPress={async () => {
              await maybeHaptic();
              setBaseValue("");
              setDiscountPercent("");
            }}
          >
            Limpiar
          </Button>
        </Card>

        <View style={{ height: 20 }} />
      </ScrollView>
    </Layout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16 },
  title: { marginBottom: 12, marginTop: 45, textAlign: "center" },
  card: { borderRadius: 16, marginBottom: 12, padding: 10, marginTop: 20 },
  cardTitle: { marginBottom: 4 },
  hint: { fontSize: 12, marginBottom: 16 },

  inputRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  input: { flex: 1 },

  toggleRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  toggleBtn: { flex: 1 },

  result: {
    marginVertical: 13,
    padding: 13,
    backgroundColor: "rgba(51, 102, 255, 0.08)",
    borderRadius: 12,
    gap: 4,
    
  },
});
