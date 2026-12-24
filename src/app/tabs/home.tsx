import React, { useCallback, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { Flame, Footprints, Clock3, Scale, ScanFace, UserRound } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { ProfileService, type ProfileDetails, type ProfileTargets } from "@/services/profileservice";
import { profileStorage } from "@/utils/profilestorage";
import { FadeIn, PressableScale } from "@/components/animated";
import { raised } from "@/utils/raised";
import { WaterCard } from "@/components/watercard";
import { WeeklyChart, type DayCalories } from "@/components/weeklychart";
import { addWater, caloriesOf, dayKey, readLog } from "@/utils/dailylog";
import { currentSlot, targetAt } from "@/utils/waterremainder";

export default function HomeScreen() {
  const { colors } = useTheme();
  const [details, setDetails] = useState<Partial<ProfileDetails> | null>(null);
  const [targets, setTargets] = useState<ProfileTargets | null>(null);
  const [email, setEmail] = useState("");
  const [water, setWater] = useState<number | null>(null);
  const [week, setWeek] = useState<DayCalories[]>([]);
  const [profileReady, setProfileReady] = useState(false);
  const alerted = useRef("");

  const loadLog = useCallback(async () => {
    const log = await readLog();
    setWater(log[dayKey()]?.water ?? 0);
    setWeek(
      Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return { label: "SMTWTFS"[date.getDay()], calories: caloriesOf(log[dayKey(date)]) };
      })
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const loadProfile = async () => {
        const saved = (await profileStorage.getActiveEmail()) || "";
        if (active) setEmail(saved);
        let profile: any = null;
        try {
          profile = await ProfileService.getProfile();
          if (saved) await profileStorage.saveProfileResponse(saved, profile);
        } catch {
          if (saved) profile = await profileStorage.getCachedProfile(saved);
        }
        if (active) {
          setDetails(profile?.details ?? null);
          setTargets(profile?.targets ?? null);
          setProfileReady(true);
        }
      };
      loadLog();
      loadProfile();
      return () => {
        active = false;
      };
    }, [loadLog])
  );

  const weightKg = details?.weightKg;
  const heightCm = details?.heightCm;
  // About 35 ml per kg of body weight
  const waterGoal = weightKg ? Math.round(weightKg * 35) : targets?.waterMl ?? 2500;

  const drink = useCallback((ml: number) => addWater(ml).then(loadLog), [loadLog]);

  // In-app reminder, once per time slot. Replace with push notifications later.
  useFocusEffect(
    useCallback(() => {
      if (water === null || !profileReady) return;
      const check = () => {
        const slot = currentSlot();
        const key = `${dayKey()}-${slot}`;
        if (slot < 0 || alerted.current === key) return;
        const pending = targetAt(waterGoal, slot) - water;
        if (pending <= 0) return;
        alerted.current = key;
        Alert.alert("💧 Time to drink water", `${pending} ml is pending to stay on track.`, [
          { text: "Later", style: "cancel" },
          { text: "I drank 250 ml", onPress: () => drink(250) },
        ]);
      };
      check();
      const timer = setInterval(check, 60000);
      return () => clearInterval(timer);
    }, [water, waterGoal, profileReady, drink])
  );

  const goal = targets?.calorieTarget ?? 2000;
  const consumed = week[6]?.calories ?? 0;
  const bmi =
    targets?.bmi ?? (heightCm && weightKg ? Number((weightKg / (heightCm / 100) ** 2).toFixed(1)) : null);
  const bmiLabel =
    targets?.bmiCategory ??
    (bmi === null ? "" : bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese");

  const card = [s.card, raised, { backgroundColor: colors.card }];
  const title = { color: colors.text };
  const sub = { color: colors.secondary };
  const firstName = details?.fullName?.trim().split(" ")[0] || "Athlete";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <FadeIn style={[s.row, { marginBottom: 20 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[s.eyebrow, { color: colors.orange }]}>YOUR FITNESS JOURNEY</Text>
            <Text style={[s.heading, title]}>Hello, {firstName}!</Text>
          </View>
          {[
            { Icon: ScanFace, label: "Posture check", to: "/tabs/posture" as const },
            { Icon: UserRound, label: "Profile", to: "/tabs/profile" as const },
          ].map(({ Icon, label, to }) => (
            <PressableScale key={label} accessibilityLabel={label} onPress={() => router.push(to)} style={[s.round, raised, { backgroundColor: colors.card }]}>
              <Icon size={22} color={colors.orange} />
            </PressableScale>
          ))}
        </FadeIn>

        <FadeIn delay={80}>
          <View style={[s.card, raised, s.row, { backgroundColor: colors.orange }]}>
            <Flame color="#FFF" size={28} />
            <View style={{ flex: 1 }}>
              <Text style={s.big}>{consumed} kcal</Text>
              <View style={s.track}>
                <View style={[s.fill, { width: `${Math.min(100, (consumed / goal) * 100)}%` }]} />
              </View>
              <Text style={[s.white, s.small]}>{Math.max(0, goal - consumed)} left of {goal}</Text>
            </View>
          </View>
        </FadeIn>

        <FadeIn delay={160} style={[s.row, { alignItems: "stretch", gap: 10 }]}>
          {[
            { Icon: Scale, color: colors.green, value: bmi ?? "Set up", label: bmiLabel || "BMI", edit: true },
            { Icon: Footprints, color: colors.orange, value: "6,240", label: "Steps (sample)", edit: false },
            { Icon: Clock3, color: "#3299E0", value: "35 min", label: "Active (sample)", edit: false },
          ].map(({ Icon, color, value, label, edit }) => (
            <PressableScale
              key={label}
              disabled={!edit}
              onPress={() => router.push({ pathname: "/auth/complete-profile", params: email ? { email } : {} })}
              style={[card, s.tile]}
            >
              <View style={[s.badge, { backgroundColor: color + "20" }]}>
                <Icon color={color} size={18} />
              </View>
              <Text style={[s.title, title]}>{value}</Text>
              <Text style={[s.small, sub]}>{label}</Text>
            </PressableScale>
          ))}
        </FadeIn>

        <FadeIn delay={240}>
          <WaterCard water={water ?? 0} goal={waterGoal} weightKg={weightKg} onAdd={drink} />
        </FadeIn>

        <FadeIn delay={320}>
          <WeeklyChart data={week} goal={goal} />
        </FadeIn>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 24 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heading: { fontSize: 22, fontWeight: "900", marginTop: 3 },
  round: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  card: { padding: 14, borderRadius: 20, marginBottom: 14 },
  tile: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 6 },
  badge: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "800" },
  small: { fontSize: 10 },
  big: { color: "#FFF", fontSize: 24, fontWeight: "900" },
  white: { color: "#FFF" },
  track: { height: 7, borderRadius: 4, marginVertical: 6, backgroundColor: "#FFFFFF45", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#FFF" },
});