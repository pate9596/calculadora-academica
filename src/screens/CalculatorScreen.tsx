// src/screens/CalculatorScreen.tsx
import React, { useMemo, useState, useCallback } from "react";
import { Modal, Pressable, StyleSheet, View, FlatList } from "react-native";
import { Layout, Text, Button, Card, useTheme } from "@ui-kitten/components";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAppSettings } from "../settings/SettingsContext";
import type { RoundingMode } from "../settings/settings";

type HistoryItem = {
  id: string;
  expressionPretty: string;
  resultPretty: string;
  timestamp: number;
};

const MAX_HISTORY = 30;
const OPS = ["+", "-", "×", "÷"] as const;
type Op = (typeof OPS)[number];
const isOperator = (v: string): v is Op => OPS.includes(v as Op);

function opToEval(op: Op) {
  if (op === "×") return "*";
  if (op === "÷") return "/";
  return op;
}

/**
 * Convierte número interno (con '.' decimal, sin miles) -> visual CL (miles '.', decimal ',')
 * Ej: "1234567.8" -> "1.234.567,8"
 */
function formatCLFromInternal(raw: string): string {
  if (!raw) return "0";

  // conserva signo
  let sign = "";
  let s = raw;
  if (s.startsWith("-")) {
    sign = "-";
    s = s.slice(1);
  }

  // separa decimal interno
  const [intPartRaw, decRaw = ""] = s.split(".");
  const intPart = (intPartRaw || "0").replace(/^0+(?=\d)/, "") || "0";

  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  // si está escribiendo decimal, mostrar coma aunque dec sea vacío (ej: "12." -> "12,")
  if (raw.includes(".")) return `${sign}${withThousands},${decRaw}`;
  return `${sign}${withThousands}`;
}

/**
 * Convierte visual CL parcial a interno, pero aquí NO lo necesitamos porque guardamos interno.
 * (lo dejo solo por si lo ocupas después)
 */
function internalFromCLPretty(pretty: string): string {
  // "1.234,56" -> "1234.56"
  return pretty.replaceAll(".", "").replaceAll(",", ".");
}

/**
 * Limpia y valida número interno parcial (solo dígitos y un '.')
 */
function sanitizeInternalNumber(next: string): string {
  let s = next;

  // permite solo un '-' al inicio
  s = s.replace(/[^\d\.\-]/g, "");
  s = s.replace(/(?!^)-/g, ""); // borra '-' si no está al inicio

  // solo 1 punto decimal
  const parts = s.split(".");
  if (parts.length > 2) {
    s = parts[0] + "." + parts.slice(1).join("");
  }

  // si empieza con '.', conviértelo en '0.'
  if (s.startsWith(".")) s = "0" + s;
  if (s === "-.") s = "-0.";

  // evita vacío
  if (s === "" || s === "-") return "0";

  return s;
}

function applyRounding(n: number, decimals: number, mode: RoundingMode): number {
  const factor = Math.pow(10, decimals);
  const x = n * factor;

  if (mode === "up") return Math.ceil(x) / factor;
  if (mode === "down") return Math.floor(x) / factor;

  // normal
  return Math.round(x) / factor;
}

