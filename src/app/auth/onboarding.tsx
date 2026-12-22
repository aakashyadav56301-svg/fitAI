
import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Activity, Dumbbell, ScanFace, ArrowRight, ArrowLeft,
} from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

const { width } = Dimensions.get("window");
const ONBOARDING_KEY = "@fittrack_onboarding_completed";

const slides = [
  {
    title: "Your Fitness Journey Starts Here",
    description:
      "Discover a smarter way to manage your fitness, monitor your progress and reach your personal goals.",
    icon: Activity,
    label: "YOUR JOURNEY",
  },
  {
    title: "Train Smarter, Eat Better",
    description:
      "Build workout routines, manage your daily nutrition and create healthier habits that last.",
    icon: Dumbbell,
    label: "SMARTER FITNESS",
  },
  {
    title: "Perfect Your Posture",
    description:
      "Explore AI-powered posture analysis to help you understand and improve your exercise form.",
    icon: ScanFace,
    label: "AI FITNESS",
  },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);

  const slide = slides[current];
  const Icon = slide.icon;
  const isLast = current === slides.length - 1;

  const finish = async () => {
    if (loading) return;
    setLoading(true);

    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, "true");
    } catch {
      // Continue to authentication even if local storage fails.
    }

    router.replace("/auth/login");
  };

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <View style={s.top}>
        <Text style={[s.brand, { color: colors.orange }]}>FITTRACK.</Text>
        <TouchableOpacity onPress={finish}>
          <Text style={[s.skip, { color: colors.secondary }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={s.main}>
        <LinearGradient
          colors={[colors.orange, colors.orangeLight]}
          style={s.illustration}
        >
          <View style={s.decorOne} />
          <View style={s.decorTwo} />
          <View style={s.iconCircle}>
            <Icon size={78} color="#FFFFFF" strokeWidth={1.7} />
          </View>
          <Text style={s.illustrationLabel}>{slide.label}</Text>
        </LinearGradient>

        <View style={s.textArea}>
          <Text style={[s.counter, { color: colors.orange }]}>
            0{current + 1} / 0{slides.length}
          </Text>
          <Text style={[s.title, { color: colors.text }]}>
            {slide.title}
          </Text>
          <Text style={[s.description, { color: colors.secondary }]}>
            {slide.description}
          </Text>
        </View>

        <View style={s.pagination}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                s.dot,
                {
                  width: current === i ? 28 : 8,
                  backgroundColor: current === i ? colors.orange : colors.border,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={s.bottom}>
        {current > 0 ? (
          <TouchableOpacity
            onPress={() => setCurrent((old) => old - 1)}
            style={[s.backButton, { borderColor: colors.border }]}
          >
            <ArrowLeft color={colors.text} size={21} />
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          disabled={loading}
          onPress={() => isLast ? finish() : setCurrent((old) => old + 1)}
          style={[s.nextButton, { backgroundColor: colors.orange }]}
        >
          <Text style={s.nextText}>
            {isLast ? "Get Started" : "Continue"}
          </Text>
          <ArrowRight color="#FFFFFF" size={20} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 23 },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
  },
  brand: { fontSize: 19, fontWeight: "900", letterSpacing: 2 },
  skip: { fontSize: 13, fontWeight: "700" },
  main: { flex: 1, justifyContent: "center" },
  illustration: {
    width: "100%",
    height: width * 0.9,
    maxHeight: 360,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  decorOne: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1,
    borderColor: "#FFFFFF40",
    top: -85,
    left: -60,
  },
  decorTwo: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
    borderColor: "#FFFFFF40",
    bottom: -75,
    right: -45,
  },
  iconCircle: {
    height: 145,
    width: 145,
    borderRadius: 48,
    backgroundColor: "#FFFFFF25",
    alignItems: "center",
    justifyContent: "center",
  },
  illustrationLabel: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 3,
    marginTop: 24,
  },
  textArea: { marginTop: 34 },
  counter: { fontSize: 11, fontWeight: "900", letterSpacing: 2 },
  title: { fontSize: 30, fontWeight: "900", lineHeight: 38, marginTop: 12 },
  description: { fontSize: 14, lineHeight: 23, marginTop: 12 },
  pagination: { flexDirection: "row", gap: 7, marginTop: 25 },
  dot: { height: 7, borderRadius: 5 },
  bottom: { flexDirection: "row", gap: 12, paddingBottom: 20 },
  backButton: {
    height: 55, width: 55, borderWidth: 1, borderRadius: 17,
    justifyContent: "center", alignItems: "center",
  },
  nextButton: {
    flex: 1, height: 55, borderRadius: 17, flexDirection: "row",
    justifyContent: "center", alignItems: "center", gap: 12,
  },
  nextText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
