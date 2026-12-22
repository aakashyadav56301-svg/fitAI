
import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Flame, Beef, Wheat, Droplets, Plus, Check } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

const meals = [
  { id: 1, name: "Breakfast", detail: "Oats, banana and milk", calories: 350, time: "08:30 AM", icon: "🥣" },
  { id: 2, name: "Lunch", detail: "Rice, dal and vegetables", calories: 520, time: "01:30 PM", icon: "🍱" },
  { id: 3, name: "Evening Snack", detail: "Fruit and almonds", calories: 180, time: "05:00 PM", icon: "🍎" },
  { id: 4, name: "Dinner", detail: "Paneer and chapati", calories: 450, time: "08:30 PM", icon: "🥗" },
];

export default function DietScreen() {
  const { colors } = useTheme();
  const [completed, setCompleted] = useState<number[]>([1, 2]);
  const consumed = meals.filter((m) => completed.includes(m.id)).reduce((sum, m) => sum + m.calories, 0);
  const goal = 2000;

  const nutrients = [
    { name: "Protein", amount: "65g", goal: "120g", icon: Beef, color: colors.orange, progress: 54 },
    { name: "Carbs", amount: "140g", goal: "220g", icon: Wheat, color: "#3299E0", progress: 64 },
    { name: "Fats", amount: "35g", goal: "65g", icon: Droplets, color: colors.green, progress: 54 },
  ];

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.orange }]}>EAT WELL, LIVE WELL</Text>
        <Text style={[s.heading, { color: colors.text }]}>Nutrition</Text>
        <Text style={[s.subtitle, { color: colors.secondary }]}>Fuel your body with the right nutrition.</Text>

        <View style={[s.calorieCard, { backgroundColor: colors.card }]}>
          <View style={s.row}>
            <View>
              <Text style={[s.label, { color: colors.secondary }]}>CALORIES CONSUMED</Text>
              <Text style={[s.big, { color: colors.text }]}>{consumed} <Text style={s.unit}>kcal</Text></Text>
              <Text style={[s.small, { color: colors.secondary }]}>Daily goal: {goal} kcal</Text>
            </View>
            <View style={[s.flame, { backgroundColor: colors.orange + "20" }]}>
              <Flame color={colors.orange} size={29} />
            </View>
          </View>
          <View style={[s.track, { backgroundColor: colors.muted }]}>
            <View style={[s.fill, { width: `${Math.min(consumed / goal * 100, 100)}%`, backgroundColor: colors.orange }]} />
          </View>
          <Text style={[s.small, { color: colors.secondary, marginTop: 9 }]}>
            {Math.max(goal - consumed, 0)} kcal remaining
          </Text>
        </View>

        <Text style={[s.section, { color: colors.text }]}>Macronutrients</Text>
        {nutrients.map((n) => {
          const Icon = n.icon;
          return (
            <View key={n.name} style={[s.nutrient, { backgroundColor: colors.card }]}>
              <View style={[s.nutrientIcon, { backgroundColor: n.color + "20" }]}>
                <Icon size={20} color={n.color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={s.row}>
                  <Text style={[s.mealTitle, { color: colors.text }]}>{n.name}</Text>
                  <Text style={[s.small, { color: colors.secondary }]}>{n.amount} / {n.goal}</Text>
                </View>
                <View style={[s.track, { backgroundColor: colors.muted, marginTop: 9 }]}>
                  <View style={[s.fill, { width: `${n.progress}%`, backgroundColor: n.color }]} />
                </View>
              </View>
            </View>
          );
        })}

        <View style={s.mealHeading}>
          <Text style={[s.section, { color: colors.text, marginBottom: 0 }]}>Today's Meals</Text>
          <TouchableOpacity onPress={() => setCompleted([])} style={s.reset}>
            <Text style={{ color: colors.orange, fontSize: 11, fontWeight: "700" }}>Reset</Text>
          </TouchableOpacity>
        </View>

        {meals.map((meal) => {
          const done = completed.includes(meal.id);
          return (
            <TouchableOpacity
              key={meal.id}
              activeOpacity={0.8}
              onPress={() => setCompleted((old) => done ? old.filter((id) => id !== meal.id) : [...old, meal.id])}
              style={[s.meal, { backgroundColor: colors.card }]}
            >
              <View style={[s.mealIcon, { backgroundColor: colors.orange + "18" }]}>
                <Text style={{ fontSize: 25 }}>{meal.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.mealTitle, { color: colors.text }]}>{meal.name}</Text>
                <Text style={[s.small, { color: colors.secondary, marginTop: 4 }]}>{meal.detail}</Text>
                <Text style={[s.mealCalories, { color: colors.orange }]}>{meal.calories} kcal • {meal.time}</Text>
              </View>
              <View style={[s.check, { backgroundColor: done ? colors.green : colors.muted }]}>
                {done ? <Check color="#FFFFFF" size={17} /> : <Plus color={colors.secondary} size={17} />}
              </View>
            </TouchableOpacity>
          );
        })}
        <Text style={[s.note, { color: colors.secondary }]}>Sample nutrition data • Meal tracking is stored locally for this demo.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 35 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heading: { fontSize: 29, fontWeight: "900", marginTop: 5 },
  subtitle: { fontSize: 13, marginTop: 5, marginBottom: 21 },
  calorieCard: { borderRadius: 21, padding: 19, marginBottom: 25 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  big: { fontSize: 32, fontWeight: "900", marginTop: 7 },
  unit: { fontSize: 13, fontWeight: "600" },
  small: { fontSize: 10 },
  flame: { height: 55, width: 55, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  track: { height: 8, borderRadius: 10, overflow: "hidden", marginTop: 18 },
  fill: { height: "100%", borderRadius: 10 },
  section: { fontSize: 18, fontWeight: "800", marginBottom: 13 },
  nutrient: { flexDirection: "row", alignItems: "center", gap: 13, padding: 14, borderRadius: 16, marginBottom: 10 },
  nutrientIcon: { height: 42, width: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  mealHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 15, marginBottom: 14 },
  reset: { padding: 7 },
  meal: { flexDirection: "row", alignItems: "center", padding: 13, borderRadius: 17, marginBottom: 10, gap: 12 },
  mealIcon: { height: 52, width: 52, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  mealTitle: { fontSize: 13, fontWeight: "800" },
  mealCalories: { fontSize: 10, fontWeight: "700", marginTop: 6 },
  check: { height: 30, width: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  note: { fontSize: 10, textAlign: "center", marginTop: 15 },
});
