import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { WorkoutSessionStatus } from "../hooks/useWorkoutSession";

interface WorkoutControlsProps {
  status: WorkoutSessionStatus;
  elapsedSeconds: number;
  reps: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
}

const formatDuration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
};

export function WorkoutControls({ status, elapsedSeconds, reps, onStart, onPause, onResume, onEnd }: WorkoutControlsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.value}>{reps}</Text>
          <Text style={styles.label}>REPS</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.value}>{formatDuration(elapsedSeconds)}</Text>
          <Text style={styles.label}>TIME</Text>
        </View>
      </View>
      {status === "idle" && <ControlButton label="Start workout" tone="primary" onPress={onStart} />}
      {status === "running" && (
        <View style={styles.row}>
          <ControlButton label="Pause" tone="secondary" onPress={onPause} />
          <ControlButton label="End workout" tone="danger" onPress={onEnd} />
        </View>
      )}
      {status === "paused" && (
        <View style={styles.row}>
          <ControlButton label="Resume" tone="primary" onPress={onResume} />
          <ControlButton label="End workout" tone="danger" onPress={onEnd} />
        </View>
      )}
      {status === "completed" && <Text style={styles.completed}>Workout completed</Text>}
    </View>
  );
}

function ControlButton({ label, tone, onPress }: { label: string; tone: "primary" | "secondary" | "danger"; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, tone === "primary" ? styles.primary : tone === "danger" ? styles.danger : styles.secondary]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: "#171D24", borderRadius: 18, padding: 12, marginTop: 12 },
  stats: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, marginBottom: 10 },
  stat: { minWidth: 64, alignItems: "center" },
  value: { color: "#FFFFFF", fontSize: 20, fontWeight: "900" },
  label: { color: "#AAB4C0", fontSize: 9, fontWeight: "800", letterSpacing: 1, marginTop: 2 },
  divider: { width: 1, height: 30, backgroundColor: "#3A424D" },
  row: { flexDirection: "row", gap: 8 },
  button: { flex: 1, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: "#F08436" },
  secondary: { backgroundColor: "#39434E" },
  danger: { backgroundColor: "#A94242" },
  buttonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  completed: { color: "#65D69B", textAlign: "center", fontSize: 12, fontWeight: "800", padding: 8 },
});
