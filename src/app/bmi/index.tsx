
import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Scale, Activity, RotateCcw } from "lucide-react-native";
import { router } from "expo-router";
import { useTheme } from "@/constants/themecontext";

export default function BMIScreen() {
  const { colors } = useTheme();
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("70");
  const [result, setResult] = useState<number | null>(null);

  const calculate = () => {
    const h = Number(height);
    const w = Number(weight);

    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0 || h > 300 || w > 500) {
      setResult(null);
      return;
    }

    const bmi = w / Math.pow(h / 100, 2);
    setResult(Number(bmi.toFixed(1)));
  };

  const category =
    result === null ? "" :
    result < 18.5 ? "Underweight" :
    result < 25 ? "Normal weight" :
    result < 30 ? "Overweight" : "Obesity";

  const resultColor =
    result === null ? colors.orange :
    result < 18.5 ? "#3299E0" :
    result < 25 ? colors.green :
    result < 30 ? colors.orange : colors.danger;

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => router.back()} style={s.back}>
          <ArrowLeft size={22} color={colors.text} />
          <Text style={{ color: colors.text, fontWeight: "700" }}>Back</Text>
        </TouchableOpacity>

        <View style={[s.icon, { backgroundColor: colors.orange + "20" }]}>
          <Scale color={colors.orange} size={31} />
        </View>
        <Text style={[s.heading, { color: colors.text }]}>BMI Calculator</Text>
        <Text style={[s.subtitle, { color: colors.secondary }]}>
          Understand your body mass index.
        </Text>

        <View style={[s.form, { backgroundColor: colors.card }]}>
          <Text style={[s.label, { color: colors.text }]}>Height (cm)</Text>
          <TextInput
            value={height}
            onChangeText={setHeight}
            keyboardType="decimal-pad"
            placeholder="Enter height"
            placeholderTextColor={colors.secondary}
            style={[s.input, { backgroundColor: colors.input, color: colors.text, borderColor: colors.border }]}
          />

          <Text style={[s.label, { color: colors.text, marginTop: 18 }]}>Weight (kg)</Text>
          <TextInput
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
            placeholder="Enter weight"
            placeholderTextColor={colors.secondary}
            style={[s.input, { backgroundColor: colors.input, color: colors.text, borderColor: colors.border }]}
          />

          <TouchableOpacity onPress={calculate} style={[s.button, { backgroundColor: colors.orange }]}>
            <Activity color="#FFFFFF" size={19} />
            <Text style={s.buttonText}>Calculate BMI</Text>
          </TouchableOpacity>
        </View>

        {result !== null ? (
          <View style={[s.result, { backgroundColor: colors.card }]}>
            <Text style={[s.resultLabel, { color: colors.secondary }]}>YOUR BMI RESULT</Text>
            <Text style={[s.resultValue, { color: resultColor }]}>{result}</Text>
            <View style={[s.category, { backgroundColor: resultColor + "20" }]}>
              <Text style={{ color: resultColor, fontSize: 13, fontWeight: "800" }}>{category}</Text>
            </View>
            <Text style={[s.explanation, { color: colors.secondary }]}>
              This is an adult BMI screening estimate, not a diagnosis. BMI does not directly measure body fat or overall health.
            </Text>
            <TouchableOpacity onPress={() => { setResult(null); setHeight("170"); setWeight("70"); }} style={s.reset}>
              <RotateCcw color={colors.orange} size={16} />
              <Text style={{ color: colors.orange, fontSize: 12, fontWeight: "700" }}>Reset</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={[s.info, { backgroundColor: colors.card }]}>
          <Text style={[s.infoTitle, { color: colors.text }]}>BMI Categories (Adults)</Text>
          {[
            ["Below 18.5", "Underweight"],
            ["18.5 – 24.9", "Normal weight"],
            ["25 – 29.9", "Overweight"],
            ["30 and above", "Obesity"],
          ].map(([range, label]) => (
            <View key={label} style={[s.rangeRow, { borderBottomColor: colors.border }]}>
              <Text style={[s.range, { color: colors.text }]}>{range}</Text>
              <Text style={[s.rangeLabel, { color: colors.secondary }]}>{label}</Text>
            </View>
          ))}
          <Text style={[s.explanation, { color: colors.secondary }]}>
            Adult categories are general screening ranges. They are not intended for children or teenagers, and may need different interpretation for some individuals.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 35 },
  back: { flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 25 },
  icon: { height: 65, width: 65, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 29, fontWeight: "900", marginTop: 15 },
  subtitle: { fontSize: 12, marginTop: 5, marginBottom: 22 },
  form: { padding: 19, borderRadius: 21 },
  label: { fontSize: 12, fontWeight: "800", marginBottom: 9 },
  input: { height: 49, borderRadius: 13, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  button: { height: 51, borderRadius: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 9, marginTop: 23 },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  result: { borderRadius: 21, padding: 20, alignItems: "center", marginTop: 17 },
  resultLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  resultValue: { fontSize: 49, fontWeight: "900", marginTop: 7 },
  category: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 12, marginTop: 5 },
  explanation: { fontSize: 10, lineHeight: 16, textAlign: "center", marginTop: 14 },
  reset: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 17 },
  info: { padding: 18, borderRadius: 19, marginTop: 20 },
  infoTitle: { fontSize: 14, fontWeight: "800", marginBottom: 9 },
  rangeRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  range: { fontSize: 11, fontWeight: "700" },
  rangeLabel: { fontSize: 11 },
});
