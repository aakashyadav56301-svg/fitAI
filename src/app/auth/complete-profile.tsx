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
import {
  User,
  Ruler,
  Scale,
  Target,
  Activity,
  ArrowRight,
  Calendar,
} from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";

import { useTheme } from "@/constants/themecontext";
import {
  profileStorage,
  type Gender,
  type FitnessGoal,
  type ActivityLevel,
} from "@/utils/profilestorage";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const GOALS: { value: FitnessGoal; label: string; hint: string }[] = [
  { value: "lose_weight", label: "Lose Weight", hint: "Burn fat sustainably" },
  { value: "build_muscle", label: "Build Muscle", hint: "Gain strength & size" },
  { value: "stay_fit", label: "Stay Fit", hint: "Maintain overall health" },
  {
    value: "improve_endurance",
    label: "Endurance",
    hint: "Boost stamina & cardio",
  },
];

const ACTIVITY_LEVELS: {
  value: ActivityLevel;
  label: string;
  hint: string;
}[] = [
  { value: "sedentary", label: "Sedentary", hint: "Little or no exercise" },
  {
    value: "lightly_active",
    label: "Lightly Active",
    hint: "1–3 workouts per week",
  },
  {
    value: "moderately_active",
    label: "Moderately Active",
    hint: "3–5 workouts per week",
  },
  {
    value: "very_active",
    label: "Very Active",
    hint: "6–7 intense workouts/week",
  },
];

