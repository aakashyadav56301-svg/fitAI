import React, { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { House, Utensils, Sparkles, Dumbbell, UserRound } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

const TABS = [
  { name: "home", title: "Home", Icon: House },
  { name: "diet", title: "Diet", Icon: Utensils },
  { name: "coach", title: "Coach AI", Icon: Sparkles },
  { name: "workout", title: "Workouts", Icon: Dumbbell },
  { name: "profile", title: "Profile", Icon: UserRound },
];

function CoachIcon({ focused }: { focused: boolean }) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={{ width: 62, height: 62, marginTop: -34, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={{
          position: "absolute", width: 62, height: 62, borderRadius: 31, backgroundColor: colors.orange,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
        }}
      />
      <LinearGradient
        colors={["#FFA45C", "#E8620F"]}
        style={{
          width: 62, height: 62, borderRadius: 31, borderWidth: focused ? 5 : 4, borderColor: colors.card,
          alignItems: "center", justifyContent: "center",
        }}
      >
        <Sparkles size={28} color="#FFFFFF" />
      </LinearGradient>
    </View>
  );
}

function TabIcon({ Icon, focused, color }: { Icon: typeof House; focused: boolean; color: string }) {
  const { colors } = useTheme();
  const value = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(value, { toValue: focused ? 1 : 0, friction: 4, useNativeDriver: true }).start();
  }, [focused, value]);

  return (
    <Animated.View
      style={{
        width: 44, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center",
        backgroundColor: focused ? colors.orange : "transparent",
        transform: [
          { translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
          { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
        ],
      }}
    >
      <Icon size={20} color={focused ? "#FFFFFF" : color} />
    </Animated.View>
  );
}

export default function TabLayout() {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: "shift",
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.secondary,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          height: 70 + bottom,
          paddingTop: 10,
          elevation: 24,
          shadowColor: "#000",
          shadowOpacity: 0.18,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -6 },
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "700", marginTop: 2 },
      }}
    >
      {TABS.map(({ name, title, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            ...(name === "coach" && {
              tabBarLabelStyle: { fontSize: 11, fontWeight: "900", color: colors.orange, marginTop: 2 },
            }),
            tabBarIcon: ({ focused, color }) =>
              name === "coach" ? (
                <CoachIcon focused={focused} />
              ) : (
                <TabIcon Icon={Icon} focused={focused} color={String(color)} />
              ),
          }}
        />
      ))}
      <Tabs.Screen name="posture" options={{ href: null }} />
    </Tabs>
  );
}