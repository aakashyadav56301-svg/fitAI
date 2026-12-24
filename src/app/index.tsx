import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Activity, Zap, Dumbbell, HeartPulse, Flame, Timer } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthService } from "@/services/authservices";
import { tokenStorage } from "@/utils/tokenstorage";
import { profileStorage } from "@/utils/profilestorage";

const ONBOARDING_KEY = "@fittrack_onboarding_completed";
const BAR_WIDTH = 180;
const MESSAGES = ["Warming up", "Loading your workouts", "Almost ready"];

const FLOATING = [
  { Icon: Dumbbell, size: 34, pos: { top: "14%", left: "12%" } },
  { Icon: HeartPulse, size: 30, pos: { top: "20%", right: "13%" } },
  { Icon: Flame, size: 28, pos: { bottom: "26%", left: "16%" } },
  { Icon: Timer, size: 30, pos: { bottom: "30%", right: "14%" } },
] as const;

export default function SplashScreen() {
  const [step, setStep] = useState(0);

  const intro = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const screen = useRef(new Animated.Value(1)).current;

  // Animations
  useEffect(() => {
    const native = { useNativeDriver: true };

    Animated.stagger(250, [
      Animated.spring(intro, { toValue: 1, friction: 5, ...native }),
      Animated.timing(text, { toValue: 1, duration: 600, ...native }),
    ]).start();

    Animated.timing(progress, { toValue: 0.9, duration: 2200, ...native }).start();

    const loops = [
      Animated.loop(
        Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), ...native })
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(float, { toValue: 1, duration: 1400, ...native }),
          Animated.timing(float, { toValue: 0, duration: 1400, ...native }),
        ])
      ),
      Animated.loop(
        Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, ...native })
      ),
    ];
    loops.forEach((l) => l.start());

    const timer = setInterval(
      () => setStep((s) => Math.min(s + 1, MESSAGES.length - 1)),
      750
    );

    return () => {
      loops.forEach((l) => l.stop());
      clearInterval(timer);
    };
  }, []);

  // Routing
  useEffect(() => {
    let active = true;

    const startApp = async () => {
      const startedAt = Date.now();
      let completed = false;
      let targetRoute:
        | "/tabs/home"
        | "/auth/complete-profile"
        | "/auth/login"
        | "/auth/onboarding" = "/auth/onboarding";
      let routeParams: { email?: string } | undefined;

      try {
        completed = (await AsyncStorage.getItem(ONBOARDING_KEY)) === "true";
        targetRoute = completed ? "/auth/login" : "/auth/onboarding";

        const session = await tokenStorage.getSession();
        if (session) {
          const me = await AuthService.getMe();
          await profileStorage.setActiveEmail(me.email);

          if (me.onboardingCompleted) {
            targetRoute = "/tabs/home";
          } else {
            targetRoute = "/auth/complete-profile";
            routeParams = { email: me.email };
          }
        }
      } catch (error) {
        console.log("Startup routing error:", error);
      }

      // Show the splash for at least 2.2s in total
      const wait = Math.max(0, 2200 - (Date.now() - startedAt));
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (!active) return;

      // Fill the bar, fade out, then navigate
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(screen, { toValue: 0, duration: 350, useNativeDriver: true }),
      ]).start(() => {
        if (!active) return;
        if (routeParams) {
          router.replace({ pathname: targetRoute, params: routeParams });
        } else {
          router.replace(targetRoute);
        }
      });
    };

    startApp();
    return () => {
      active = false;
    };
  }, []);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  const lift = float.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.root, { opacity: screen }]}>
        <LinearGradient colors={["#FF974A", "#F07820", "#B9480B"]} style={styles.container}>
          {FLOATING.map(({ Icon, size, pos }, i) => (
            <Animated.View
              key={i}
              style={[
                styles.floating,
                pos,
                {
                  opacity: text,
                  transform: [{ translateY: i % 2 ? Animated.multiply(lift, -1) : lift }],
                },
              ]}
            >
              <Icon size={size} color="#FFFFFF" />
            </Animated.View>
          ))}

          <View style={styles.logoArea}>
            <Animated.View
              style={[
                styles.pulse,
                {
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
                },
              ]}
            />
            <Animated.View style={[styles.ring, { transform: [{ rotate }] }]} />
            <Animated.View style={[styles.logo, { transform: [{ scale: intro }] }]}>
              <Activity size={55} color="#F07820" strokeWidth={2.5} />
              <View style={styles.zap}>
                <Zap size={21} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            </Animated.View>
          </View>

          <Animated.View
            style={{
              alignItems: "center",
              opacity: text,
              transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
            }}
          >
            <Text style={styles.title}>FITTRACK</Text>
            <Text style={styles.subtitle}>Your fitness. Your journey.</Text>
          </Animated.View>

          <View style={styles.bottom}>
            <View style={styles.loader}>
              <Animated.View
                style={[
                  styles.loaderFill,
                  {
                    transform: [
                      { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-BAR_WIDTH, 0] }) },
                    ],
                  },
                ]}
              />
            </View>
            <Text style={styles.loading}>{MESSAGES[step]}…</Text>
          </View>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#B9480B" },
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  floating: { position: "absolute", padding: 14, borderRadius: 40, backgroundColor: "#FFFFFF22" },
  logoArea: { width: 160, height: 160, justifyContent: "center", alignItems: "center", marginBottom: 24 },
  pulse: { position: "absolute", width: 130, height: 130, borderRadius: 65, backgroundColor: "#FFFFFF" },
  ring: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 3,
    borderColor: "#FFFFFF30",
    borderTopColor: "#FFFFFF",
  },
  logo: {
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  zap: { position: "absolute", bottom: 18, right: 17, backgroundColor: "#F07820", borderRadius: 12, padding: 4 },
  title: { fontSize: 38, color: "#FFFFFF", fontWeight: "900", fontStyle: "italic", letterSpacing: 4 },
  subtitle: { color: "#FFFFFFDD", fontSize: 14, marginTop: 8, fontWeight: "600" },
  bottom: { position: "absolute", bottom: 65, alignItems: "center" },
  loader: { width: BAR_WIDTH, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF40", overflow: "hidden" },
  loaderFill: { width: BAR_WIDTH, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
  loading: { color: "#FFFFFFDD", fontSize: 12, fontWeight: "600", marginTop: 12 },
});