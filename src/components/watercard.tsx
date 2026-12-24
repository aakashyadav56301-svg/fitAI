import React, { useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle } from "react-native-svg";
import { Droplets, Sunrise, Sun, CloudSun, Moon, Check, Undo2, Plus, GlassWater } from "lucide-react-native";
import { PressableScale } from "@/components/animated";
import { raised } from "@/utils/raised";
import { HOURS, currentSlot, targetAt } from "@/utils/waterremainder";

const ICONS = [Sunrise, Sun, CloudSun, Moon];
const LABELS = ["9 AM", "12 PM", "4 PM", "8 PM"];
const R = 34;
const C = 2 * Math.PI * R;

export function WaterCard({ water, goal, weightKg, onAdd }: {
  water: number; goal: number; weightKg?: number; onAdd: (ml: number) => void;
}) {
  const last = useRef(250);
  const percent = Math.min(water / goal, 1);
  const slot = currentSlot();
  const pending = slot < 0 ? 0 : Math.max(0, targetAt(goal, slot) - water);
  const add = (ml: number) => {
    last.current = ml;
    onAdd(ml);
  };

  return (
    <View style={[s.shadow, raised]}>
      <LinearGradient colors={["#4FB3F6", "#2274C9"]} style={s.card}>
        <View style={s.row}>
          <View style={s.ring}>
            <Svg width={80} height={80} style={StyleSheet.absoluteFill}>
              <Circle cx={40} cy={40} r={R} stroke="#FFFFFF40" strokeWidth={8} fill="none" />
              <Circle cx={40} cy={40} r={R} stroke="#FFF" strokeWidth={8} fill="none" strokeLinecap="round"
                strokeDasharray={`${C} ${C}`} strokeDashoffset={C * (1 - percent)} rotation="-90" origin="40, 40" />
            </Svg>
            <Droplets color="#FFF" size={18} />
            <Text style={s.percent}>{Math.round(percent * 100)}%</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.amount}>{water} <Text style={s.small}>/ {goal} ml</Text></Text>
            <Text style={s.status}>{pending ? `${pending} ml pending` : "You’re on track"}</Text>
            <Text style={s.small}>{weightKg ? `Based on ${weightKg} kg` : "Add your weight in Profile"}</Text>
          </View>
        </View>

        {/* One glass = 250 ml. Tap an empty glass to log it. */}
        <View style={s.glasses}>
          {Array.from({ length: Math.ceil(goal / 250) }, (_, i) => {
            const full = water >= Math.min((i + 1) * 250, goal);
            return (
              <Pressable
                key={i}
                disabled={full}
                accessibilityLabel="Drink one glass"
                onPress={() => add(250)}
                style={[s.glass, full && s.done]}
              >
                <GlassWater size={20} color={full ? "#2274C9" : "#FFFFFF99"} />
              </Pressable>
            );
          })}
        </View>

        <View style={[s.row, { marginTop: 14, gap: 8 }]}>
          {HOURS.map((h, i) => {
            const done = water >= targetAt(goal, i);
            const Icon = done ? Check : ICONS[i];
            return (
              <View key={h} style={[s.slot, i === slot && s.current, done && s.done]}>
                <Icon size={18} color={done ? "#2274C9" : "#FFF"} />
                <Text style={[s.slotText, done && { color: "#2274C9" }]}>{LABELS[i]}</Text>
                <Text style={[s.slotText, done && { color: "#2274C9" }]}>{targetAt(goal, i)}</Text>
              </View>
            );
          })}
        </View>

        <View style={[s.row, { marginTop: 14, gap: 8 }]}>
          {[150, 250, 500].map((ml) => (
            <PressableScale key={ml} onPress={() => add(ml)} style={s.button}>
              <Plus size={14} color="#2274C9" />
              <Text style={s.buttonText}>{ml} ml</Text>
            </PressableScale>
          ))}
          <PressableScale accessibilityLabel="Undo" onPress={() => onAdd(-last.current)} style={s.undo}>
            <Undo2 size={17} color="#FFF" />
          </PressableScale>
        </View>
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  shadow: { borderRadius: 20, marginBottom: 14, backgroundColor: "#2274C9" },
  card: { borderRadius: 20, padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  ring: { width: 80, height: 80, alignItems: "center", justifyContent: "center" },
  percent: { color: "#FFF", fontSize: 13, fontWeight: "900" },
  amount: { color: "#FFF", fontSize: 22, fontWeight: "900" },
  small: { color: "#FFFFFFCC", fontSize: 11, fontWeight: "500" },
  status: { color: "#FFF", fontWeight: "700", marginVertical: 3 },
  slot: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 8, borderRadius: 14, backgroundColor: "#FFFFFF22", borderWidth: 1.5, borderColor: "transparent" },
  current: { borderColor: "#FFF" },
  glasses: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 14 },
  glass: { width: 34, height: 40, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF22" },
  done: { backgroundColor: "#FFF" },
  slotText: { color: "#FFF", fontSize: 10, fontWeight: "700" },
  button: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 10, borderRadius: 12, backgroundColor: "#FFF" },
  buttonText: { color: "#2274C9", fontSize: 12, fontWeight: "800" },
  undo: { padding: 10, borderRadius: 12, backgroundColor: "#FFFFFF30" },
});