import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeInDown, FadeInUp, ZoomIn } from "react-native-reanimated";
import {
  User,
  Ruler,
  Scale,
  Target,
  Activity,
  ArrowRight,
  Calendar,
  Clock,
  Dumbbell,
  Utensils,
  Flame,
  HeartPulse,
  Zap,
  Award,
  TrendingUp,
  Trophy,
  Home,
  Trees,
  Sunrise,
  Sun,
  Moon,
  Leaf,
  Egg,
  Beef,
  Sprout,
  ShieldAlert,
  Bandage,
  Sparkles,
} from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import { BackButton } from "@/components/ui/back-button";
import { AppAlert, type AlertVariant, type AppAlertAction } from "@/components/ui/app-alert";
import { AuthError } from "@/services/authservices";
import {
  ProfileService,
  type Gender,
  type FitnessGoal,
  type ActivityLevel,
  type PreferredWorkoutTime,
  type ExperienceLevel,
  type WorkoutLocation,
  type DietPreference,
  type ProfileDetails,
} from "@/services/profileservice";
import { profileStorage } from "@/utils/profilestorage";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const GOALS: {
  value: FitnessGoal;
  label: string;
  hint: string;
  icon: typeof Flame;
}[] = [
  { value: "lose_fat", label: "Lose Fat", hint: "Burn fat sustainably", icon: Flame },
  { value: "build_muscle", label: "Build Muscle", hint: "Gain strength & size", icon: Dumbbell },
  { value: "maintain", label: "Maintain", hint: "Keep current weight", icon: HeartPulse },
  { value: "get_fitter", label: "Get Fitter", hint: "Boost stamina & health", icon: Zap },
];

const ACTIVITY_LEVELS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: "sedentary", label: "Sedentary", hint: "Little or no exercise" },
  { value: "light", label: "Light", hint: "1–3 workouts per week" },
  { value: "moderate", label: "Moderate", hint: "3–5 workouts per week" },
  { value: "very_active", label: "Very Active", hint: "6–7 intense workouts/week" },
];

const EXPERIENCE_LEVELS: {
  value: ExperienceLevel;
  label: string;
  icon: typeof Award;
}[] = [
  { value: "beginner", label: "Beginner", icon: Award },
  { value: "intermediate", label: "Intermediate", icon: TrendingUp },
  { value: "advanced", label: "Advanced", icon: Trophy },
];

const WORKOUT_LOCATIONS: {
  value: WorkoutLocation;
  label: string;
  icon: typeof Dumbbell;
}[] = [
  { value: "gym", label: "Gym", icon: Dumbbell },
  { value: "home", label: "Home", icon: Home },
  { value: "outdoor", label: "Outdoor", icon: Trees },
];

const WORKOUT_TIMES: {
  value: PreferredWorkoutTime;
  label: string;
  icon: typeof Clock;
}[] = [
  { value: "morning", label: "Morning", icon: Sunrise },
  { value: "afternoon", label: "Afternoon", icon: Sun },
  { value: "evening", label: "Evening", icon: Moon },
  { value: "flexible", label: "Flexible", icon: Clock },
];

const DIET_PREFERENCES: {
  value: DietPreference;
  label: string;
  icon: typeof Leaf;
}[] = [
  { value: "vegetarian", label: "Vegetarian", icon: Leaf },
  { value: "eggetarian", label: "Eggetarian", icon: Egg },
  { value: "non_vegetarian", label: "Non-Veg", icon: Beef },
  { value: "vegan", label: "Vegan", icon: Sprout },
  { value: "no_preference", label: "No Preference", icon: Utensils },
];

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseList(input: string): string[] | undefined {
  const items = input
    .split(",")
    .map((item) => item.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 20);
  return items.length > 0 ? items : undefined;
}

