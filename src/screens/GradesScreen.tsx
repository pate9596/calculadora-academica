import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Divider, Input, Layout, Text } from "@ui-kitten/components";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type NoteRow = {
  id: string;
  grade: string;  // ej: "55" o "5,5"
  weight: string; // % interno entre notas (debe sumar 100)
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
  const insets = useSafeAreaInsets();

  // Parámetros del curso
  const [passGrade, setPassGrade] = useState(""); // nota mínima final para aprobar
  const [examWeight, setExamWeight] = useState(""); // % del examen dentro del ramo

  const calc = useMemo(() => {
    const items = rows
      .map((r) => {
        const g = toNum(r.grade);
        const w = toNum(r.weight);
        return { ...r, g, w };
      })
      .filter((x) => !Number.isNaN(x.g) && !Number.isNaN(x.w));

    // Promedio ponderado interno de NOTAS
    const sumW = items.reduce((acc, x) => acc + x.w, 0);
    const weightedSum = items.reduce((acc, x) => acc + x.g * x.w, 0);
    const avgNotes = sumW > 0 ? weightedSum / sumW : NaN;

    const P = toNum(passGrade);

    const Eraw = toNum(examWeight);
    const E = Number.isNaN(Eraw) ? NaN : clamp(Eraw, 0, 100); // % examen dentro del ramo
    const notesCourseWeight = Number.isNaN(E) ? NaN : 100 - E;

    // Nota requerida en examen para aprobar
    // Final = avgNotes*(notesCourseWeight/100) + exam*(E/100)
    // => exam = (P - avgNotes*(notesCourseWeight/100)) / (E/100)
    let requiredExam = NaN;
    if (!Number.isNaN(P) && !Number.isNaN(avgNotes) && !Number.isNaN(E) && E > 0) {
      requiredExam = (P - avgNotes * (notesCourseWeight / 100)) / (E / 100);
    }

    const warnings: string[] = [];
    if (items.length === 0) warnings.push("Ingrese al menos una calificación con su ponderación interna.");
    if (sumW > 100.01) warnings.push("La suma de ponderaciones internas excede 100%.");
    if (sumW < 99.99) warnings.push("La suma de ponderaciones internas no alcanza 100%.");
    if (Number.isNaN(E)) warnings.push("Indique el porcentaje del examen dentro del ramo.");
    if (!Number.isNaN(E) && E === 0) warnings.push("Si el examen vale 0%, no aplica cálculo de nota requerida en examen.");

    return { items, sumW, avgNotes, P, E, notesCourseWeight, requiredExam, warnings };
  }, [rows, passGrade, examWeight]);

  const addRow = () => setRows((p) => [...p, newRow()]);
  const removeRow = (id: string) => setRows((p) => p.filter((r) => r.id !== id));
  const updateRow = (id: string, patch: Partial<NoteRow>) =>
    setRows((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const reset = () => {
    setRows([newRow(), newRow(), newRow()]);
  };

  const sumWText = Number.isNaN(calc.sumW) ? "—" : calc.sumW.toFixed(0);
  const avgNotesText = Number.isNaN(calc.avgNotes) ? "—" : calc.avgNotes.toFixed(2);

  const reqExamText = (() => {
    if (Number.isNaN(calc.requiredExam)) return "—";
    if (calc.requiredExam <= 0) return "0.00 (¡Ya aprobaste el ramo! 🎉)";
    return calc.requiredExam.toFixed(2);
  })();

  const notesCourseWeightText = Number.isNaN(calc.notesCourseWeight) ? "—" : calc.notesCourseWeight.toFixed(0);
  const examWeightText = Number.isNaN(calc.E) ? "—" : calc.E.toFixed(0);

  return (
    <SafeAreaView style={styles.safe}>
      <Layout style={styles.root}>
        <ScrollView
        
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom + 8 },
          ]}

        >
          {/* Encabezado */}
          <View style={styles.header}>
            <Text category="h5" style={styles.title}>Cálculo de Calificaciones</Text>
            <Text appearance="hint" style={styles.subtitle}>
              Promedio ponderado y estimación de calificación mínima en examen según ponderación del ramo.
            </Text>
          </View>

          {/* Datos de entrada: Notas */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <MaterialCommunityIcons name="notebook-edit-outline" size={18} color="#8F9BB3" />
                <Text category="s1" style={styles.cardTitle}>Registro de Calificaciones</Text>
              </View>

            </View>

            <Text appearance="hint" style={styles.hint}>
             Ingresa tus calificaciones y su peso porcentual (ej. controles, tareas). Para que el cálculo sea correcto, la suma de las ponderaciones debe dar 100%.
            </Text>

            <Divider style={styles.divider} />

            {/* “Tabla” simple (cabecera) */}
            <View style={styles.tableHead}>
              <Text appearance="hint" category="c1" style={styles.colGrade}>Calificación</Text>
              <Text appearance="hint" category="c1" style={styles.colWeight}>Pond. (%)</Text>
            </View>

            {rows.map((r, idx) => (
              <View key={r.id} style={styles.rowCard}>
                <View style={styles.rowTop}>
                  <Text category="s2" style={styles.rowTitle}>Calificación {idx + 1}</Text>

                  <Button
                    size="tiny"
                    appearance="ghost"
                    status="basic"
                    onPress={() => removeRow(r.id)}
                    disabled={rows.length <= 1}
                    accessoryLeft={() => <MaterialCommunityIcons name="close" size={18} color="#8F9BB3" />}
                  />
                </View>

                <View style={styles.inputsRow}>
                  <Input
                    style={styles.inputGrade}
                    placeholder="Ej: 55"
                    keyboardType="decimal-pad"
                    value={r.grade}
                    onChangeText={(t) => updateRow(r.id, { grade: t })}
                  />

                  <Input
                    style={styles.inputWeight}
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
              <Button size="small" onPress={addRow} accessoryLeft={() => <MaterialCommunityIcons name="plus" size={18} color="#fff" />}>
                Agregar
              </Button>
              <Button size="small" appearance="outline" status="basic" onPress={reset}>
                Restablecer
              </Button>
            </View>
          </Card>

          {/* Parámetros del ramo */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <MaterialCommunityIcons name="clipboard-text-outline" size={18} color="#8F9BB3" />
                <Text category="s1" style={styles.cardTitle}>Parámetros del ramo</Text>
              </View>
            </View>

            <Text appearance="hint" style={styles.hint}>
            Define la calificación mínima de aprobación y el porcentaje del examen del ramo.
            </Text>

            <Divider style={styles.divider} />

            <View style={styles.grid2}>
              <View style={styles.field}>
                <Text appearance="hint" category="c1">Nota mínima de aprobación</Text>
                <Input
                  value={passGrade}
                  onChangeText={setPassGrade}
                  keyboardType="decimal-pad"
                  placeholder="Ej: 40"
                />
              </View>

              <View style={styles.field}>
                <Text appearance="hint" category="c1">% Examen (del ramo)</Text>
                <Input
                  value={examWeight}
                  onChangeText={setExamWeight}
                  keyboardType="decimal-pad"
                  placeholder="Ej: 40"
                  accessoryRight={() => <Text appearance="hint">%</Text>}
                />
              </View>
            </View>

            {!!calc.warnings.length && (
              <View style={styles.warnBox}>
                <View style={styles.warnTitleRow}>
                  <MaterialCommunityIcons name="alert-circle-outline" size={18} color="#FFAA00" />
                  <Text category="s2" style={styles.warnTitle}>Observaciones</Text>
                </View>

                {calc.warnings.map((w) => (
                  <Text key={w} status="warning" category="c1">
                    • {w}
                  </Text>
                ))}
              </View>
            )}
          </Card>

          {/* Resultados */}
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <MaterialCommunityIcons name="chart-line" size={18} color="#8F9BB3" />
                <Text category="s1" style={styles.cardTitle}>Resultados</Text>
              </View>
            </View>

            <View style={styles.kpiGrid}>
              <View style={styles.kpiBox}>
                <Text appearance="hint" category="c1">Suma ponderaciones internas del ramo</Text>
                <Text category="h6">{sumWText}%</Text>
              </View>

              <View style={styles.kpiBox}>
                <Text appearance="hint" category="c1">Promedio ponderado de calificaciones
                </Text>
                <Text category="h6">{avgNotesText}</Text>
              </View>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.resultLine}>
              <Text appearance="hint">Peso de calificaciones en el ramo</Text>
              <Text category="s1">{notesCourseWeightText}%</Text>
            </View>

            <View style={styles.resultLine}>
              <Text appearance="hint">Peso de examen en el ramo</Text>
              <Text category="s1">{examWeightText}%</Text>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.finalBox}>
              <Text appearance="hint" style={styles.finalHint}>Calificación mínima requerida en el examen para aprobar el ramo.</Text>
              <Text category="h5" style={styles.finalValue}  >{reqExamText}</Text>
              <Text appearance="hint" category="c1" style={styles.finalFoot}>
                El valor se calcula para alcanzar la calificación mínima de aprobación, considerando el promedio ponderado de las calificaciones ingresadas.
              </Text>
            </View>
          </Card>

          <View style={{ height: 10 }} />
        </ScrollView>
      </Layout>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 , backgroundColor: "transparent"},
  root: { flex: 1 },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    
  },

  header: { marginTop: 6, marginBottom: 14, gap: 6 },
  title: { textAlign: "center", fontWeight: "800" },
  subtitle: { textAlign: "center", lineHeight: 18 },

  card: {
    borderRadius: 18,
    marginBottom: 14,
    padding: 12,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8 },

  cardTitle: { fontWeight: "700" },
  hint: { marginBottom: 10, lineHeight: 18 },

  divider: { marginVertical: 12 },

  tableHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  colGrade: { flex: 1, paddingRight: 10 },
  colWeight: { width: 110, textAlign: "right" },

  rowCard: {
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
    backgroundColor: "rgba(143,155,179,0.10)",
  },

  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  rowTitle: { fontWeight: "700" },

  inputsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  inputGrade: { flex: 1 },
  inputWeight: { width: 110 },

  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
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
    borderRadius: 14,
    backgroundColor: "rgba(255,170,0,0.10)",
    gap: 6,
  },
  warnTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
  warnTitle: { fontWeight: "700" },

  kpiGrid: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
  },
  kpiBox: {
    flexGrow: 1,
    flexBasis: 170,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "rgba(51,102,255,0.10)",
    gap: 4,
  },

  resultLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },

  finalBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: "rgba(0,200,83,0.10)",
    gap: 6,
  },
  finalHint: { textAlign: "center" },
  finalValue: { textAlign: "center", fontWeight: "900", fontSize: 16, marginTop: 9 },
  finalFoot: { textAlign: "center", lineHeight: 16, marginTop: 9},



});
