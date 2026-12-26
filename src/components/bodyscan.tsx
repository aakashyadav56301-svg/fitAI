import React, { useCallback, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { useFocusEffect } from "expo-router";

const CYAN = "#22D3EE";

// [x, y, radiusX, radiusY] on the left half; the right half is mirrored
type Spot = [number, number, number, number];
const FRONT: Record<string, Spot> = {
  neck: [95, 66, 5, 10], shoulders: [67, 90, 12, 13], chest: [85, 102, 15, 12], biceps: [55, 126, 8, 19],
  forearms: [46, 176, 7, 23], abdominals: [93, 148, 8, 27], abductors: [74, 212, 7, 18],
  adductors: [94, 232, 6, 24], quadriceps: [83, 245, 10, 37],
};
const BACK: Record<string, Spot> = {
  neck: [95, 66, 5, 10], traps: [88, 84, 14, 10], shoulders: [67, 90, 12, 13], triceps: [55, 126, 8, 21],
  forearms: [46, 176, 7, 23], "middle back": [90, 112, 10, 17], lats: [82, 134, 11, 23],
  "lower back": [93, 168, 8, 18], glutes: [88, 208, 13, 15], hamstrings: [85, 256, 10, 33], calves: [83, 322, 9, 27],
};

export function BodyScan({ muscles = [] }: { muscles?: string[] }) {
  const [angle, setAngle] = useState(0);
  const dragging = useRef(false);
  const startAngle = useRef(0);
  const current = useRef(0);
  current.current = angle;

  // Spin slowly while the screen is open
  useFocusEffect(
    useCallback(() => {
      const timer = setInterval(() => !dragging.current && setAngle((a) => a + 2), 50);
      return () => clearInterval(timer);
    }, [])
  );

  // Swipe sideways to rotate by hand
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        dragging.current = true;
        startAngle.current = current.current;
      },
      onPanResponderMove: (_, g) => setAngle(startAngle.current + g.dx),
      onPanResponderRelease: () => (dragging.current = false),
      onPanResponderTerminate: () => (dragging.current = false),
    })
  ).current;

  const cos = Math.cos((angle * Math.PI) / 180);
  const isFront = cos >= 0;
  const map = isFront ? FRONT : BACK;
  const active = muscles.map((m) => m.toLowerCase());
  const glow = 0.75 + 0.25 * Math.sin(angle / 8);

  return (
    <View style={s.card} {...pan.panHandlers}>
      <Text style={s.side}>{isFront ? "FRONT" : "BACK"} • swipe to rotate</Text>

      <View style={{ width: 200, height: 400 }}>
        {/* Spinning platform */}
        <Svg width={200} height={400} style={StyleSheet.absoluteFill}>
          {[[92, 20, "14 6", 1], [72, 15, "40 10", -1.5], [50, 10, "4 5", 2]].map(([rx, ry, dash, speed]) => (
            <Ellipse key={String(rx)} cx={100} cy={376} rx={Number(rx)} ry={Number(ry)} fill="none"
              stroke={CYAN} strokeWidth={2} strokeDasharray={String(dash)} strokeDashoffset={angle * Number(speed)} />
          ))}
        </Svg>

        {/* Body: narrows as it turns side-on */}
        <View style={{ transform: [{ scaleX: Math.max(Math.abs(cos), 0.3) }] }}>
          <Svg width={200} height={400}>
            <G fill="#0E7490" stroke="#0E7490" strokeLinecap="round" strokeLinejoin="round">
              <Circle cx={100} cy={36} r={22} />
              <Rect x={90} y={52} width={20} height={26} />
              <Path d="M66 80 Q100 70 134 80 L123 150 L126 208 Q100 224 74 208 L77 150 Z" />
              <Path d="M66 92 L53 146 L43 205 M134 92 L147 146 L157 205" strokeWidth={19} fill="none" />
              <Path d="M86 210 L83 285 L82 370 M114 210 L117 285 L118 370" strokeWidth={25} fill="none" />
            </G>
            <Path d="M100 80 V205" stroke={CYAN} strokeOpacity={0.4} />

            {Object.entries(map)
              .filter(([name]) => active.includes(name))
              .map(([name, [x, y, rx, ry]]) => (
                <G key={name} opacity={glow}>
                  {[x, 200 - x].map((cx, i) => (
                    <G key={i}>
                      <Ellipse cx={cx} cy={y} rx={rx + 4} ry={ry + 4} fill="#FF7A1A" opacity={0.35} />
                      <Ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="#FF7A1A" />
                    </G>
                  ))}
                </G>
              ))}
          </Svg>
        </View>
      </View>

      <Text style={s.label}>{muscles.length ? muscles.join(" • ") : "No muscle data"}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#03080F", borderRadius: 22, alignItems: "center", paddingVertical: 14, marginBottom: 12, elevation: 8 },
  side: { color: CYAN, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: 8 },
  label: { color: "#FF9A4D", fontWeight: "800", textTransform: "capitalize", marginTop: 8, paddingHorizontal: 12, textAlign: "center" },
});