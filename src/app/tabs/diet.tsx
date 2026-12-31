import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Check, Plus, RefreshCw } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { CatalogList, Chips, Search, imageUri } from "@/components/catelog";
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
  const [regen, setRegen] = useState(0); // nonce that re-fetches the AI lists
  const [refreshing, setRefreshing] = useState(false);
  const [openRecipe, setOpenRecipe] = useState(""); // meal id whose recipe is expanded

  // Forces a fresh Groq generation for this user's profile, then reloads the list
  const refreshAi = async () => {
    setRefreshing(true);
    try {
      await api(tab === "recipes" ? "/recipes/ai?refresh=1" : "/foods/ai?refresh=1");
      setRegen((n) => n + 1);
    } catch (e: any) {
      Alert.alert("AI content", e.message);
    }
    setRefreshing(false);
  };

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
  const planDays: any[] = plan?.data?.days ?? [];

  const header = (
    <View>
      <Text style={[s.heading, { color: colors.text }]}>Nutrition</Text>
      <View style={[s.card, raised, { backgroundColor: colors.orange }]}>
        <Text style={s.big}>{Math.round(dash?.nutrition?.consumed?.calories ?? 0)} kcal</Text>
        <Text style={{ color: "#FFF" }}>Target: {dash?.targets?.calorieTarget ?? dash?.targets?.calories ?? "-"} kcal</Text>
      </View>
      <Chips options={["my plan", "recipes", "foods"]} value={tab} onChange={(v) => { setTab(v); setQ(""); }} />
      {tab !== "my plan" && <Search value={q} onChange={setQ} />}
      {tab !== "my plan" && (
        <PressableScale accessibilityLabel="Regenerate with AI" disabled={refreshing} onPress={refreshAi} style={[s.icon, { backgroundColor: colors.muted, width: "auto", paddingHorizontal: 14, flexDirection: "row", gap: 6, marginTop: 4 }]}>
          <RefreshCw color={colors.text} size={14} />
          <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{refreshing ? "Generating with AI…" : "Regenerate with AI"}</Text>
        </PressableScale>
      )}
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
        <CatalogList key="recipes" type="recipe" header={header} fetcher={CatalogService.aiRecipes} params={{ q, v: regen }}
          render={(r) => ({ title: r.title, subtitle: `${r.nutritionPerServing.calories} kcal`, image: r.imageUrl, action: addButton({ recipeId: r.id, servings: 1, slot: r.mealType }) })} />
      ) : tab === "foods" ? (
        <CatalogList key="foods" type="food" header={header} fetcher={CatalogService.aiFoods} params={{ q, v: regen }}
          render={(f) => ({ title: f.name, subtitle: "+ logs 100 g as a snack", action: addButton({ foodId: f.id, grams: 100, slot: "snack" }) })} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {header}
          {plan && <Text style={[sub, { marginBottom: 4 }]}>{String(plan.note ?? "").includes("original dishes") ? "AI-generated dishes · nutrition is estimated" : "Meals in your current plan"}</Text>}
          {plan && !String(plan.note ?? "").includes("original dishes") && <Text style={[sub, { marginBottom: 8 }]}>This is an older plan. Tap “Regenerate with AI” to get original dishes and ingredients.</Text>}
          {busy && <ActivityIndicator color={colors.orange} />}
          {error ? <Button label={`${error}. Retry`} onPress={() => run()} /> : null}
          <Warnings list={plan?.data?.warnings} />
          {!busy && !error && <Button label={plan ? "Regenerate with AI" : "Generate personalized diet plan"} onPress={() => run(() => api("/plans/generate", "POST", { types: ["diet"], timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }))} />}

          {planDays.length > 0 ? planDays.map((day) => {
            const isToday = day.date ? day.date === today() : day.day === dash?.day;
            const loggedMeals = isToday ? meals : [];
            const dayMeals = day.meals.map((meal: any) => {
              const logged = loggedMeals.find((item: any) => item.id === meal.id);
              return logged ? { ...meal, logged: logged.logged, logId: logged.logId } : meal;
            });
            return (
              <View key={day.date ?? day.day} style={[s.dayCard, { backgroundColor: colors.card }]}>
                <View style={s.dayHeading}>
                  <Text style={[s.dayTitle, { color: colors.text }]}>{day.day}</Text>
                  {isToday && <Text style={[s.todayBadge, { color: colors.orange }]}>TODAY</Text>}
                  <Text style={[sub, s.dayKcal]}>{Math.round(day.totals?.calories ?? 0)} kcal</Text>
                </View>
                {dayMeals.map((m: any, mealIndex: number) => (
                  <FadeIn key={m.id} delay={Math.min(mealIndex, 4) * 50}>
                    <PressableScale style={[s.mealRow, { borderTopColor: colors.muted }]}>
                      <View style={[s.mealMark, { backgroundColor: colors.orange }]} />
                      {m.imageUrl ? <Image source={{ uri: imageUri(m.imageUrl) }} style={s.thumb} /> : null}
                      <View style={{ flex: 1 }}>
                        <Text style={[sub, { textTransform: "capitalize" }]}>{m.slot}</Text>
                        <Text style={[s.title, { color: colors.text }]}>{m.title}</Text>
                        <Text style={sub}>
                          {Math.round(m.nutrition?.calories ?? 0)} kcal · P {Math.round(m.nutrition?.proteinG ?? 0)}g · C {Math.round(m.nutrition?.carbsG ?? 0)}g · F {Math.round(m.nutrition?.fatG ?? 0)}g
                          {m.nutrition?.fiberG !== undefined ? ` · Fib ${Math.round(m.nutrition.fiberG)}g` : ""} · {m.servings} serving
                        </Text>
                        {!!m.ingredients?.length && <Text style={[sub, { marginTop: 3 }]} numberOfLines={2}>Ingredients: {m.ingredients.join(", ")}</Text>}
                        {!!m.steps?.length && (
                          <PressableScale accessibilityLabel="Toggle recipe" onPress={() => setOpenRecipe((old) => (old === m.id ? "" : m.id))}>
                            <Text style={{ color: colors.orange, fontSize: 12, fontWeight: "700", marginTop: 4 }}>
                              {openRecipe === m.id ? "Hide recipe ▴" : "Recipe ▾"}
                            </Text>
                          </PressableScale>
                        )}
                        {openRecipe === m.id &&
                          (m.steps ?? []).map((step: string, si: number) => (
                            <Text key={si} style={[sub, { marginTop: 3 }]}>{si + 1}. {step}</Text>
                          ))}
                      </View>
                      {isToday && !m.logged && (
                        <PressableScale accessibilityLabel="Swap meal" disabled={busy} onPress={() => run(() => api("/plans/diet/meals/" + m.id + "/swap", "POST", {}))} style={[s.icon, { backgroundColor: colors.muted }]}>
                          <RefreshCw color={colors.text} size={17} />
                        </PressableScale>
                      )}
                      {isToday && <PressableScale
                        accessibilityLabel={m.logged ? "Uncheck" : "Mark eaten"}
                        disabled={busy}
                        onPress={() => run(() => (m.logged ? api(`/tracking/meals/${m.logId}`, "DELETE") : api("/tracking/meals", "POST", { planItemId: m.id, date: today() })))}
                        style={[s.icon, { backgroundColor: m.logged ? colors.green : colors.muted }]}
                      >
                        <Check color={m.logged ? "#FFF" : colors.secondary} size={18} />
                      </PressableScale>}
                    </PressableScale>
                  </FadeIn>
                ))}
              </View>
            );
          }) : meals.length > 0 ? <View style={[s.dayCard, { backgroundColor: colors.card }]}>
            <Text style={[s.dayTitle, { color: colors.text }]}>Today’s dishes</Text>
            {meals.map((m, i) => <FadeIn key={m.id} delay={i * 50}>
              <PressableScale onPress={() => router.push({ pathname: "/details/id", params: { type: "recipe", id: m.recipeId } })} style={[s.mealRow, { borderTopColor: colors.muted }]}>
                <View style={{ flex: 1 }}><Text style={[sub, { textTransform: "capitalize" }]}>{m.slot}</Text><Text style={[s.title, { color: colors.text }]}>{m.title}</Text><Text style={sub}>{Math.round(m.nutrition?.calories ?? 0)} kcal · {m.servings} serving</Text></View>
              </PressableScale>
            </FadeIn>)}
          </View> : !busy && <Text style={[sub, { marginTop: 12, textAlign: "center" }]}>Generate a personalized plan to see your meals for the week.</Text>}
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
  dayCard: { padding: 14, borderRadius: 18, marginTop: 12 },
  dayHeading: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  dayTitle: { fontSize: 16, fontWeight: "900", textTransform: "capitalize" },
  todayBadge: { fontSize: 10, fontWeight: "900" },
  dayKcal: { marginLeft: "auto" },
  mealRow: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, marginTop: 10 },
  mealMark: { width: 5, alignSelf: "stretch", borderRadius: 3 },
  thumb: { width: 52, height: 52, borderRadius: 14 },
});