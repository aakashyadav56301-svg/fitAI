
import React, { useCallback, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import {
  UserRound, Settings, Target, TrendingUp, Moon, Sun,
  Smartphone, ChevronRight, LogOut, Shield, Bell, Pencil, Watch,
} from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import type { ThemePreference } from "@/constants/theme";
import {
  ProfileService,
  type ProfileDetails,
  type ProfileTargets,
  type FitnessGoal,
  type ActivityLevel,
  type DietPreference,
  type ExperienceLevel,
} from "@/services/profileservice";
import { profileStorage } from "@/utils/profilestorage";
import { AuthService } from "@/services/authservices";

const GOAL_LABELS: Record<FitnessGoal, string> = {
  lose_fat: "Lose Fat",
  build_muscle: "Build Muscle",
  maintain: "Maintain",
  get_fitter: "Get Fitter",
};

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: "Sedentary",
  light: "Light",
  moderate: "Moderate",
  very_active: "Very Active",
};

const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

const DIET_LABELS: Record<DietPreference, string> = {
  vegetarian: "Vegetarian",
  eggetarian: "Eggetarian",
  non_vegetarian: "Non-Vegetarian",
  vegan: "Vegan",
  no_preference: "No Preference",
};

export default function ProfileScreen() {
  const { colors, theme, setTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [details, setDetails] = useState<Partial<ProfileDetails> | null>(null);
  const [targets, setTargets] = useState<ProfileTargets | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProfile = async () => {
        const activeEmail = (await profileStorage.getActiveEmail()) || "";
        if (active) setEmail(activeEmail);

        try {
          const response = await ProfileService.getProfile();
          if (active) {
            setDetails(response.details);
            setTargets(response.targets);
          }
          if (activeEmail) {
            await profileStorage.saveProfileResponse(activeEmail, response);
          }
          return;
        } catch {
          // Fall back to local cache
        }

        if (!activeEmail) {
          if (active) {
            setDetails(null);
            setTargets(null);
          }
          return;
        }

        const cached = await profileStorage.getCachedProfile(activeEmail);
        if (active) {
          setDetails(cached?.details ?? null);
          setTargets(cached?.targets ?? null);
        }
      };

      loadProfile();

      return () => {
        active = false;
      };
    }, [])
  );

  const bmi =
    targets?.bmi ??
    (details?.heightCm && details?.weightKg
      ? Number(
          (details.weightKg / Math.pow(details.heightCm / 100, 2)).toFixed(1)
        )
      : null);

  const handleEditProfile = () => {
    router.push({
      pathname: "/auth/complete-profile",
      params: email ? { email } : {},
    });
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            await AuthService.logout();
          } catch {
            // Proceed to clear local session and return to login.
          } finally {
            await profileStorage.clearActiveEmail();
            router.replace("/auth/login");
          }
        },
      },
    ]);
  };

  const themes: { value: ThemePreference; label: string; icon: any }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Smartphone },
  ];

  const menu = [
    { title: "Fitness Goals", subtitle: "Manage your targets", icon: Target },
    { title: "My Progress", subtitle: "Review your achievements", icon: TrendingUp },
    { title: "Notifications", subtitle: "Manage reminders", icon: Bell },
    { title: "Privacy & Security", subtitle: "Your account protection", icon: Shield },
    { title: "Settings", subtitle: "App preferences", icon: Settings },
  ];

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.heading, { color: colors.text }]}>My Profile</Text>
        <Text style={[s.subtitle, { color: colors.secondary }]}>Your fitness identity and preferences</Text>

        <View style={[s.profileCard, { backgroundColor: colors.card }]}>
          <View style={[s.avatar, { backgroundColor: colors.orange + "20" }]}>
            <UserRound size={35} color={colors.orange} />
          </View>
          <Text style={[s.name, { color: colors.text }]}>
            {details?.fullName || "Fitness Enthusiast"}
          </Text>
          <Text style={[s.email, { color: colors.secondary }]}>
            {email || "Welcome to FitTrack"}
          </Text>
          <View style={s.profileActions}>
            <View style={[s.memberBadge, { backgroundColor: colors.orange + "18" }]}>
              <Text style={{ color: colors.orange, fontSize: 10, fontWeight: "800" }}>FITTRACK MEMBER</Text>
            </View>
            <TouchableOpacity
              onPress={handleEditProfile}
              style={[s.editBadge, { borderColor: colors.border }]}
            >
              <Pencil size={12} color={colors.text} />
              <Text style={{ color: colors.text, fontSize: 10, fontWeight: "700" }}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[s.section, { color: colors.text }]}>Body Stats</Text>
        <View style={s.stats}>
          {[
            { value: details?.heightCm ? `${details.heightCm} cm` : "—", label: "Height" },
            { value: details?.weightKg ? `${details.weightKg} kg` : "—", label: "Weight" },
            { value: bmi !== null ? String(bmi) : "—", label: targets?.bmiCategory || "BMI" },
          ].map((item) => (
            <View key={item.label} style={[s.stat, { backgroundColor: colors.card }]}>
              <Text style={[s.statValue, { color: colors.orange }]}>{item.value}</Text>
              <Text style={[s.statLabel, { color: colors.secondary }]}>{item.label}</Text>
            </View>
          ))}
        </View>

        {targets ? (
          <View style={s.stats}>
            {[
              { value: `${targets.calorieTarget}`, label: "kcal / day" },
              { value: `${targets.proteinG}g`, label: "Protein" },
              { value: `${(targets.waterMl / 1000).toFixed(1)}L`, label: "Water" },
            ].map((item) => (
              <View key={item.label} style={[s.stat, { backgroundColor: colors.card }]}>
                <Text style={[s.statValue, { color: colors.green }]}>{item.value}</Text>
                <Text style={[s.statLabel, { color: colors.secondary }]}>{item.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[s.detailsCard, { backgroundColor: colors.card }]}>
          {[
            { label: "Age", value: details?.age ? `${details.age} yrs` : "Not set" },
            {
              label: "Gender",
              value: details?.gender
                ? details.gender.charAt(0).toUpperCase() + details.gender.slice(1)
                : "Not set",
            },
            {
              label: "Target Weight",
              value: details?.targetWeightKg ? `${details.targetWeightKg} kg` : "Not set",
            },
            {
              label: "Goal",
              value: details?.goal ? GOAL_LABELS[details.goal] : "Not set",
            },
            {
              label: "Activity Level",
              value: details?.activityLevel ? ACTIVITY_LABELS[details.activityLevel] : "Not set",
            },
            {
              label: "Experience",
              value: details?.experience ? EXPERIENCE_LABELS[details.experience] : "Not set",
            },
            {
              label: "Workout Days",
              value: details?.daysPerWeek ? `${details.daysPerWeek} days / week` : "Not set",
            },
            {
              label: "Diet",
              value: details?.dietPreference ? DIET_LABELS[details.dietPreference] : "Not set",
            },
          ].map((item, idx, arr) => (
            <View
              key={item.label}
              style={[
                s.detailRow,
                idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
              ]}
            >
              <Text style={{ color: colors.secondary, fontSize: 12 }}>{item.label}</Text>
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: "700" }}>{item.value}</Text>
            </View>
          ))}
        </View>

        <Text style={[s.section, { color: colors.text }]}>Appearance</Text>
        <View style={[s.themeCard, { backgroundColor: colors.card }]}>
          <Text style={[s.menuTitle, { color: colors.text }]}>App Theme</Text>
          <Text style={[s.menuSubtitle, { color: colors.secondary }]}>Choose your preferred appearance</Text>
          <View style={s.themeOptions}>
            {themes.map((item) => {
              const Icon = item.icon;
              const active = theme === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  onPress={() => setTheme(item.value)}
                  style={[
                    s.themeOption,
                    { backgroundColor: active ? colors.orange + "18" : colors.background,
                      borderColor: active ? colors.orange : colors.border },
                  ]}
                >
                  <Icon size={20} color={active ? colors.orange : colors.secondary} />
                  <Text style={{ color: active ? colors.orange : colors.text, fontSize: 10, fontWeight: "700" }}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={[s.section, { color: colors.text }]}>Account</Text>
        <View style={[s.menuCard, { backgroundColor: colors.card }]}>
          <TouchableOpacity
            onPress={() => router.push("/wearables")}
            style={[s.menuItem, { borderBottomColor: colors.border }]}
          >
            <View style={[s.menuIcon, { backgroundColor: colors.orange + "18" }]}>
              <Watch color={colors.orange} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.menuTitle, { color: colors.text }]}>Wearables</Text>
              <Text style={[s.menuSubtitle, { color: colors.secondary }]}>Connect Health Connect and view readings</Text>
            </View>
            <ChevronRight size={19} color={colors.secondary} />
          </TouchableOpacity>
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.title}
                onPress={() => {}}
                style={[s.menuItem, { borderBottomColor: colors.border }]}
              >
                <View style={[s.menuIcon, { backgroundColor: colors.orange + "18" }]}>
                  <Icon color={colors.orange} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.menuTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[s.menuSubtitle, { color: colors.secondary }]}>{item.subtitle}</Text>
                </View>
                <ChevronRight size={19} color={colors.secondary} />
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          onPress={handleLogout}
          style={[s.logout, { borderColor: colors.danger }]}
        >
          <LogOut color={colors.danger} size={19} />
          <Text style={{ color: colors.danger, fontWeight: "800", fontSize: 13 }}>Log Out</Text>
        </TouchableOpacity>

        <Text style={[s.footer, { color: colors.secondary }]}>FITTRACK • VERSION 1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 35 },
  heading: { fontSize: 29, fontWeight: "900" },
  subtitle: { fontSize: 12, marginTop: 5, marginBottom: 20 },
  profileCard: { borderRadius: 22, alignItems: "center", padding: 22, marginBottom: 25 },
  avatar: { height: 76, width: 76, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 18, fontWeight: "900", marginTop: 13 },
  email: { fontSize: 11, marginTop: 5 },
  memberBadge: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  profileActions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 13 },
  editBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  detailsCard: { borderRadius: 18, paddingHorizontal: 16, marginBottom: 22 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13 },
  section: { fontSize: 17, fontWeight: "800", marginBottom: 12, marginTop: 4 },
  stats: { flexDirection: "row", gap: 10, marginBottom: 14 },
  stat: { flex: 1, padding: 15, borderRadius: 16, alignItems: "center" },
  statValue: { fontSize: 19, fontWeight: "900" },
  statLabel: { fontSize: 10, marginTop: 5 },
  themeCard: { padding: 16, borderRadius: 18, marginBottom: 23 },
  menuTitle: { fontSize: 13, fontWeight: "800" },
  menuSubtitle: { fontSize: 10, marginTop: 5 },
  themeOptions: { flexDirection: "row", gap: 9, marginTop: 16 },
  themeOption: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 13, borderWidth: 1 },
  menuCard: { paddingHorizontal: 14, borderRadius: 18 },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  menuIcon: { height: 40, width: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  logout: { height: 49, borderRadius: 14, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 24 },
  footer: { textAlign: "center", fontSize: 9, letterSpacing: 1.5, marginTop: 23 },
});
