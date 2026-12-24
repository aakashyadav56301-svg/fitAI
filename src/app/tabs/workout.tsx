
import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Dumbbell, Flame, Clock3, Zap, Play, ChevronRight,
  Activity, Target,
} from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { CatalogService, Exercise } from "@/services/catalogservices";

const categories = ["All", "Strength", "Cardio", "Yoga", "HIIT"];

export default function WorkoutScreen() {
  const { colors } = useTheme();
  const [selected, setSelected] = useState("All");
  const [workouts, setWorkouts] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    CatalogService.recommended({ limit: 50, offset: 0 })
      .then((page) => setWorkouts(page.items))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = selected === "All"
    ? workouts
    : workouts.filter((item) => item.category.toLowerCase() === selected.toLowerCase());

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.orange }]}>TRAIN SMARTER</Text>
        <Text style={[s.heading, { color: colors.text }]}>Workouts</Text>
        <Text style={[s.subtitle, { color: colors.secondary }]}>
          Build strength. Improve every day.
        </Text>

        <View style={[s.hero, { backgroundColor: colors.orange }]}>
          <View style={s.heroTop}>
            <View>
              <Text style={s.heroLabel}>THIS WEEK</Text>
              <Text style={s.heroTitle}>Keep pushing!</Text>
              <Text style={s.heroSub}>You're building a great habit.</Text>
            </View>
            <Activity color="#FFFFFF" size={34} />
          </View>
          <View style={s.weekRow}>
            {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => (
              <View key={i} style={s.dayColumn}>
                <View style={[s.dayCircle, { backgroundColor: i < 4 ? "#FFFFFF" : "#FFFFFF40" }]}>
                  {i < 4 ? <Zap size={15} color="#F07820" /> : null}
                </View>
                <Text style={s.dayText}>{day}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.stats}>
          {[
            { icon: Flame, value: "1,240", label: "Calories", color: colors.orange },
            { icon: Clock3, value: "3.5 hrs", label: "Active time", color: colors.green },
            { icon: Target, value: "4", label: "Workouts", color: "#3299E0" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <View key={item.label} style={[s.stat, { backgroundColor: colors.card }]}>
                <Icon color={item.color} size={20} />
                <Text style={[s.statValue, { color: colors.text }]}>{item.value}</Text>
                <Text style={[s.statLabel, { color: colors.secondary }]}>{item.label}</Text>
              </View>
            );
          })}
        </View>

        <Text style={[s.section, { color: colors.text }]}>Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.categoryScroll}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              onPress={() => setSelected(category)}
              style={[
                s.category,
                { backgroundColor: selected === category ? colors.orange : colors.card },
              ]}
            >
              <Text style={{ color: selected === category ? "#FFFFFF" : colors.text, fontWeight: "700" }}>
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={s.sectionRow}>
          <Text style={[s.section, { color: colors.text }]}>Recommended</Text>
          <Text style={{ color: colors.secondary, fontSize: 11 }}>{loading ? "Loadingâ€¦" : `${filtered.length} workouts`}</Text>
        </View>

        {error ? <TouchableOpacity onPress={load}><Text style={{ color: colors.orange, marginVertical: 14 }}>{error}. Tap to retry.</Text></TouchableOpacity> : null}
        {!loading && !error && filtered.length === 0 ? <Text style={{ color: colors.secondary, marginVertical: 14 }}>No workouts found.</Text> : null}
        {filtered.map((workout) => (
          <View key={workout.id} style={[s.workoutCard, { backgroundColor: colors.card }]}>
            <View style={[s.workoutIcon, { backgroundColor: colors.orange + "20" }]}>
              <Dumbbell color={colors.orange} size={26} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.workoutTitle, { color: colors.text }]}>{workout.name}</Text>
              <Text style={[s.workoutMeta, { color: colors.secondary }]}>
                {workout.category}  •  {workout.equipment ?? "No equipment"}
              </Text>
              <Text style={[s.level, { color: colors.orange }]}>{workout.level}</Text>
            </View>
            <TouchableOpacity
              onPress={() => Alert.alert("Workout", `${workout.name} details are available in the exercise catalog.`)}
              style={[s.play, { backgroundColor: colors.orange }]}
            >
              <Play size={17} color="#FFFFFF" fill="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 35 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heading: { fontSize: 29, fontWeight: "900", marginTop: 5 },
  subtitle: { fontSize: 13, marginTop: 5, marginBottom: 20 },
  hero: { borderRadius: 22, padding: 19, marginBottom: 17 },
  heroTop: { flexDirection: "row", justifyContent: "space-between" },
  heroLabel: { color: "#FFFFFFCC", fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  heroTitle: { color: "#FFFFFF", fontSize: 22, fontWeight: "900", marginTop: 7 },
  heroSub: { color: "#FFFFFFDD", fontSize: 11, marginTop: 5 },
  weekRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
  dayColumn: { alignItems: "center", gap: 6 },
  dayCircle: { height: 31, width: 31, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  stats: { flexDirection: "row", gap: 9, marginBottom: 24 },
  stat: { flex: 1, borderRadius: 16, padding: 12 },
  statValue: { fontSize: 15, fontWeight: "800", marginTop: 10 },
  statLabel: { fontSize: 10, marginTop: 3 },
  section: { fontSize: 18, fontWeight: "800", marginBottom: 13 },
  categoryScroll: { marginBottom: 22 },
  category: { paddingHorizontal: 17, paddingVertical: 10, borderRadius: 22, marginRight: 8 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between" },
  workoutCard: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 18, marginBottom: 11, gap: 12 },
  workoutIcon: { height: 58, width: 58, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  workoutTitle: { fontSize: 13, fontWeight: "800" },
  workoutMeta: { fontSize: 10, marginTop: 5 },
  level: { fontSize: 10, fontWeight: "700", marginTop: 6 },
  play: { height: 39, width: 39, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
