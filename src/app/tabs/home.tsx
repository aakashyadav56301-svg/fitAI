
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { router, useFocusEffect } from "expo-router";

import {
  ArrowRight,
  Droplets,
  Flame,
  Footprints,
  Dumbbell,
  ScanFace,
  Scale,
  Utensils,
  Plus,
  Clock3,
  TrendingUp,
  UserRound,
} from "lucide-react-native";

import { useTheme } from "@/constants/themecontext";
import {
  ProfileService,
  type ProfileDetails,
  type ProfileTargets,
} from "@/services/profileservice";
import { profileStorage } from "@/utils/profilestorage";

const DAILY_CALORIES = 2000;
const CONSUMED_CALORIES = 1250;
const DAILY_STEPS = 10000;
const COMPLETED_STEPS = 6240;

function CalorieRing({
  calories,
  goal,
  color,
  textColor,
  mutedColor,
}: {
  calories: number;
  goal: number;
  color: string;
  textColor: string;
  mutedColor: string;
}) {
  const size = 150;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(calories / goal, 1);
  const offset = circumference * (1 - progress);

  return (
    <View style={{ width: size, height: size, justifyContent: "center", alignItems: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={mutedColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>

      <Flame size={20} color={color} />
      <Text style={{ color: textColor, fontSize: 27, fontWeight: "800", marginTop: 4 }}>
        {calories}
      </Text>
      <Text style={{ color: textColor, fontSize: 11 }}>
        kcal consumed
      </Text>
    </View>
  );
}

function SectionHeading({
  title,
  subtitle,
  colors,
}: {
  title: string;
  subtitle?: string;
  colors: any;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.sectionSubtitle, { color: colors.secondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const [water, setWater] = useState(1250);
  const [details, setDetails] = useState<Partial<ProfileDetails> | null>(null);
  const [targets, setTargets] = useState<ProfileTargets | null>(null);
  const [activeEmail, setActiveEmail] = useState<string>("");

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProfile = async () => {
        const email = (await profileStorage.getActiveEmail()) || "";
        if (active) setActiveEmail(email);

        // Try backend GET /profile first
        try {
          const response = await ProfileService.getProfile();
          if (active) {
            setDetails(response.details);
            setTargets(response.targets);
          }
          if (email) {
            await profileStorage.saveProfileResponse(email, response);
          }
          return;
        } catch {
          // Fall back to local cache if offline
        }

        if (!email) {
          if (active) {
            setDetails(null);
            setTargets(null);
          }
          return;
        }

        const cached = await profileStorage.getCachedProfile(email);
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

  const calorieGoal = targets?.calorieTarget ?? DAILY_CALORIES;
  const waterGoal = targets?.waterMl ?? 2500;
  const waterProgress = Math.min(water / waterGoal, 1);

  const firstName = details?.fullName?.trim()
    ? details.fullName.trim().split(" ")[0]
    : "Athlete";

  const heightCm = details?.heightCm;
  const weightKg = details?.weightKg;
  const bmi =
    targets?.bmi ??
    (heightCm && weightKg && heightCm > 0 && weightKg > 0
      ? Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1))
      : null);

  const bmiCategory =
    targets?.bmiCategory ??
    (bmi === null
      ? ""
      : bmi < 18.5
        ? "Underweight"
        : bmi < 25
          ? "Healthy"
          : bmi < 30
            ? "Overweight"
            : "Obese");

  const bmiColor =
    bmi === null
      ? colors.orange
      : bmi < 18.5
        ? "#3299E0"
        : bmi < 25
          ? colors.green
          : bmi < 30
            ? colors.orange
            : colors.danger;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.secondary }]}>
              YOUR FITNESS JOURNEY
            </Text>
            <Text style={[styles.heading, { color: colors.text }]}>
              Hello, {firstName}!
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.secondary }]}>
              Ready to get stronger today?
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push("/tabs/profile")}
            style={[
              styles.profileCircle,
              { backgroundColor: colors.orange + "20" },
            ]}
          >
            <UserRound size={24} color={colors.orange} />
          </TouchableOpacity>
        </View>

        {/* Your BMI Summary */}
        <View style={[styles.bmiCard, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <View style={styles.bmiTitleRow}>
              <View style={[styles.iconBox, { backgroundColor: bmiColor + "20" }]}>
                <Scale color={bmiColor} size={21} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Your BMI
                </Text>
                <Text style={[styles.cardSubtitle, { color: colors.secondary }]}>
                  {heightCm && weightKg
                    ? `Height: ${heightCm} cm • Weight: ${weightKg} kg`
                    : "Complete your profile to see your BMI"}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: "/auth/complete-profile",
                  params: activeEmail ? { email: activeEmail } : {},
                })
              }
              style={[styles.bmiUpdateBtn, { backgroundColor: colors.orange + "18" }]}
            >
              <Text style={{ color: colors.orange, fontSize: 11, fontWeight: "700" }}>
                {bmi !== null ? "Update" : "Set Up"}
              </Text>
            </TouchableOpacity>
          </View>

          {bmi !== null ? (
            <View style={styles.bmiValueRow}>
              <Text style={[styles.bmiNumber, { color: bmiColor }]}>{bmi}</Text>
              <View style={[styles.bmiPill, { backgroundColor: bmiColor + "20" }]}>
                <Text style={[styles.bmiPillText, { color: bmiColor }]}>
                  {bmiCategory}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Daily Calories */}
        <View style={[styles.calorieCard, { backgroundColor: colors.card }]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Daily Calories
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.secondary }]}>
                Your daily energy overview
              </Text>
            </View>

            <View style={[styles.iconBox, { backgroundColor: colors.orange + "20" }]}>
              <Flame color={colors.orange} size={21} />
            </View>
          </View>

          <View style={styles.calorieContent}>
            <CalorieRing
              calories={CONSUMED_CALORIES}
              goal={calorieGoal}
              color={colors.orange}
              textColor={colors.text}
              mutedColor={colors.muted}
            />

            <View style={styles.calorieDetails}>
              <Text style={[styles.remainingLabel, { color: colors.secondary }]}>
                Remaining
              </Text>
              <Text style={[styles.remainingValue, { color: colors.text }]}>
                {Math.max(0, calorieGoal - CONSUMED_CALORIES)}
              </Text>
              <Text style={[styles.kcalText, { color: colors.secondary }]}>
                kcal left
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, (CONSUMED_CALORIES / calorieGoal) * 100)}%`,
                      backgroundColor: colors.orange,
                    },
                  ]}
                />
              </View>

              <Text style={[styles.goalText, { color: colors.secondary }]}>
                Goal: {calorieGoal} kcal
                {targets
                  ? ` • P ${targets.proteinG}g / C ${targets.carbsG}g / F ${targets.fatG}g`
                  : ""}
              </Text>
            </View>
          </View>
        </View>

        {/* Activity */}
        <SectionHeading
          title="Your Activity"
          subtitle="Keep moving towards your goals"
          colors={colors}
        />

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: colors.orange + "20" }]}>
              <Footprints color={colors.orange} size={21} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              6,240
            </Text>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>
              Steps
            </Text>
            <Text style={[styles.statHint, { color: colors.green }]}>
              62% of goal
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <View style={[styles.statIcon, { backgroundColor: colors.green + "20" }]}>
              <Clock3 color={colors.green} size={21} />
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              35 min
            </Text>
            <Text style={[styles.statLabel, { color: colors.secondary }]}>
              Active Time
            </Text>
            <Text style={[styles.statHint, { color: colors.green }]}>
              Great work!
            </Text>
          </View>
        </View>

        {/* Water */}
        <View style={[styles.waterCard, { backgroundColor: colors.card }]}>
          <View style={styles.waterTop}>
            <View style={styles.waterTitleRow}>
              <View style={[styles.statIcon, { backgroundColor: "#3299E020" }]}>
                <Droplets size={21} color="#3299E0" />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Water Intake
                </Text>
                <Text style={[styles.cardSubtitle, { color: colors.secondary }]}>
                  Stay hydrated throughout the day
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setWater((previous) => Math.min(previous + 250, waterGoal))}
              style={[styles.addButton, { backgroundColor: colors.orange }]}
            >
              <Plus size={19} color="#FFFFFF" />
              <Text style={styles.addButtonText}>250 ml</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.waterProgressRow}>
            <Text style={[styles.waterAmount, { color: colors.text }]}>
              {(water / 1000).toFixed(2)} L
            </Text>
            <Text style={[styles.cardSubtitle, { color: colors.secondary }]}>
              / {(waterGoal / 1000).toFixed(1)} L
            </Text>
          </View>

          <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${waterProgress * 100}%`,
                  backgroundColor: "#3299E0",
                },
              ]}
            />
          </View>
        </View>

        {/* Main Features */}
        <SectionHeading
          title="Explore Fitness"
          subtitle="Everything you need to stay fit"
          colors={colors}
        />

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/tabs/workout")}
          style={[styles.featureCard, { backgroundColor: colors.card }]}
        >
          <View style={[styles.featureIcon, { backgroundColor: colors.orange + "20" }]}>
            <Dumbbell color={colors.orange} size={26} />
          </View>
          <View style={styles.featureText}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              Workout Plans
            </Text>
            <Text style={[styles.featureSubtitle, { color: colors.secondary }]}>
              Build strength and stay consistent
            </Text>
          </View>
          <ArrowRight size={21} color={colors.secondary} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/tabs/posture")}
          style={[styles.featureCard, { backgroundColor: colors.card }]}
        >
          <View style={[styles.featureIcon, { backgroundColor: "#3299E020" }]}>
            <ScanFace color="#3299E0" size={26} />
          </View>
          <View style={styles.featureText}>
            <Text style={[styles.featureTitle, { color: colors.text }]}>
              AI Posture Detection
            </Text>
            <Text style={[styles.featureSubtitle, { color: colors.secondary }]}>
              Improve your exercise posture
            </Text>
          </View>
          <ArrowRight size={21} color={colors.secondary} />
        </TouchableOpacity>

        <View style={styles.featureRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/tabs/diet")}
            style={[styles.smallFeature, { backgroundColor: colors.card }]}
          >
            <Utensils size={25} color={colors.green} />
            <Text style={[styles.smallFeatureTitle, { color: colors.text }]}>
              Diet & Nutrition
            </Text>
            <Text style={[styles.smallFeatureSubtitle, { color: colors.secondary }]}>
              Track your meals
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/tabs/profile")}
            style={[styles.smallFeature, { backgroundColor: colors.card }]}
          >
            <UserRound size={25} color={colors.orange} />
            <Text style={[styles.smallFeatureTitle, { color: colors.text }]}>
              My Profile
            </Text>
            <Text style={[styles.smallFeatureSubtitle, { color: colors.secondary }]}>
              View body stats & goals
            </Text>
          </TouchableOpacity>
        </View>

        {/* Motivation */}
        <View style={[styles.motivationCard, { backgroundColor: colors.orange }]}>
          <View style={styles.motivationIcon}>
            <TrendingUp color="#FFFFFF" size={23} />
          </View>
          <Text style={styles.motivationTitle}>
            Progress, not perfection.
          </Text>
          <Text style={styles.motivationSubtitle}>
            Every small step takes you closer to your fitness goals.
          </Text>
        </View>

        <Text style={[styles.footerText, { color: colors.secondary }]}>
          FITTRACK • YOUR FITNESS COMPANION
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  greeting: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 6,
  },
  heading: {
    fontSize: 27,
    fontWeight: "800",
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 5,
  },
  profileCircle: {
    height: 49,
    width: 49,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  bmiCard: {
    padding: 18,
    borderRadius: 22,
    marginBottom: 16,
  },
  bmiTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  bmiUpdateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  bmiValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 14,
  },
  bmiNumber: {
    fontSize: 32,
    fontWeight: "900",
  },
  bmiPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  bmiPillText: {
    fontSize: 12,
    fontWeight: "800",
  },
  calorieCard: {
    padding: 18,
    borderRadius: 22,
    marginBottom: 27,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  cardSubtitle: {
    fontSize: 11,
    marginTop: 4,
  },
  iconBox: {
    height: 39,
    width: 39,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  calorieContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginTop: 22,
  },
  calorieDetails: {
    flex: 1,
    marginLeft: 15,
  },
  remainingLabel: {
    fontSize: 12,
  },
  remainingValue: {
    fontSize: 27,
    fontWeight: "800",
    marginTop: 3,
  },
  kcalText: {
    fontSize: 11,
  },
  progressTrack: {
    height: 7,
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 13,
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  goalText: {
    fontSize: 10,
    marginTop: 7,
  },
  sectionHeading: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
  },
  sectionSubtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    padding: 15,
    borderRadius: 19,
  },
  statIcon: {
    height: 40,
    width: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  statHint: {
    fontSize: 10,
    fontWeight: "700",
    marginTop: 9,
  },
  waterCard: {
    borderRadius: 20,
    padding: 17,
    marginBottom: 28,
  },
  waterTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  waterTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 4,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  waterProgressRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 16,
    gap: 6,
  },
  waterAmount: {
    fontSize: 25,
    fontWeight: "800",
  },
  featureCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 19,
    marginBottom: 12,
  },
  featureIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
    marginLeft: 13,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  featureSubtitle: {
    fontSize: 11,
    marginTop: 5,
  },
  featureRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 1,
    marginBottom: 22,
  },
  smallFeature: {
    flex: 1,
    padding: 16,
    borderRadius: 19,
    minHeight: 125,
  },
  smallFeatureTitle: {
    fontSize: 13,
    fontWeight: "800",
    marginTop: 13,
  },
  smallFeatureSubtitle: {
    fontSize: 10,
    marginTop: 5,
  },
  motivationCard: {
    borderRadius: 21,
    padding: 20,
    marginBottom: 25,
  },
  motivationIcon: {
    marginBottom: 12,
  },
  motivationTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  motivationSubtitle: {
    fontSize: 12,
    color: "#FFFFFF",
    opacity: 0.9,
    marginTop: 7,
    lineHeight: 18,
  },
  footerText: {
    textAlign: "center",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
});
