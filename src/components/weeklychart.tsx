import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { ChartColumn, Flame } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { raised } from "@/utils/raised";

export type DayCalories = { label: string; calories: number };

export function WeeklyChart({ data, goal }: { data: DayCalories[]; goal: number }) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState(6);
  const grow = useRef(new Animated.Value(0)).current;
  const max = Math.max(goal, ...data.map((d) => d.calories));

  useEffect(() => {
    grow.setValue(0);
    Animated.spring(grow, { toValue: 1, friction: 7, useNativeDriver: false }).start();
  }, [data, grow]);

  const day = data[selected];

  return (
    <View style={[s.card, raised, { backgroundColor: colors.card }]}>
      <View style={s.row}>
        <ChartColumn color={colors.orange} size={23} />
        <Text style={[s.title, { color: colors.text }]}>Weekly Calories</Text>
        <Flame color={colors.orange} size={18} />
        <Text style={{ color: colors.text, fontWeight: "800" }}>{day?.calories ?? 0} kcal</Text>
      </View>
      <View style={s.chart}>
        {data.map((d, i) => (
          <Pressable key={i} onPress={() => setSelected(i)} style={s.column}>
            <Animated.View
              style={{
                width: 18,
                borderRadius: 9,
                backgroundColor: i === selected ? colors.orange : colors.orange + "55",
                height: grow.interpolate({ inputRange: [0, 1], outputRange: [4, 4 + (d.calories / max) * 60] }),
              }}
            />
            <Text style={{ color: i === selected ? colors.orange : colors.secondary, fontSize: 11, marginTop: 6 }}>{d.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { padding: 14, borderRadius: 20, marginBottom: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: "800" },
  chart: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 90, marginVertical: 8 },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" },
});