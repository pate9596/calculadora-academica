import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Card, Input, Layout, Text } from "@ui-kitten/components";

type Operation = "+" | "-" | "×" | "÷";

const toNum = (s: string) => {
  const n = Number(String(s).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
};

const simplify = (num: number, den: number) => {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const d = gcd(num, den);
  return { num: num / d, den: den / d };
};

export default function FractionsScreen() {
  const [aNum, setANum] = useState("");
  const [aDen, setADen] = useState("");
  const [bNum, setBNum] = useState("");
  const [bDen, setBDen] = useState("");

  const operations: Operation[] = ["+", "-", "×", "÷"];
  const [op, setOp] = useState<Operation>("+");

  const result = useMemo(() => {
    const n1 = toNum(aNum);
    const d1 = toNum(aDen);
    const n2 = toNum(bNum);
    const d2 = toNum(bDen);

    if ([n1, d1, n2, d2].some((x) => Number.isNaN(x))) return null;
    if (d1 === 0 || d2 === 0) return null;

    let num = 0;
    let den = 1;

    switch (op) {
      case "+":
        num = n1 * d2 + n2 * d1;
        den = d1 * d2;
        break;
      case "-":
        num = n1 * d2 - n2 * d1;
        den = d1 * d2;
        break;
      case "×":
        num = n1 * n2;
        den = d1 * d2;
        break;
      case "÷":
        if (n2 === 0) return null;
        num = n1 * d2;
        den = d1 * n2;
        break;
    }

    if (den === 0) return null;
    return simplify(num, den);
  }, [aNum, aDen, bNum, bDen, op]);

  const clear = () => {
    setANum("");
    setADen("");
    setBNum("");
    setBDen("");
    setOp("+");
  };

  const OpBtn = ({ value }: { value: Operation }) => (
    <Button
      size="small"
      style={styles.opBtn}
      status={op === value ? "primary" : "basic"}
      appearance={op === value ? "filled" : "outline"}
      onPress={() => setOp(value)}
    >
      {value}
    </Button>
  );

  return (
    <Layout style={styles.root}>
      <Text category="h5" style={styles.title}>
        Fracciones
      </Text>

      <Card style={styles.card}>
        <View style={styles.row}>
          {/* Fracción A */}
          <View style={styles.frac}>
            <Input
              value={aNum}
              onChangeText={setANum}
              keyboardType="numeric"
              placeholder="1"
              style={styles.input}
              textStyle={styles.inputText}
            />
            <View style={styles.line} />
            <Input
              value={aDen}
              onChangeText={setADen}
              keyboardType="numeric"
              placeholder="2"
              style={styles.input}
              textStyle={styles.inputText}
            />
          </View>

          {/* Operadores */}
          <View style={styles.ops}>
            <OpBtn value="+" />
            <OpBtn value="-" />
            <OpBtn value="×" />
            <OpBtn value="÷" />
          </View>

          {/* Fracción B */}
          <View style={styles.frac}>
            <Input
              value={bNum}
              onChangeText={setBNum}
              keyboardType="numeric"
              placeholder="3"
              style={styles.input}
              textStyle={styles.inputText}
            />
            <View style={styles.line} />
            <Input
              value={bDen}
              onChangeText={setBDen}
              keyboardType="numeric"
              placeholder="4"
              style={styles.input}
              textStyle={styles.inputText}
            />
          </View>
        </View>

        <View style={styles.actions}>
          <Button appearance="outline" status="basic" onPress={clear}>
            Limpiar
          </Button>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text appearance="hint">Resultado (simplificado)</Text>

        {result ? (
          <View style={styles.result}>
            <Text category="h4">{result.num}</Text>
            <View style={styles.resultLine} />
            <Text category="h4">{result.den}</Text>
          </View>
        ) : (
          <Text appearance="hint" style={{ marginTop: 8 }}>
            Ingresa fracciones válidas (denominador ≠ 0).
          </Text>
        )}
      </Card>
    </Layout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16 },
  title: { marginBottom: 12, marginTop: 45, textAlign: "center" },
  card: { borderRadius: 16, marginBottom: 12, padding: 10, marginTop: 20 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  frac: { alignItems: "center" },

  input: { width: 64 },
  inputText: { textAlign: "center" },

  line: {
    height: 1,
    width: 64,
    backgroundColor: "#C5CEE0",
    marginVertical: 6,
  },

  ops: {
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  opBtn: {
    width: 56,
  },

  actions: { marginTop: 12, alignItems: "flex-end" },

  result: { alignItems: "center", marginTop: 10 },
  resultLine: {
    height: 2,
    width: 90,
    backgroundColor: "#3366FF",
    marginVertical: 6,
    borderRadius: 2,
  },
});
