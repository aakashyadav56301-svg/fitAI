import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { TriangleAlert } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { PressableScale } from "@/components/animated";

export function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return (
    <PressableScale disabled={disabled} onPress={onPress} style={[s.button, { backgroundColor: colors.orange, opacity: disabled ? 0.5 : 1 }]}>
      <Text style={s.label}>{label}</Text>
    </PressableScale>
  );
}

export function Warnings({ list }: { list?: any[] }) {
  const { colors } = useTheme();
  return (
    <>
      {list?.map((w, i) => (
        <View key={i} style={[s.warning, { backgroundColor: colors.orange + "20" }]}>
          <TriangleAlert size={16} color={colors.orange} />
          <Text style={{ flex: 1, color: colors.text, fontSize: 12 }}>{typeof w === "string" ? w : w.message}</Text>
        </View>
      ))}
    </>
  );
}

const s = StyleSheet.create({
  button: { padding: 13, borderRadius: 14, alignItems: "center", marginVertical: 6 },
  label: { color: "#FFF", fontWeight: "800" },
  warning: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 14, marginBottom: 8 },
});