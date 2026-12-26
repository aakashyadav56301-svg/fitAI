import React, { useCallback, useRef } from "react";
import { Alert, Animated, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Bell, ScanFace, UserRound, Sunrise, Sun, Moon } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { FadeIn, PressableScale } from "@/components/animated";
import { raised } from "@/utils/raised";

export function HomeHeader({ name, pending }: { name: string; pending: number }) {
  const { colors } = useTheme();
  const wave = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;

  const hour = new Date().getHours();
  const [greeting, Icon] =
    hour < 12 ? (["Good morning", Sunrise] as const)
      : hour < 17 ? (["Good afternoon", Sun] as const)
        : (["Good evening", Moon] as const);

  // Wave the hand (and ring the bell) each time Home opens
  useFocusEffect(
    useCallback(() => {
      const swing = (value: Animated.Value) =>
        Animated.sequence(
          [1, -1, 1, -1, 0].map((toValue) => Animated.timing(value, { toValue, duration: 180, useNativeDriver: true }))
        );
      wave.setValue(0);
      ring.setValue(0);
      swing(wave).start();
      if (pending > 0) swing(ring).start();
    }, [wave, ring, pending])
  );

  const rotate = (v: Animated.Value) => v.interpolate({ inputRange: [-1, 1], outputRange: ["-20deg", "20deg"] });
  const button = [s.button, raised, { backgroundColor: colors.card }];

  return (
    <View style={s.row}>
      <FadeIn>
        <PressableScale accessibilityLabel="Profile" onPress={() => router.push("/tabs/profile")}>
          <LinearGradient colors={["#FFA45C", "#E8620F"]} style={s.avatar}>
            {name === "Athlete" ? <UserRound color="#FFF" size={24} /> : <Text style={s.initial}>{name[0].toUpperCase()}</Text>}
          </LinearGradient>
        </PressableScale>
      </FadeIn>

      <View style={{ flex: 1 }}>
        <FadeIn delay={100} style={s.line}>
          <Icon size={14} color={colors.orange} />
          <Text style={[s.greeting, { color: colors.secondary }]}>{greeting}</Text>
        </FadeIn>
        <FadeIn delay={220} style={s.line}>
          <Text numberOfLines={1} style={[s.name, { color: colors.text }]}>{name}</Text>
          <Animated.Text style={[s.hand, { transform: [{ rotate: rotate(wave) }] }]}>👋</Animated.Text>
        </FadeIn>
      </View>

      <PressableScale accessibilityLabel="Posture check" onPress={() => router.push("/tabs/posture")} style={button}>
        <ScanFace size={21} color={colors.orange} />
      </PressableScale>

      <PressableScale
        accessibilityLabel="Notifications"
        onPress={() => router.push("/notifications")}
        style={button}
      >
        <Animated.View style={{ transform: [{ rotate: rotate(ring) }] }}>
          <Bell size={21} color={colors.orange} />
        </Animated.View>
        {pending > 0 && <View style={[s.dot, { borderColor: colors.card }]} />}
      </PressableScale>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 18 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  initial: { color: "#FFF", fontSize: 20, fontWeight: "900" },
  greeting: { fontSize: 12, fontWeight: "700" },
  name: { flexShrink: 1, fontSize: 22, fontWeight: "900" },
  hand: { fontSize: 20 },
  button: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 9, right: 10, width: 10, height: 10, borderRadius: 5, borderWidth: 2, backgroundColor: "#E5484D" },
});