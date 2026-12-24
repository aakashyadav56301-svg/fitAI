import React, { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Check } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { CatalogList, Chips, Search } from "@/components/catelog";
import { CatalogService, Nutrition, Recipe } from "@/services/catalogservices";
import { clearMeals, dayKey, logMeal } from "@/utils/dailylog";

const GOAL = { calories: 2000, proteinG: 120, carbsG: 220, fatG: 65 };
const MACROS: [string, keyof Nutrition][] = [["Protein", "proteinG"], ["Carbs", "carbsG"], ["Fats", "fatG"]];

export default function DietScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState("recipes");
  const [meal, setMeal] = useState("all");
  const [q, setQ] = useState("");
  const [logged, setLogged] = useState<Recipe[]>([]);

  // Keep today's ticks after the app restarts
  const storageKey = `@fittrack_logged_${dayKey()}`;
  useEffect(() => {
    AsyncStorage.getItem(storageKey).then((v) => v && setLogged(JSON.parse(v)));
  }, [storageKey]);
  const save = (list: Recipe[]) => {
    setLogged(list);
    AsyncStorage.setItem(storageKey, JSON.stringify(list));
  };

  const total = (key: keyof Nutrition) =>
    Math.round(logged.reduce((sum, r) => sum + r.nutritionPerServing[key], 0));

  const toggle = (recipe: Recipe) => {
    const done = logged.some((r) => r.id === recipe.id);
    logMeal(recipe.id, done ? null : recipe.nutritionPerServing.calories);
    save(done ? logged.filter((r) => r.id !== recipe.id) : [...logged, recipe]);
  };

  const bar = (value: number, goal: number, color: string) => (
    <View style={[s.track, { backgroundColor: colors.muted }]}>
      <View style={{ height: "100%", width: `${Math.min((value / goal) * 100, 100)}%`, backgroundColor: color }} />
    </View>
  );

  const header = (
    <View>
      <Text style={[s.eyebrow, { color: colors.orange }]}>EAT WELL, LIVE WELL</Text>
      <Text style={[s.heading, { color: colors.text }]}>Nutrition</Text>

      <View style={[s.card, { backgroundColor: colors.card }]}>
        <Text style={[s.big, { color: colors.text }]}>{total("calories")} kcal</Text>
        <Text style={{ color: colors.secondary, fontSize: 11 }}>
          {Math.max(GOAL.calories - total("calories"), 0)} kcal remaining of {GOAL.calories}
        </Text>
        {bar(total("calories"), GOAL.calories, colors.orange)}
        {MACROS.map(([name, key]) => (
          <View key={key} style={{ marginTop: 14 }}>
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>
              {name}: {total(key)} / {GOAL[key]} g
            </Text>
            {bar(total(key), GOAL[key], key === "carbsG" ? "#3299E0" : key === "fatG" ? colors.green : colors.orange)}
          </View>
        ))}
        {logged.length > 0 && (
          <TouchableOpacity onPress={() => { save([]); clearMeals(); }}>
            <Text style={{ color: colors.orange, fontWeight: "700", marginTop: 14 }}>Reset</Text>
          </TouchableOpacity>
        )}
      </View>

      <Search value={q} onChange={setQ} />
      <Chips options={["recipes", "foods"]} value={tab} onChange={setTab} />
      {tab === "recipes" && (
        <Chips options={["all", "breakfast", "lunch", "dinner", "snack"]} value={meal} onChange={setMeal} />
      )}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      {tab === "recipes" ? (
        <CatalogList
          key="recipes"
          type="recipe"
          header={header}
          fetcher={CatalogService.recipes}
          params={{ q, mealType: meal === "all" ? undefined : meal, forMe: true }}
          render={(r) => {
            const done = logged.some((item) => item.id === r.id);
            return {
              title: r.title,
              subtitle: `${r.nutritionPerServing.calories} kcal • ${r.nutritionPerServing.proteinG} g protein`,
              image: r.imageUrl,
              action: (
                <TouchableOpacity
                  onPress={() => toggle(r)}
                  style={[s.check, { backgroundColor: done ? colors.green : colors.muted }]}
                >
                  {done ? <Check color="#FFFFFF" size={17} /> : <Plus color={colors.secondary} size={17} />}
                </TouchableOpacity>
              ),
            };
          }}
        />
      ) : (
        <CatalogList
          key="foods"
          type="food"
          header={header}
          fetcher={CatalogService.foods}
          params={{ q }}
          render={(f) => ({ title: f.name, subtitle: f.per100g ? `${f.per100g.calories} kcal per 100 g` : "Tap for nutrition" })}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heading: { fontSize: 29, fontWeight: "900", marginTop: 5, marginBottom: 18 },
  card: { borderRadius: 21, padding: 19, marginBottom: 12 },
  big: { fontSize: 32, fontWeight: "900" },
  track: { height: 8, borderRadius: 10, overflow: "hidden", marginTop: 8 },
  check: { height: 30, width: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});