export default function CompleteProfileScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{
    email?: string;
    name?: string;
  }>();

  const [email, setEmail] = useState(
    typeof params.email === "string" ? params.email : ""
  );
  const [name, setName] = useState(
    typeof params.name === "string" ? params.name : ""
  );
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [targetWeightKg, setTargetWeightKg] = useState("");
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal | null>(null);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadExisting = async () => {
      const resolvedEmail =
        (typeof params.email === "string" && params.email) ||
        (await profileStorage.getActiveEmail()) ||
        "";

      if (!resolvedEmail) return;
      setEmail(resolvedEmail);

      const saved = await profileStorage.getProfile(resolvedEmail);
      if (!saved) return;

      if (saved.name && !params.name) setName(saved.name);
      if (saved.age) setAge(String(saved.age));
      if (saved.gender) setGender(saved.gender);
      if (saved.heightCm) setHeightCm(String(saved.heightCm));
      if (saved.weightKg) setWeightKg(String(saved.weightKg));
      if (saved.targetWeightKg)
        setTargetWeightKg(String(saved.targetWeightKg));
      if (saved.fitnessGoal) setFitnessGoal(saved.fitnessGoal);
      if (saved.activityLevel) setActivityLevel(saved.activityLevel);
    };

    loadExisting();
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
    parsedWeight >= 25 &&
    parsedWeight <= 300
      ? Number((parsedWeight / Math.pow(parsedHeight / 100, 2)).toFixed(1))
      : null;

  const bmiCategory =
    bmi === null
      ? ""
      : bmi < 18.5
        ? "Underweight"
        : bmi < 25
          ? "Normal weight"
          : bmi < 30
            ? "Overweight"
            : "Obese";

  const validate = () => {
    const next: Record<string, string> = {};

    const cleanName = name.trim();
    const ageNum = Number(age);
    const heightNum = Number(heightCm);
    const weightNum = Number(weightKg);
    const targetNum = targetWeightKg.trim()
      ? Number(targetWeightKg)
      : weightNum;

    if (!cleanName || cleanName.length < 2) {
      next.name = "Please enter your full name.";
    }

    if (!age || !Number.isFinite(ageNum) || ageNum < 13 || ageNum > 100) {
      next.age = "Enter a valid age (13–100).";
    }

    if (!gender) {
      next.gender = "Please select your gender.";
    }

    if (
      !heightCm ||
      !Number.isFinite(heightNum) ||
      heightNum < 100 ||
      heightNum > 250
    ) {
      next.heightCm = "Enter height in cm (100–250).";
    }

    if (
      !weightKg ||
      !Number.isFinite(weightNum) ||
      weightNum < 25 ||
      weightNum > 300
    ) {
      next.weightKg = "Enter weight in kg (25–300).";
    }

    if (
      targetWeightKg.trim() &&
      (!Number.isFinite(targetNum) || targetNum < 25 || targetNum > 300)
    ) {
      next.targetWeightKg = "Enter a valid target weight (25–300 kg).";
    }

    if (!fitnessGoal) {
      next.fitnessGoal = "Please choose your primary fitness goal.";
    }

    if (!activityLevel) {
      next.activityLevel = "Please select your activity level.";
    }

    setErrors(next);

    return {
      isValid: Object.keys(next).length === 0,
      cleanName,
      ageNum,
      heightNum,
      weightNum,
      targetNum,
    };
  };

  const handleSave = async () => {
    if (isSaving) return;

    const { isValid, cleanName, ageNum, heightNum, weightNum, targetNum } =
      validate();
    if (!isValid || !gender || !fitnessGoal || !activityLevel) return;

    try {
      setIsSaving(true);

      await profileStorage.saveProfile({
        email: email || "default@fittrack.local",
        name: cleanName,
        age: Math.round(ageNum),
        gender,
        heightCm: heightNum,
        weightKg: weightNum,
        targetWeightKg: targetNum,
        fitnessGoal,
        activityLevel,
        completedAt: new Date().toISOString(),
      });

      router.replace("/tabs/home");
    } finally {
      setIsSaving(false);
    }
  };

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
          <View style={styles.header}>
            <Text style={[styles.badge, { color: colors.orange }]}>
              PERSONALIZE FITTRACK
            </Text>
            <Text style={[styles.heading, { color: colors.text }]}>
              Complete Your Profile
            </Text>
            <Text style={[styles.subHeading, { color: colors.secondary }]}>
              Tell us about your body and goals so FitAI can tailor your
              workouts, diet, and posture insights.
            </Text>
          </View>

          {/* FULL NAME */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Full Name
            </Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.input,
                  borderColor: errors.name ? colors.danger : colors.border,
                },
              ]}
            >
              <User size={19} color={colors.secondary} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Your name"
                placeholderTextColor={colors.secondary}
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  clearError("name");
                }}
                autoCapitalize="words"
                editable={!isSaving}
              />
            </View>
            {!!errors.name && (
              <Text style={styles.errorText}>{errors.name}</Text>
            )}
          </View>

          {/* AGE */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Age (years)
            </Text>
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

          {/* GENDER */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>Gender</Text>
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
                Height (cm)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.heightCm
                      ? colors.danger
                      : colors.border,
                  },
                ]}
              >
                <Ruler size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="170"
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
                Weight (kg)
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.input,
                    borderColor: errors.weightKg
                      ? colors.danger
                      : colors.border,
                  },
                ]}
              >
                <Scale size={19} color={colors.secondary} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="70"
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

          {/* LIVE BMI PREVIEW */}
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
                placeholder="e.g. 65"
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

          {/* FITNESS GOAL */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Primary Fitness Goal
            </Text>
            <View style={styles.grid}>
              {GOALS.map((item) => {
                const active = fitnessGoal === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    activeOpacity={0.8}
                    onPress={() => {
                      setFitnessGoal(item.value);
                      clearError("fitnessGoal");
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
                    <Text
                      style={[
                        styles.optionTitle,
                        { color: active ? colors.orange : colors.text },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[styles.optionHint, { color: colors.secondary }]}
                    >
                      {item.hint}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!errors.fitnessGoal && (
              <Text style={styles.errorText}>{errors.fitnessGoal}</Text>
            )}
          </View>

          {/* ACTIVITY LEVEL */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              Activity Level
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
                      <Text
                        style={[styles.optionHint, { color: colors.secondary }]}
                      >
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
                  <Text style={styles.submitText}>
                    Save & Go to Dashboard
                  </Text>
                  <ArrowRight size={20} color="#FFFFFF" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 120,
  },
  header: {
    marginBottom: 24,
  },
  badge: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 2,
    marginBottom: 8,
  },
  heading: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  subHeading: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  field: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 8,
  },
  inputBox: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14,
    height: "100%",
  },
  errorText: {
    color: "#E53935",
    fontSize: 12,
    marginTop: 5,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  twoCol: {
    flexDirection: "row",
    gap: 12,
  },
  chip: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.2,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  bmiCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 18,
  },
  bmiLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  bmiCategory: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: 2,
  },
  bmiValue: {
    fontSize: 26,
    fontWeight: "900",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionCard: {
    width: "48%",
    borderRadius: 14,
    borderWidth: 1.2,
    padding: 13,
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  optionHint: {
    fontSize: 11,
    marginTop: 3,
  },
  list: {
    gap: 9,
  },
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
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
});
