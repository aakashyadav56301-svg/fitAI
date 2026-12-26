import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Dumbbell, RefreshCw,Info } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { CatalogList, Chips, Search } from "@/components/catelog";
import { CatalogService } from "@/services/catalogservices";
import { api, today } from "@/services/planservice";
import { FadeIn, PressableScale } from "@/components/animated";
import { Button, Warnings } from "@/components/planui";
import { raised } from "@/utils/raised";
import { BodyScan } from "@/components/bodyscan";

export default function WorkoutScreen() {
  const { colors } = useTheme();
  const [tab, setTab] = useState("my plan");
  const [plan, setPlan] = useState<any>(null);
  const [picked, setPicked] = useState("");
  const [session, setSession] = useState<any>(null);
  const [sets, setSets] = useState<Record<string, number>>({});
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(true);
  const [q, setQ] = useState("");
  const [focusId, setFocusId] = useState("");
  const run = useCallback(async (action?: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action?.();
      setPlan((await api("/plans/workout/current")).plan);
    } catch (e: any) {
      Alert.alert("Workout", e.message);
    }
    setBusy(false);
  }, []);

  useFocusEffect(useCallback(() => { run(); }, [run]));

  const days: any[] = plan?.data?.days ?? [];
  const day = days.find((d) => String(d.day) === picked) ?? days[0];

  const start = async (force = false) => {
    setBusy(true);
    try {
      const res = await api("/tracking/workouts", "POST", { date: today(), day: day.day, force });
      // A resumed session may already have sets
      const full = await api(`/tracking/workouts/${res.session.id}`);
      const count: Record<string, number> = {};
      (full.sets ?? full.session?.sets ?? []).forEach((x: any) => { count[x.exerciseId] = (count[x.exerciseId] ?? 0) + 1; });
      setSets(count);
      setSession({ ...res.session, day: res.day });
    } catch (e: any) {
      if (e.code === "REST_DAY") {
        Alert.alert("Rest day", "Start anyway?", [{ text: "No", style: "cancel" }, { text: "Start", onPress: () => start(true) }]);
      } else Alert.alert("Workout", e.message);
    }
    setBusy(false);
  };

  const logSet = (item: any) =>
    run(async () => {
      const setNumber = (sets[item.exerciseId] ?? 0) + 1;
      await api(`/tracking/workouts/${session.id}/sets`, "POST", {
        exerciseId: item.exerciseId,
        planItemId: item.id,
        setNumber,
        reps: parseInt(item.reps, 10) || undefined,
        weightKg: parseFloat(weights[item.id]) || undefined,
        durationSeconds: item.holdSeconds ?? (item.durationMinutes ? item.durationMinutes * 60 : undefined),
      });
      setSets((old) => ({ ...old, [item.exerciseId]: setNumber }));
    });

  const finish = () =>
    run(async () => {
      await api(`/tracking/workouts/${session.id}/finish`, "POST", {});
      setSession(null);
      Alert.alert("Well done!", "Workout saved.");
    });

  const shown = session?.day ?? day;
  const header = (
    <View>
      <Text style={[s.heading, { color: colors.text }]}>Workouts</Text>
      <Chips options={["my plan", "exercises"]} value={tab} onChange={setTab} />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      {tab === "exercises" ? (
        <CatalogList type="exercise" header={<View>{header}<Search value={q} onChange={setQ} /></View>} fetcher={CatalogService.recommended} params={{ q }}
          render={(e) => ({ title: e.name, subtitle: `${e.level} • ${e.equipment ?? "no equipment"}`, image: e.images?.[0] })} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
          {header}
          {busy && <ActivityIndicator color={colors.orange} />}
          <Warnings list={plan?.data?.warnings} />
          {!busy && !plan && <Button label="Generate my workout plan" onPress={() => run(() => api("/plans/generate", "POST", { types: ["workout"] }))} />}

          {!session && days.length > 0 && <Chips options={days.map((d) => String(d.day))} value={String(day.day)} onChange={setPicked} />}
          {shown && (
            <Text style={[s.title, { color: colors.text, marginVertical: 8 }]}>
              {shown.focus ?? shown.type}{shown.estMinutes ? ` • ${shown.estMinutes} min` : ""}
            </Text>
          )}

          {shown?.items?.length > 0 && (
            <BodyScan
              muscles={(shown.items.find((x: any) => x.id === focusId) ?? shown.items[0]).primaryMuscles}
            />
          )}

          {shown?.items?.map((item: any, i: number) => (
            <FadeIn key={item.id} delay={i * 60}>
              <PressableScale onPress={() => setFocusId(item.id)} style={[s.card, raised, { backgroundColor: colors.card }]}>
                <View style={s.row}>
                  <Dumbbell color={colors.orange} size={22} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.title, { color: colors.text }]}>{item.name}</Text>
                    <Text style={{ color: colors.secondary, fontSize: 12 }}>
                      {item.sets ? `${item.sets} × ${item.reps ?? `${item.holdSeconds} s`}` : item.durationMinutes ? `${item.durationMinutes} min` : `${item.holdSeconds ?? "-"} s hold`}
                    </Text>
                  </View>
                  <PressableScale
                    accessibilityLabel="Exercise details"
                    onPress={() => router.push({ pathname: "/details/id", params: { type: "exercise", id: item.exerciseId } })}
                  >
                    <Info color={colors.secondary} size={18} />
                  </PressableScale>
                  {!session && (
                    <PressableScale accessibilityLabel="Swap exercise" disabled={busy} onPress={() => run(() => api(`/plans/workout/items/${item.id}/swap`, "POST", {}))}>
                      <RefreshCw color={colors.secondary} size={18} />
                    </PressableScale>
                  )}
                </View>
                {session && (
                  <View style={[s.row, { marginTop: 10 }]}>
                    <TextInput placeholder="kg" placeholderTextColor={colors.secondary} keyboardType="decimal-pad" value={weights[item.id] ?? ""} onChangeText={(v) => setWeights((old) => ({ ...old, [item.id]: v }))} style={[s.input, { backgroundColor: colors.muted, color: colors.text }]} />
                    <View style={{ flex: 1 }}>
                      <Button disabled={busy} label={`Log set ${(sets[item.exerciseId] ?? 0) + 1}`} onPress={() => logSet(item)} />
                    </View>
                  </View>
                )}
              </PressableScale>
            </FadeIn>
          ))}

          {shown && (session ? <Button label="Finish workout" disabled={busy} onPress={finish} /> : <Button label="Start workout" disabled={busy} onPress={() => start()} />)}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  heading: { fontSize: 26, fontWeight: "900", marginBottom: 6 },
  card: { padding: 14, borderRadius: 18, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 15, fontWeight: "800", textTransform: "capitalize" },
  input: { width: 70, padding: 10, borderRadius: 12, textAlign: "center" },
});