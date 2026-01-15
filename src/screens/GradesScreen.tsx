import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Divider, Input, Layout, Text } from "@ui-kitten/components";
import { SafeAreaView } from "react-native-safe-area-context";


type NoteRow = {
  id: string;
  grade: string; // ej "55" o "5.5"
  weight: string; // % dentro de NOTAS (debe sumar 100 entre todas)
};

const newRow = (): NoteRow => ({
  id: Math.random().toString(16).slice(2),
  grade: "",
  weight: "",
});

const toNum = (s: string) => {
  const n = Number(String(s).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export default function GradesScreen() {
  const [rows, setRows] = useState<NoteRow[]>([newRow(), newRow(), newRow()]);

  // Parámetros del curso
  const [passGrade, setPassGrade] = useState("40"); // mínimo para aprobar (ej 40 si es 0-100)
  const [examWeight, setExamWeight] = useState("40"); // % del examen en el ramo (ej 40)

  const calc = useMemo(() => {
    const items = rows
      .map((r) => {
        const g = toNum(r.grade);
        const w = toNum(r.weight);
        return { ...r, g, w };
      })
      .filter((x) => !Number.isNaN(x.g) && !Number.isNaN(x.w));

    // Promedio ponderado de NOTAS (los % aquí son internos y deben sumar 100)
    const sumW = items.reduce((acc, x) => acc + x.w, 0);
    const weightedSum = items.reduce((acc, x) => acc + x.g * x.w, 0);
    const avgNotes = sumW > 0 ? weightedSum / sumW : NaN;

    const P = toNum(passGrade);

    const Eraw = toNum(examWeight);
    const E = Number.isNaN(Eraw) ? NaN : clamp(Eraw, 0, 100); // examen% del ramo
    const notesCourseWeight = Number.isNaN(E) ? NaN : 100 - E; // notas% del ramo

    // Nota requerida en examen para aprobar:
    // Final = avgNotes*(notesCourseWeight/100) + exam*(E/100)
    // => exam = (P - avgNotes*(notesCourseWeight/100)) / (E/100)
    let requiredExam = NaN;
    if (!Number.isNaN(P) && !Number.isNaN(avgNotes) && !Number.isNaN(E) && E > 0) {
      requiredExam = (P - avgNotes * (notesCourseWeight / 100)) / (E / 100);
    }

    // Validaciones / avisos
    const warnings: string[] = [];
    if (items.length === 0) warnings.push("Ingresa al menos 1 nota con su %.");
    if (sumW > 100.01) warnings.push("Los % de las NOTAS superan 100% (deben sumar 100).");
    if (sumW < 99.99) warnings.push("A los % de las NOTAS les falta para llegar a 100%.");
    if (Number.isNaN(E)) warnings.push("Ingresa el % del examen.");
    if (!Number.isNaN(E) && E === 0) warnings.push("Si el examen vale 0%, no existe 'nota necesaria en examen'.");
    if (!Number.isNaN(E) && E > 100) warnings.push("El examen no puede valer más de 100%.");

    return { items, sumW, avgNotes, P, E, notesCourseWeight, requiredExam, warnings };
  }, [rows, passGrade, examWeight]);

  const addRow = () => setRows((p) => [...p, newRow()]);
  const removeRow = (id: string) => setRows((p) => p.filter((r) => r.id !== id));
  const updateRow = (id: string, patch: Partial<NoteRow>) =>
    setRows((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const reset = () => {
    setRows([newRow(), newRow(), newRow()]);
    setPassGrade("40");
    setExamWeight("40");
  };

  const sumWText = Number.isNaN(calc.sumW) ? "—" : calc.sumW.toFixed(0);
  const avgNotesText = Number.isNaN(calc.avgNotes) ? "—" : calc.avgNotes.toFixed(2);

  const reqExamText = (() => {
    if (Number.isNaN(calc.requiredExam)) return "—";
    if (calc.requiredExam <= 0) return "0.00 (ya apruebas con las notas)";
    return calc.requiredExam.toFixed(2);
  })();

  const notesCourseWeightText = Number.isNaN(calc.notesCourseWeight)
    ? "—"
    : calc.notesCourseWeight.toFixed(0);

  const examWeightText = Number.isNaN(calc.E) ? "—" : calc.E.toFixed(0);

  return (
    <SafeAreaView style={styles.safe}>
      <Layout style={styles.root}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <Text category="h5" style={styles.title}>
            Calificaciones
          </Text>

          {/* NOTAS */}
          <Card style={styles.card}>
            <Text category="s1" style={styles.cardTitle}>
              Notas (suman 100%)
            </Text>

            <Text appearance="hint" style={styles.hint}>
              Estos % son internos de tus notas (controles/tareas) y deben sumar 100.
            </Text>

            <Divider style={styles.divider} />

            {rows.map((r, idx) => (
              <View key={r.id} style={styles.noteItem}>
                <View style={styles.noteTop}>
                  <Text category="s2" style={styles.noteTitle}>
                    Nota {idx + 1}
                  </Text>

                  <Button
                    size="tiny"
                    appearance="outline"
                    status="basic"
                    style={styles.removeBtn}
                    onPress={() => removeRow(r.id)}
                    disabled={rows.length <= 1}
                  >
                    ✕
                  </Button>
                </View>

                <View style={styles.noteInputsRow}>
                  <Input
                    style={styles.inputGrade}
                    size="medium"
                    placeholder="Ej: 55"
                    keyboardType="decimal-pad"
                    value={r.grade}
                    onChangeText={(t) => updateRow(r.id, { grade: t })}
                  />

                  <Input
                    style={styles.inputWeight}
                    size="medium"
                    placeholder="Ej: 30"
                    keyboardType="decimal-pad"
                    value={r.weight}
                    onChangeText={(t) => updateRow(r.id, { weight: t })}
                    accessoryRight={() => <Text appearance="hint">%</Text>}
                  />
                </View>
              </View>
            ))}

            <View style={styles.actionsRow}>
              <Button size="small" onPress={addRow}>
                + Agregar nota
              </Button>
              <Button size="small" status="basic" appearance="outline" onPress={reset}>
                Resetear 
              </Button>
            </View>
          </Card>

          {/* EXAMEN + APROBACIÓN */}
          <Card style={styles.card}>
            <Text category="s1" style={styles.cardTitle}>
              Examen y aprobación
            </Text>

            <Text appearance="hint" style={styles.hint}>
              Aquí defines cuánto vale el examen en el ramo. Las notas valen el resto (100 - examen).
            </Text>

            <Divider style={styles.divider} />

            <View style={styles.grid2}>
              <View style={styles.field}>
                <Text appearance="hint" category="c1">
                  Nota mínima para aprobar
                </Text>
                <Input
                  value={passGrade}
                  onChangeText={setPassGrade}
                  keyboardType="decimal-pad"
                  placeholder="Ej: 40"
                  size="medium"
                />
              </View>

              <View style={styles.field}>
                <Text appearance="hint" category="c1">
                  % Examen (del ramo)
                </Text>
                <Input
                  value={examWeight}
                  onChangeText={setExamWeight}
                  keyboardType="decimal-pad"
                  placeholder="Ej: 40"
                  size="medium"
                  accessoryRight={() => <Text appearance="hint">%</Text>}
                />
              </View>
            </View>

            {!!calc.warnings.length && (
              <View style={styles.warnBox}>
                {calc.warnings.map((w) => (
                  <Text key={w} status="warning" category="c1">
                    • {w}
                  </Text>
                ))}
              </View>
            )}
          </Card>

          {/* RESULTADOS */}
          <Card style={styles.card}>
            <Text category="s1" style={styles.cardTitle}>
              Resultados
            </Text>

            <View style={styles.resultLine}>
              <Text appearance="hint">Suma % notas (internas)</Text>
              <Text category="s1">{sumWText}%</Text>
            </View>

            <View style={styles.resultLine}>
              <Text appearance="hint">Promedio de notas</Text>
              <Text category="h6">{avgNotesText}</Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.resultLine}>
              <Text appearance="hint">Notas valen en el ramo</Text>
              <Text category="s1">{notesCourseWeightText}%</Text>
            </View>

            <View style={styles.resultLine}>
              <Text appearance="hint">Examen vale en el ramo</Text>
              <Text category="s1">{examWeightText}%</Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.resultLine}>
              <Text appearance="hint">Nota necesaria en examen</Text>
              <Text category="h6">{reqExamText}</Text>
            </View>


          </Card>
        </ScrollView>
      </Layout>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  root: { flex: 1 },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
  },

  title: {
    marginBottom: 12,
    marginTop: 36,
    textAlign: "center",
  },

  card: {
    borderRadius: 16,
    marginBottom: 12,
    paddingVertical: 4,
  },

  cardTitle: {
    marginBottom: 8,
  },

  hint: { marginBottom: 10, lineHeight: 18 },
  divider: { marginVertical: 12 },

  noteItem: {
    paddingVertical: 10,
    borderRadius: 12,
  },

  noteTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  noteTitle: {
    fontWeight: "700",
  },

  noteInputsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  inputGrade: { flex: 1 },
  inputWeight: { width: 110 },

  removeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },

  grid2: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },

  field: {
    flexGrow: 1,
    flexBasis: 170,
    gap: 6,
  },

  warnBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(255, 170, 0, 0.08)",
    gap: 6,
  },

  resultLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },

  footerHint: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 16,
  },
});