export default function CompleteProfileScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ email?: string; name?: string }>();

  const [email, setEmail] = useState(
    typeof params.email === "string" ? params.email : ""
  );
  const [fullName, setFullName] = useState(
    typeof params.name === "string" ? params.name : ""
  );
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [targetWeightKg, setTargetWeightKg] = useState("");
  const [goal, setGoal] = useState<FitnessGoal | null>(null);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | null>(null);
  const [experience, setExperience] = useState<ExperienceLevel | null>(null);
  const [daysPerWeek, setDaysPerWeek] = useState("4");
  const [dietPreference, setDietPreference] = useState<DietPreference | null>(null);

  // Optional fields
  const [workoutLocation, setWorkoutLocation] = useState<WorkoutLocation | null>(null);
  const [preferredWorkoutTime, setPreferredWorkoutTime] =
    useState<PreferredWorkoutTime | null>(null);
  const [wakeTime, setWakeTime] = useState("");
  const [sleepTime, setSleepTime] = useState("");
  const [mealsPerDay, setMealsPerDay] = useState("");
  const [equipmentText, setEquipmentText] = useState("");
  const [allergiesText, setAllergiesText] = useState("");
  const [injuriesText, setInjuriesText] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: AlertVariant;
    actions?: AppAlertAction[];
  }>({ visible: false, title: "", message: "", variant: "info" });

  const showAlert = (
    title: string,
    message: string,
    variant: AlertVariant = "info",
    actions?: AppAlertAction[]
  ) => {
    setAlertState({ visible: true, title, message, variant, actions });
  };

  const applyDetails = (d: Partial<ProfileDetails>) => {
    if (d.fullName && !params.name) setFullName(d.fullName);
    if (d.age !== undefined) setAge(String(d.age));
    if (d.gender) setGender(d.gender);
    if (d.heightCm !== undefined) setHeightCm(String(d.heightCm));
    if (d.weightKg !== undefined) setWeightKg(String(d.weightKg));
    if (d.targetWeightKg !== undefined) setTargetWeightKg(String(d.targetWeightKg));
    if (d.goal) setGoal(d.goal);
    if (d.activityLevel) setActivityLevel(d.activityLevel);
    if (d.experience) setExperience(d.experience);
    if (d.daysPerWeek !== undefined) setDaysPerWeek(String(d.daysPerWeek));
    if (d.dietPreference) setDietPreference(d.dietPreference);
    if (d.workoutLocation) setWorkoutLocation(d.workoutLocation);
    if (d.preferredWorkoutTime) setPreferredWorkoutTime(d.preferredWorkoutTime);
    if (d.wakeTime) setWakeTime(d.wakeTime);
    if (d.sleepTime) setSleepTime(d.sleepTime);
    if (d.mealsPerDay !== undefined) setMealsPerDay(String(d.mealsPerDay));
    if (d.equipment?.length) setEquipmentText(d.equipment.join(", "));
    if (d.allergies?.length) setAllergiesText(d.allergies.join(", "));
    if (d.injuries?.length) setInjuriesText(d.injuries.join(", "));
  };

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const resolvedEmail =
          (typeof params.email === "string" && params.email) ||
          (await profileStorage.getActiveEmail()) ||
          "";

        if (active && resolvedEmail) {
          setEmail(resolvedEmail);
        }

        // Try backend GET /profile first
        try {
          const response = await ProfileService.getProfile();
          if (active && response.details) {
            applyDetails(response.details);
          }
          if (resolvedEmail) {
            await profileStorage.saveProfileResponse(resolvedEmail, response);
          }
        } catch {
          // Fall back to cached local profile if offline or unavailable
          if (resolvedEmail) {
            const cached = await profileStorage.getCachedProfile(resolvedEmail);
            if (active && cached?.details) {
              applyDetails(cached.details);
            }
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [params.email, params.name]);

  const clearError = (field: string) => {
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const parsedHeight = Number(heightCm);
  const parsedWeight = Number(weightKg);
  const bmi =
    Number.isFinite(parsedHeight) &&
    Number.isFinite(parsedWeight) &&
    parsedHeight >= 100 &&
    parsedHeight <= 250 &&
    parsedWeight >= 30 &&
    parsedWeight <= 300
      ? Number((parsedWeight / Math.pow(parsedHeight / 100, 2)).toFixed(1))
      : null;

  const bmiCategory =
    bmi === null
      ? ""
      : bmi < 18.5
        ? "Underweight"
        : bmi < 25
          ? "Healthy"
          : bmi < 30
            ? "Overweight"
            : "Obese";

  const validateAndBuildPayload = (): ProfileDetails | null => {
    const next: Record<string, string> = {};

    const cleanName = fullName.trim();
    const ageNum = Number(age);
    const heightNum = Number(heightCm);
    const weightNum = Number(weightKg);
    const targetNum = targetWeightKg.trim() ? Number(targetWeightKg) : undefined;
    const daysNum = Number(daysPerWeek);
    const mealsNum = mealsPerDay.trim() ? Number(mealsPerDay) : undefined;

    if (cleanName.length < 2 || cleanName.length > 60) {
      next.fullName = "Full name must be 2 to 60 characters.";
    }
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 100) {
      next.age = "Enter a whole-number age (13–100).";
    }
    if (!gender) {
      next.gender = "Please select your gender.";
    }
    if (!Number.isFinite(heightNum) || heightNum < 100 || heightNum > 250) {
      next.heightCm = "Enter height in cm (100–250).";
    }
    if (!Number.isFinite(weightNum) || weightNum < 30 || weightNum > 300) {
      next.weightKg = "Enter weight in kg (30–300).";
    }
    if (
      targetNum !== undefined &&
      (!Number.isFinite(targetNum) || targetNum < 30 || targetNum > 300)
    ) {
      next.targetWeightKg = "Target weight must be 30–300 kg.";
    }
    if (!goal) {
      next.goal = "Please choose your primary goal.";
    }
    if (!activityLevel) {
      next.activityLevel = "Please select your activity level.";
    }
    if (!experience) {
      next.experience = "Please select your experience level.";
    }
    if (!Number.isInteger(daysNum) || daysNum < 1 || daysNum > 7) {
      next.daysPerWeek = "Enter days per week (1–7).";
    }
    if (!dietPreference) {
      next.dietPreference = "Please select your diet preference.";
    }
    if (wakeTime.trim() && !TIME_REGEX.test(wakeTime.trim())) {
      next.wakeTime = "Use 24-hour HH:MM format (e.g. 07:00).";
    }
    if (sleepTime.trim() && !TIME_REGEX.test(sleepTime.trim())) {
      next.sleepTime = "Use 24-hour HH:MM format (e.g. 23:00).";
    }
    if (
      mealsNum !== undefined &&
      (!Number.isInteger(mealsNum) || mealsNum < 2 || mealsNum > 6)
    ) {
      next.mealsPerDay = "Meals per day must be 2–6.";
    }

    setErrors(next);

    if (
      Object.keys(next).length > 0 ||
      !gender ||
      !goal ||
      !activityLevel ||
      !experience ||
      !dietPreference
    ) {
      return null;
    }

    return {
      fullName: cleanName,
      age: ageNum,
      gender,
      heightCm: heightNum,
      weightKg: weightNum,
      goal,
      ...(targetNum !== undefined ? { targetWeightKg: targetNum } : {}),
      activityLevel,
      ...(wakeTime.trim() ? { wakeTime: wakeTime.trim() } : {}),
      ...(sleepTime.trim() ? { sleepTime: sleepTime.trim() } : {}),
      ...(preferredWorkoutTime ? { preferredWorkoutTime } : {}),
      ...(mealsNum !== undefined ? { mealsPerDay: mealsNum } : {}),
      experience,
      daysPerWeek: daysNum,
      ...(workoutLocation ? { workoutLocation } : {}),
      ...(parseList(equipmentText) ? { equipment: parseList(equipmentText) } : {}),
      ...(parseList(allergiesText) ? { allergies: parseList(allergiesText) } : {}),
      ...(parseList(injuriesText) ? { injuries: parseList(injuriesText) } : {}),
      dietPreference,
    };
  };

  const handleSave = async () => {
    if (isSaving) return;

    const payload = validateAndBuildPayload();
    if (!payload) return;

    try {
      setIsSaving(true);

      const result = await ProfileService.updateProfile(payload);
      const activeEmail = email || (await profileStorage.getActiveEmail()) || "";

      if (activeEmail) {
        await profileStorage.saveProfileResponse(activeEmail, result);
      }

      router.replace("/tabs/home");
    } catch (error) {
      if (error instanceof AuthError && error.code === "SESSION_EXPIRED") {
        showAlert("Session Expired", "Please log in again.", "warning", [
          { text: "Go to Login", onPress: () => router.replace("/auth/login") },
        ]);
        return;
      }

      showAlert(
        "Unable to Save Profile",
        error instanceof Error
          ? error.message
          : "Please check your details and try again.",
        "error"
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={colors.orange} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(380)} style={styles.header}>
            <View style={styles.topBar}>
              {router.canGoBack() ? (
                <BackButton onPress={() => router.back()} disabled={isSaving} />
              ) : (
                <View />
              )}
              <Animated.View entering={ZoomIn.delay(80).duration(420)}>
                <LinearGradient
                  colors={["#FF974A", "#F4511E"]}
                  style={styles.heroIcon}
                >
                  <Sparkles size={22} color="#FFFFFF" strokeWidth={2.2} />
                </LinearGradient>
              </Animated.View>
            </View>
            <Text style={[styles.badge, { color: colors.orange }]}>
              PERSONALIZE FITTRACK
            </Text>
            <Text style={[styles.heading, { color: colors.text }]}>
              Complete Your Profile
            </Text>
            <Text style={[styles.subHeading, { color: colors.secondary }]}>
              We use these details to calculate your BMI, daily calories, macros,
              water intake, and training plan.
            </Text>
          </Animated.View>

          {/* FULL NAME */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>Full Name *</Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.input,
                  borderColor: errors.fullName ? colors.danger : colors.border,
                },
              ]}
            >
              <User size={19} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Your full name"
                placeholderTextColor={colors.secondary}
                value={fullName}
                onChangeText={(v) => {
                  setFullName(v);
                  clearError("fullName");
                }}
                autoCapitalize="words"
                maxLength={60}
                editable={!isSaving}
              />
            </View>
            {!!errors.fullName && (
              <Text style={styles.errorText}>{errors.fullName}</Text>
            )}
          </View>

          {/* AGE & GENDER */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>Age (years) *</Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.input,
                  borderColor: errors.age ? colors.danger : colors.border,
                },
              ]}
            >
              <Calendar size={19} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. 24"
                placeholderTextColor={colors.secondary}
                value={age}
                onChangeText={(v) => {
                  setAge(v.replace(/[^0-9]/g, "").slice(0, 3));
                  clearError("age");
                }}
                keyboardType="number-pad"
                editable={!isSaving}
              />
            </View>
            {!!errors.age && <Text style={styles.errorText}>{errors.age}</Text>}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>Gender *</Text>
            <View style={styles.row}>
              {GENDERS.map((item) => {
                const active = gender === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setGender(item.value);
                      clearError("gender");
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? colors.orange + "18"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.gender && (
              <Text style={styles.errorText}>{errors.gender}</Text>
            )}
          </View>

          {/* HEIGHT & WEIGHT */}
          <View style={styles.twoCol}>
            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Height (cm) *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.heightCm ? colors.danger : colors.border,
                  },
                ]}
              >
                <Ruler size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="178"
                  placeholderTextColor={colors.secondary}
                  value={heightCm}
                  onChangeText={(v) => {
                    setHeightCm(v.replace(/[^0-9.]/g, ""));
                    clearError("heightCm");
                  }}
                  keyboardType="decimal-pad"
                  editable={!isSaving}
                />
              </View>
              {!!errors.heightCm && (
                <Text style={styles.errorText}>{errors.heightCm}</Text>
              )}
            </View>

            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Weight (kg) *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.weightKg ? colors.danger : colors.border,
                  },
                ]}
              >
                <Scale size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="74.5"
                  placeholderTextColor={colors.secondary}
                  value={weightKg}
                  onChangeText={(v) => {
                    setWeightKg(v.replace(/[^0-9.]/g, ""));
                    clearError("weightKg");
                  }}
                  keyboardType="decimal-pad"
                  editable={!isSaving}
                />
              </View>
              {!!errors.weightKg && (
                <Text style={styles.errorText}>{errors.weightKg}</Text>
              )}
            </View>
          </View>

          {bmi !== null && (
            <View
              style={[
                styles.bmiCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View>
                <Text style={[styles.bmiLabel, { color: colors.secondary }]}>
                  Estimated BMI
                </Text>
                <Text style={[styles.bmiCategory, { color: colors.text }]}>
                  {bmiCategory}
                </Text>
              </View>
              <Text style={[styles.bmiValue, { color: colors.orange }]}>
                {bmi}
              </Text>
            </View>
          )}

          {/* TARGET WEIGHT */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Target Weight (kg, optional)
            </Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.input,
                  borderColor: errors.targetWeightKg
                    ? colors.danger
                    : colors.border,
                },
              ]}
            >
              <Target size={19} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. 68"
                placeholderTextColor={colors.secondary}
                value={targetWeightKg}
                onChangeText={(v) => {
                  setTargetWeightKg(v.replace(/[^0-9.]/g, ""));
                  clearError("targetWeightKg");
                }}
                keyboardType="decimal-pad"
                editable={!isSaving}
              />
            </View>
            {!!errors.targetWeightKg && (
              <Text style={styles.errorText}>{errors.targetWeightKg}</Text>
            )}
          </View>

          {/* GOAL */}
          <Animated.View entering={FadeInUp.delay(120).duration(400)} style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Primary Goal *
            </Text>
            <View style={styles.grid}>
              {GOALS.map((item) => {
                const active = goal === item.value;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setGoal(item.value);
                      clearError("goal");
                    }}
                    style={[
                      styles.optionCard,
                      {
                        backgroundColor: active
                          ? colors.orange + "15"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.miniIcon,
                        {
                          backgroundColor: active
                            ? colors.orange + "22"
                            : colors.background,
                        },
                      ]}
                    >
                      <Icon
                        size={17}
                        color={active ? colors.orange : colors.secondary}
                        strokeWidth={2.2}
                      />
                    </View>
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={[styles.optionHint, { color: colors.secondary }]}>
                      {item.hint}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.goal && <Text style={styles.errorText}>{errors.goal}</Text>}
          </Animated.View>

          {/* ACTIVITY LEVEL */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Activity Level *
            </Text>
            <View style={styles.list}>
              {ACTIVITY_LEVELS.map((item) => {
                const active = activityLevel === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setActivityLevel(item.value);
                      clearError("activityLevel");
                    }}
                    style={[
                      styles.activityCard,
                      {
                        backgroundColor: active
                          ? colors.orange + "15"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Activity
                      size={19}
                      color={active ? colors.orange : colors.secondary}
                    />
                    <View style={styles.flex}>
                      <Text
                        style={[
                          styles.optionTitle,
                          { color: active ? colors.orange : colors.text },
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text style={[styles.optionHint, { color: colors.secondary }]}>
                        {item.hint}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.activityLevel && (
              <Text style={styles.errorText}>{errors.activityLevel}</Text>
            )}
          </View>

          {/* EXPERIENCE */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Workout Experience *
            </Text>
            <View style={styles.row}>
              {EXPERIENCE_LEVELS.map((item) => {
                const active = experience === item.value;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setExperience(item.value);
                      clearError("experience");
                    }}
                    style={[
                      styles.chip,
                      styles.iconChip,
                      {
                        backgroundColor: active
                          ? colors.orange + "18"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? colors.orange : colors.secondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.experience && (
              <Text style={styles.errorText}>{errors.experience}</Text>
            )}
          </View>

          {/* DAYS PER WEEK & MEALS */}
          <View style={styles.twoCol}>
            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Workout Days/Week *
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.daysPerWeek
                      ? colors.danger
                      : colors.border,
                  },
                ]}
              >
                <Dumbbell size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="1–7"
                  placeholderTextColor={colors.secondary}
                  value={daysPerWeek}
                  onChangeText={(v) => {
                    setDaysPerWeek(v.replace(/[^0-9]/g, "").slice(0, 1));
                    clearError("daysPerWeek");
                  }}
                  keyboardType="number-pad"
                  editable={!isSaving}
                />
              </View>
              {!!errors.daysPerWeek && (
                <Text style={styles.errorText}>{errors.daysPerWeek}</Text>
              )}
            </View>

            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Meals/Day (opt.)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.mealsPerDay
                      ? colors.danger
                      : colors.border,
                  },
                ]}
              >
                <Utensils size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="2–6"
                  placeholderTextColor={colors.secondary}
                  value={mealsPerDay}
                  onChangeText={(v) => {
                    setMealsPerDay(v.replace(/[^0-9]/g, "").slice(0, 1));
                    clearError("mealsPerDay");
                  }}
                  keyboardType="number-pad"
                  editable={!isSaving}
                />
              </View>
              {!!errors.mealsPerDay && (
                <Text style={styles.errorText}>{errors.mealsPerDay}</Text>
              )}
            </View>
          </View>

          {/* DIET PREFERENCE */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Diet Preference *
            </Text>
            <View style={styles.wrapRow}>
              {DIET_PREFERENCES.map((item) => {
                const active = dietPreference === item.value;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setDietPreference(item.value);
                      clearError("dietPreference");
                    }}
                    style={[
                      styles.wrapChip,
                      styles.iconChip,
                      {
                        backgroundColor: active
                          ? colors.orange + "18"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? colors.orange : colors.secondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.dietPreference && (
              <Text style={styles.errorText}>{errors.dietPreference}</Text>
            )}
          </View>

          {/* OPTIONAL: WORKOUT LOCATION */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Workout Location (optional)
            </Text>
            <View style={styles.row}>
              {WORKOUT_LOCATIONS.map((item) => {
                const active = workoutLocation === item.value;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() =>
                      setWorkoutLocation(active ? null : item.value)
                    }
                    style={[
                      styles.chip,
                      styles.iconChip,
                      {
                        backgroundColor: active
                          ? colors.orange + "18"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? colors.orange : colors.secondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* OPTIONAL: PREFERRED WORKOUT TIME */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Preferred Workout Time (optional)
            </Text>
            <View style={styles.wrapRow}>
              {WORKOUT_TIMES.map((item) => {
                const active = preferredWorkoutTime === item.value;
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() =>
                      setPreferredWorkoutTime(active ? null : item.value)
                    }
                    style={[
                      styles.wrapChip,
                      styles.iconChip,
                      {
                        backgroundColor: active
                          ? colors.orange + "18"
                          : colors.card,
                        borderColor: active ? colors.orange : colors.border,
                      },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? colors.orange : colors.secondary}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* OPTIONAL: WAKE & SLEEP TIME */}
          <View style={styles.twoCol}>
            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Wake Time (HH:MM)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.wakeTime ? colors.danger : colors.border,
                  },
                ]}
              >
                <Clock size={18} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="07:00"
                  placeholderTextColor={colors.secondary}
                  value={wakeTime}
                  onChangeText={(v) => {
                    setWakeTime(v);
                    clearError("wakeTime");
                  }}
                  maxLength={5}
                  editable={!isSaving}
                />
              </View>
              {!!errors.wakeTime && (
                <Text style={styles.errorText}>{errors.wakeTime}</Text>
              )}
            </View>

            <View style={[styles.field, styles.flex]}>
              <Text style={[styles.label, { color: colors.text }]}>
                Sleep Time (HH:MM)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.sleepTime ? colors.danger : colors.border,
                  },
                ]}
              >
                <Clock size={18} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="23:00"
                  placeholderTextColor={colors.secondary}
                  value={sleepTime}
                  onChangeText={(v) => {
                    setSleepTime(v);
                    clearError("sleepTime");
                  }}
                  maxLength={5}
                  editable={!isSaving}
                />
              </View>
              {!!errors.sleepTime && (
                <Text style={styles.errorText}>{errors.sleepTime}</Text>
              )}
            </View>
          </View>

          {/* OPTIONAL: EQUIPMENT, ALLERGIES, INJURIES */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Equipment (comma separated, optional)
            </Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.input, borderColor: colors.border },
              ]}
            >
              <Dumbbell size={18} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. dumbbells, resistance band"
                placeholderTextColor={colors.secondary}
                value={equipmentText}
                onChangeText={setEquipmentText}
                editable={!isSaving}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Allergies (comma separated, optional)
            </Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.input, borderColor: colors.border },
              ]}
            >
              <ShieldAlert size={18} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. peanuts, dairy"
                placeholderTextColor={colors.secondary}
                value={allergiesText}
                onChangeText={setAllergiesText}
                editable={!isSaving}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Injuries (comma separated, optional)
            </Text>
            <View
              style={[
                styles.inputBox,
                { backgroundColor: colors.input, borderColor: colors.border },
              ]}
            >
              <Bandage size={18} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="e.g. lower back, left knee"
                placeholderTextColor={colors.secondary}
                value={injuriesText}
                onChangeText={setInjuriesText}
                editable={!isSaving}
              />
            </View>
          </View>

          {/* SUBMIT */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSave}
            disabled={isSaving}
            style={styles.buttonWrapper}
          >
            <LinearGradient
              colors={["#FF8A3D", "#F4511E"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.submitButton}
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.submitText}>Save & Go to Dashboard</Text>
                  <ArrowRight size={20} color="#FFFFFF" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <AppAlert
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        actions={alertState.actions}
        onClose={() => setAlertState((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { justifyContent: "center", alignItems: "center" },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 120,
  },
  header: { marginBottom: 24 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 2,
    marginBottom: 8,
  },
  heading: { fontSize: 28, fontWeight: "800", letterSpacing: -0.6 },
  subHeading: { fontSize: 14, lineHeight: 21, marginTop: 8 },
  field: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  inputBox: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, height: "100%" },
  errorText: { color: "#E53935", fontSize: 12, marginTop: 5 },
  row: { flexDirection: "row", gap: 10 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  twoCol: { flexDirection: "row", gap: 12 },
  chip: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  wrapChip: {
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  iconChip: {
    flexDirection: "row",
    gap: 6,
  },
  miniIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  chipText: { fontSize: 13, fontWeight: "700" },
  bmiCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  bmiLabel: { fontSize: 11, fontWeight: "700" },
  bmiCategory: { fontSize: 15, fontWeight: "800", marginTop: 2 },
  bmiValue: { fontSize: 26, fontWeight: "900" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  optionCard: { width: "48%", borderRadius: 14, borderWidth: 1.2, padding: 13 },
  optionTitle: { fontSize: 13, fontWeight: "800" },
  optionHint: { fontSize: 11, marginTop: 3 },
  list: { gap: 9 },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1.2,
    padding: 13,
  },
  buttonWrapper: {
    marginTop: 10,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#F4511E",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
  },
  submitButton: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  submitText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
});
