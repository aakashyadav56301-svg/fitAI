import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Check, Plus, RefreshCw } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { CatalogList, Chips, Search } from "@/components/catelog";
import { CatalogService } from "@/services/catalogservices";
import { api, today } from "@/services/planservice";
import { FadeIn, PressableScale } from "@/components/animated";
import { Button, Warnings } from "@/components/planui";
import { clearMeals, logMeal } from "@/utils/dailylog";
import { raised } from "@/utils/raised";

export default function DietScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState("my plan");
  const [dash, setDash] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const [d, p] = await Promise.all([api(`/dashboard/today?date=${today()}`), api("/plans/diet/current")]);
    setDash(d);
    setPlan(p.plan);
    // Keeps the Home calorie card and weekly graph in step
    const kcal = d.nutrition?.consumed?.calories ?? 0;
    await clearMeals();
    await logMeal("server", kcal);
  }, []);

  // Runs an action, then reloads
  const run = useCallback(async (action?: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action?.();
      await load();
    } catch (e: any) {
      if (action) Alert.alert("Diet", e.message);
      else setError(e.message);
    }
    setBusy(false);
  }, [load]);

  useFocusEffect(useCallback(() => { run(); }, [run]));

  const card = [s.card, raised, { backgroundColor: colors.card }];
  const sub = { color: colors.secondary, fontSize: 12 };
  const meals: any[] = dash?.nutrition?.meals ?? [];

  const header = (
    <View>
      <Text style={[s.heading, { color: colors.text }]}>Nutrition</Text>
      <View style={[s.card, raised, { backgroundColor: colors.orange }]}>
        <Text style={s.big}>{Math.round(dash?.nutrition?.consumed?.calories ?? 0)} kcal</Text>
        <Text style={{ color: "#FFF" }}>Target: {dash?.targets?.calorieTarget ?? dash?.targets?.calories ?? "-"} kcal</Text>
      </View>
      <Chips options={["my plan", "recipes", "foods"]} value={tab} onChange={(v) => { setTab(v); setQ(""); }} />
      {tab !== "my plan" && <Search value={q} onChange={setQ} />}
    </View>
  );

  const addButton = (body: object) => (
    <PressableScale accessibilityLabel="Log" disabled={busy} onPress={() => run(() => api("/tracking/meals", "POST", { ...body, date: today() }))} style={[s.icon, { backgroundColor: colors.muted }]}>
      <Plus color={colors.text} size={18} />
    </PressableScale>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      {tab === "recipes" ? (
        <CatalogList key="recipes" type="recipe" header={header} fetcher={CatalogService.recipes} params={{ q, forMe: true }}
          render={(r) => ({ title: r.title, subtitle: `${r.nutritionPerServing.calories} kcal`, image: r.imageUrl, action: addButton({ recipeId: r.id, servings: 1, slot: r.mealType }) })} />
      ) : tab === "foods" ? (
        <CatalogList key="foods" type="food" header={header} fetcher={CatalogService.foods} params={{ q }}
          render={(f) => ({ title: f.name, subtitle: "+ logs 100 g as a snack", action: addButton({ foodId: f.id, grams: 100, slot: "snack" }) })} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {header}
          {busy && <ActivityIndicator color={colors.orange} />}
          {error ? <Button label={`${error}. Retry`} onPress={() => run()} /> : null}
          <Warnings list={plan?.data?.warnings} />
          {!busy && !error && !plan && <Button label="Generate my diet plan" onPress={() => run(() => api("/plans/generate", "POST", { types: ["diet"] }))} />}

          {meals.map((m, i) => (
            <FadeIn key={m.id} delay={i * 80}>
              <PressableScale onPress={() => router.push({ pathname: "/details/id", params: { type: "recipe", id: m.recipeId } })} style={[card, s.row]}>
                <View style={{ flex: 1 }}>
                  <Text style={[sub, { textTransform: "capitalize" }]}>{m.slot}</Text>
                  <Text style={[s.title, { color: colors.text }]}>{m.title}</Text>
                  <Text style={sub}>{Math.round(m.nutrition?.calories ?? 0)} kcal • {m.servings} serving</Text>
                </View>
                {!m.logged && (
                  <PressableScale accessibilityLabel="Swap meal" disabled={busy} onPress={() => run(() => api(`/plans/diet/meals/${m.id}/swap`, "POST", {}))} style={[s.icon, { backgroundColor: colors.muted }]}>
                    <RefreshCw color={colors.text} size={17} />
                  </PressableScale>
                )}
                <PressableScale
                  accessibilityLabel={m.logged ? "Uncheck" : "Mark eaten"}
                  disabled={busy}
                  onPress={() => run(() => (m.logged ? api(`/tracking/meals/${m.logId}`, "DELETE") : api("/tracking/meals", "POST", { planItemId: m.id, date: today() })))}
                  style={[s.icon, { backgroundColor: m.logged ? colors.green : colors.muted }]}
                >
                  <Check color={m.logged ? "#FFF" : colors.secondary} size={18} />
                </PressableScale>
              </PressableScale>
            </FadeIn>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: "900", marginBottom: 12 },
  card: { padding: 14, borderRadius: 18, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  big: { color: "#FFF", fontSize: 26, fontWeight: "900" },
  title: { fontSize: 15, fontWeight: "800", marginVertical: 2 },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
});