function safeEval(expr: string): number | null {
  const cleaned = expr.replace(/\s+/g, "");
  if (!cleaned) return 0;

  if (!/^[0-9+\-*/.]+$/.test(cleaned)) return null;
  if (/[+\-*/.]$/.test(cleaned)) return null;

  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${cleaned});`)();
    if (typeof result !== "number" || !isFinite(result)) return null;

    // reduce basura float
    return Number(result.toFixed(12));
  } catch {
    return null;
  }
}

export default function CalculatorScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();

  const fontScale =
    settings.textSize === "xlarge" ? 1.25 :
    settings.textSize === "large" ? 1.12 : 1;

  const borderStrong = settings.highContrast ? 2 : 1;
  const sepOpacity = settings.highContrast ? 0.85 : 0.35;

  const maybeHaptic = useCallback(async () => {
    if (!settings.haptics) return;
    try { await Haptics.selectionAsync(); } catch {}
  }, [settings.haptics]);

  // 🎨 colores desde UI Kitten
  const C = useMemo(() => {
    const bg = theme["background-basic-color-1"];
    const card = theme["background-basic-color-2"];
    const text = theme["text-basic-color"];
    const hint = theme["text-hint-color"];
    const border = theme["border-basic-color-3"];

    return {
      bg,
      displayBg: card,
      text,
      hint,
      border,
      num: theme["color-primary-500"],
      op: theme["color-warning-700"],
      danger: theme["color-danger-500"],
      equals: theme["color-success-600"],
      chip: theme["background-basic-color-3"],
      overlay: "rgba(0,0,0,0.45)",
    };
  }, [theme]);

  // expressionTokens guarda números internos (ej "1234.56") + operadores ("+", "×")
  const [tokens, setTokens] = useState<string[]>([]);

  // displayInternal = último número interno visible (o "0")
  const displayInternal = useMemo(() => {
    if (tokens.length === 0) return "0";
    const last = tokens[tokens.length - 1];
    if (isOperator(last)) return "0";
    return last;
  }, [tokens]);

  // displayPretty = lo que se ve grande
  const displayPretty = useMemo(() => {
    return formatCLFromInternal(displayInternal);
  }, [displayInternal]);

  // previewPretty = expresión arriba
  const previewPretty = useMemo(() => {
    if (tokens.length === 0) return "";
    return tokens
      .map((t) => (isOperator(t) ? t : formatCLFromInternal(t)))
      .join(" ");
  }, [tokens]);

  const [justEvaluated, setJustEvaluated] = useState(false);

  // historial
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyVisible, setHistoryVisible] = useState(false);

  const pushHistory = useCallback((expressionPretty: string, resultPretty: string) => {
    const item: HistoryItem = {
      id: Date.now().toString(),
      expressionPretty,
      resultPretty,
      timestamp: Date.now(),
    };
    setHistory((prev) => [item, ...prev].slice(0, MAX_HISTORY));
  }, []);

  const clearAll = useCallback(async () => {
    await maybeHaptic();
    setTokens([]);
    setJustEvaluated(false);
  }, [maybeHaptic]);

  const backspace = useCallback(async () => {
    await maybeHaptic();

    setTokens((prev) => {
      if (prev.length === 0) return prev;

      const next = [...prev];
      const last = next[next.length - 1];

      if (isOperator(last)) {
        next.pop();
        return next;
      }

      // last es número interno
      const cut = last.slice(0, -1);
      if (cut === "" || cut === "-") {
        // borra token completo
        next.pop();
        // si queda operador al final, lo dejamos (ok)
        return next;
      }

      next[next.length - 1] = sanitizeInternalNumber(cut);
      return next;
    });

    setJustEvaluated(false);
  }, [maybeHaptic]);

  const ensureStartNumber = useCallback((n: string) => {
    setTokens((prev) => {
      if (prev.length === 0) return [n];
      return prev;
    });
  }, []);

  const appendDigit = useCallback(async (d: string) => {
    await maybeHaptic();

    setTokens((prev) => {
      // si recién evaluó, empezar de cero con el dígito
      if (justEvaluated) return [d];

      if (prev.length === 0) return [d];

      const next = [...prev];
      const last = next[next.length - 1];

      if (isOperator(last)) {
        next.push(d);
        return next;
      }

      // concat al número interno
      const merged = (last === "0" ? d : `${last}${d}`);
      next[next.length - 1] = sanitizeInternalNumber(merged);
      return next;
    });

    setJustEvaluated(false);
  }, [maybeHaptic, justEvaluated]);

  const appendCommaDecimal = useCallback(async () => {
    await maybeHaptic();

    setTokens((prev) => {
      if (justEvaluated) return ["0."];

      if (prev.length === 0) return ["0."];

      const next = [...prev];
      const last = next[next.length - 1];

      if (isOperator(last)) {
        next.push("0.");
        return next;
      }

      // ya tiene decimal interno
      if (last.includes(".")) return next;

      next[next.length - 1] = `${last}.`;
      return next;
    });

    setJustEvaluated(false);
  }, [maybeHaptic, justEvaluated]);

  const appendOperator = useCallback(async (op: Op) => {
    await maybeHaptic();

    setTokens((prev) => {
      if (prev.length === 0) return prev;

      const next = [...prev];
      const last = next[next.length - 1];

      // si último es operador, reemplaza
      if (isOperator(last)) {
        next[next.length - 1] = op;
        return next;
      }

      // si último termina en '.', quítalo (ej: "12." -> "12")
      if (typeof last === "string" && last.endsWith(".")) {
        next[next.length - 1] = last.slice(0, -1) || "0";
      }

      next.push(op);
      return next;
    });

    setJustEvaluated(false);
  }, [maybeHaptic]);

  const evaluate = useCallback(async () => {
    await maybeHaptic();

    if (tokens.length === 0) return;

    const last = tokens[tokens.length - 1];
    if (isOperator(last)) {
      // no evalúa si termina en operador
      return;
    }

    // construir expr eval
    const evalParts: string[] = [];
    for (const t of tokens) {
      if (isOperator(t)) evalParts.push(opToEval(t));
      else {
        const clean = t.endsWith(".") ? t.slice(0, -1) : t;
        evalParts.push(clean || "0");
      }
    }

    const evalExpr = evalParts.join(" ");
    const resultNum0 = safeEval(evalExpr);

    if (resultNum0 === null) {
      setTokens(["0"]);
      setJustEvaluated(true);
      return;
    }

    // aplica redondeo SOLO al resultado
    const decimals = Math.max(0, Math.min(6, settings.decimals));
    const rounded = applyRounding(resultNum0, decimals, settings.rounding);

    // display/result PRETTY
    const resultInternal = String(rounded);
    const resultPretty = formatCLFromInternal(resultInternal);

    // expresión PRETTY para historial
    const expressionPretty = previewPretty || tokens.map((t) => (isOperator(t) ? t : formatCLFromInternal(t))).join(" ");

    pushHistory(expressionPretty, resultPretty);

    // deja tokens con el resultado interno para seguir calculando
    setTokens([resultInternal]);
    setJustEvaluated(true);
  }, [maybeHaptic, tokens, settings.decimals, settings.rounding, previewPretty, pushHistory]);

  const onPickHistory = useCallback(async (item: HistoryItem) => {
    await maybeHaptic();

    // tomamos resultPretty -> interno
    const internal = sanitizeInternalNumber(internalFromCLPretty(item.resultPretty));
    setTokens([internal]);
    setJustEvaluated(true);
    setHistoryVisible(false);
  }, [maybeHaptic]);

  return (
    <Layout style={[styles.root, { backgroundColor: C.bg }]}>
      {/* DISPLAY */}
      <View
        style={[
          styles.displayWrap,
          {
            backgroundColor: C.displayBg,
            borderWidth: borderStrong,
            borderColor: C.border,
          },
        ]}
      >
        <Pressable
          onPress={async () => {
            await maybeHaptic();
            setHistoryVisible(true);
          }}
          style={[styles.historyBtn, { backgroundColor: C.chip }]}
        >
          <MaterialCommunityIcons name="history" size={20} color={C.text} />
        </Pressable>

        <Text style={[styles.preview, { color: C.hint, fontSize: 14 * fontScale }]} numberOfLines={1}>
          {previewPretty}
        </Text>

        <Text
          style={[styles.display, { color: C.text, fontSize: 56 * fontScale }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {displayPretty}
        </Text>
      </View>

      {/* KEYPAD */}
      <View style={styles.keypad}>
        <View style={styles.row}>
          <Button style={[styles.btn, { backgroundColor: C.danger }]} onPress={clearAll}>
            C
          </Button>

          <Button
            style={[styles.btn, { backgroundColor: C.op }]}
            onPress={backspace}
            accessoryLeft={() => (
              <MaterialCommunityIcons name="backspace-outline" size={18} color="#111827" />
            )}
          />

          <Button style={[styles.btn, { backgroundColor: C.op }]} onPress={() => appendOperator("÷")}>
            ÷
          </Button>

          <Button style={[styles.btn, { backgroundColor: C.op }]} onPress={() => appendOperator("×")}>
            ×
          </Button>
        </View>

        <View style={styles.row}>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("7")}>7</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("8")}>8</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("9")}>9</Button>
          <Button style={[styles.btn, { backgroundColor: C.op }]} onPress={() => appendOperator("-")}>-</Button>
        </View>

        <View style={styles.row}>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("4")}>4</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("5")}>5</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("6")}>6</Button>
          <Button style={[styles.btn, { backgroundColor: C.op }]} onPress={() => appendOperator("+")}>+</Button>
        </View>

        <View style={styles.row}>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("1")}>1</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("2")}>2</Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={() => appendDigit("3")}>3</Button>
          <Button style={[styles.btn, { backgroundColor: C.equals }]} onPress={evaluate}>=</Button>
        </View>

        <View style={styles.row}>
          <Button style={[styles.btnNum, styles.btnZero, { backgroundColor: C.num }]} onPress={() => appendDigit("0")}>
            0
          </Button>
          <Button style={[styles.btnNum, { backgroundColor: C.num }]} onPress={appendCommaDecimal}>
            ,
          </Button>
        </View>
      </View>

      {/* HISTORIAL */}
      <Modal
        visible={historyVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setHistoryVisible(false)}
      >
        <Pressable
          style={[styles.modalOverlay, { backgroundColor: C.overlay }]}
          onPress={() => setHistoryVisible(false)}
        />

        <View style={styles.sheet}>
          <Card
            style={[
              styles.sheetCard,
              { backgroundColor: C.displayBg, borderColor: C.border, borderWidth: borderStrong },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text category="h6" style={{ color: C.text }}>
                Historial
              </Text>

              <Pressable
                onPress={async () => {
                  await maybeHaptic();
                  setHistory([]);
                }}
                style={[styles.clearBtn, { backgroundColor: C.chip }]}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={18} color={C.text} />
                <Text style={{ color: C.text, marginLeft: 6 }}>Limpiar</Text>
              </Pressable>
            </View>

            {history.length === 0 ? (
              <Text appearance="hint" style={{ marginTop: 12 }}>
                Aún no hay cálculos guardados.
              </Text>
            ) : (
              <FlatList
                data={history}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: 10, paddingBottom: 12 }}
                renderItem={({ item }) => (
                  <Pressable onPress={() => onPickHistory(item)} style={styles.historyItem}>
                    <Text appearance="hint" style={[styles.historyExpr, { color: C.hint }]} numberOfLines={1}>
                      {item.expressionPretty}
                    </Text>
                    <Text style={[styles.historyRes, { color: C.text }]} numberOfLines={1}>
                      {item.resultPretty}
                    </Text>
                  </Pressable>
                )}
                ItemSeparatorComponent={() => (
                  <View style={[styles.sep, { backgroundColor: C.border, opacity: sepOpacity }]} />
                )}
              />
            )}

            <Button style={styles.closeBtn} appearance="outline" onPress={() => setHistoryVisible(false)}>
              Cerrar
            </Button>
          </Card>
        </View>
      </Modal>
    </Layout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  // si quieres “más iPhone”, baja este marginTop a 48/40
  displayWrap: {
    flex: 0.34,
    marginHorizontal: 16,
    marginTop: 52,
    borderRadius: 18,
    padding: 14,
    justifyContent: "flex-end",
    position: "relative",
  },

  historyBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    padding: 8,
    borderRadius: 14,
  },

  preview: {
    textAlign: "right",
    marginBottom: 4,
  },

  display: {
    fontWeight: "900",
    textAlign: "right",
  },

  keypad: {
    flex: 0.66,
    marginHorizontal: 16,
    marginTop: 12,
    justifyContent: "center",
    gap: 12,
  },

  row: { flexDirection: "row", gap: 12 },

  btn: {
    flex: 1,
    borderRadius: 28,
    height: 70,
    justifyContent: "center",
    borderColor: "transparent",
  },

  btnNum: {
    flex: 1,
    borderRadius: 28,
    height: 70,
    justifyContent: "center",
    borderColor: "transparent",
  },

  btnZero: { flex: 0.4 },

  modalOverlay: { flex: 1 },

  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 12,
  },

  sheetCard: {
    borderRadius: 18,
    borderWidth: 1,
  },

  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
  },

  historyItem: {
    paddingVertical: 10,
    paddingHorizontal: 6,
  },

  historyExpr: {
    fontSize: 13,
    marginBottom: 2,
  },

  historyRes: {
    fontSize: 18,
    fontWeight: "900",
    textAlign: "right",
  },

  sep: { height: 1 },

  closeBtn: {
    marginTop: 8,
    borderRadius: 14,
  },
});
