
import React, { useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Camera, Image, Video, ScanFace, ShieldCheck, Activity, ChevronRight } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";

export default function PostureScreen() {
  const { colors } = useTheme();
  const [mode, setMode] = useState<"camera" | "photo" | "video">("camera");

  const options = [
    { id: "camera" as const, title: "Live Camera", desc: "Analyze your posture in real time", icon: Camera },
    { id: "photo" as const, title: "Analyze Photo", desc: "Check posture from an image", icon: Image },
    { id: "video" as const, title: "Analyze Video", desc: "Review your workout recording", icon: Video },
  ];

  return (
    <SafeAreaView style={[s.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Text style={[s.eyebrow, { color: colors.orange }]}>SMART FITNESS TECHNOLOGY</Text>
        <Text style={[s.heading, { color: colors.text }]}>AI Posture</Text>
        <Text style={[s.subtitle, { color: colors.secondary }]}>Train with better form. Move with confidence.</Text>

        <View style={[s.preview, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[s.previewCircle, { backgroundColor: colors.orange + "18" }]}>
            <ScanFace size={55} color={colors.orange} />
          </View>
          <Text style={[s.previewTitle, { color: colors.text }]}>Your AI Training Space</Text>
          <Text style={[s.previewDesc, { color: colors.secondary }]}>
            Your posture analysis preview will appear here when the camera and AI engine are connected.
          </Text>
          <View style={[s.status, { backgroundColor: colors.muted }]}>
            <View style={[s.dot, { backgroundColor: colors.orange }]} />
            <Text style={{ color: colors.secondary, fontSize: 10, fontWeight: "700" }}>CAMERA NOT CONNECTED YET</Text>
          </View>
        </View>

        <Text style={[s.section, { color: colors.text }]}>Choose Analysis Mode</Text>
        {options.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => setMode(item.id)}
              style={[
                s.option,
                { backgroundColor: colors.card, borderColor: active ? colors.orange : colors.border },
              ]}
            >
              <View style={[s.optionIcon, { backgroundColor: colors.orange + "18" }]}>
                <Icon color={colors.orange} size={23} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.optionTitle, { color: colors.text }]}>{item.title}</Text>
                <Text style={[s.optionDesc, { color: colors.secondary }]}>{item.desc}</Text>
              </View>
              <View style={[s.radio, { borderColor: active ? colors.orange : colors.secondary }]}>
                {active ? <View style={[s.radioInner, { backgroundColor: colors.orange }]} /> : null}
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={() => Alert.alert("Coming soon", "Camera and AI posture analysis will be connected in the next development phase.")}
          style={[s.startButton, { backgroundColor: colors.orange }]}
        >
          <Camera color="#FFFFFF" size={20} />
          <Text style={s.startText}>Start Analysis</Text>
        </TouchableOpacity>

        <View style={[s.info, { backgroundColor: colors.card }]}>
          <ShieldCheck color={colors.green} size={22} />
          <View style={{ flex: 1 }}>
            <Text style={[s.optionTitle, { color: colors.text }]}>Privacy-conscious analysis</Text>
            <Text style={[s.optionDesc, { color: colors.secondary }]}>
              We'll design posture processing to run on-device where supported.
            </Text>
          </View>
        </View>

        <View style={[s.tip, { backgroundColor: colors.orange + "12" }]}>
          <Activity color={colors.orange} size={20} />
          <Text style={[s.tipText, { color: colors.text }]}>
            Tip: Keep your full body visible and ensure good lighting for more reliable pose tracking.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 35 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 2 },
  heading: { fontSize: 29, fontWeight: "900", marginTop: 5 },
  subtitle: { fontSize: 13, marginTop: 5, marginBottom: 21 },
  preview: { borderRadius: 23, borderWidth: 1, padding: 24, alignItems: "center", marginBottom: 25, minHeight: 250, justifyContent: "center" },
  previewCircle: { height: 105, width: 105, borderRadius: 53, alignItems: "center", justifyContent: "center", marginBottom: 17 },
  previewTitle: { fontSize: 17, fontWeight: "800" },
  previewDesc: { fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 8 },
  status: { flexDirection: "row", alignItems: "center", gap: 7, padding: 9, borderRadius: 12, marginTop: 16 },
  dot: { height: 7, width: 7, borderRadius: 4 },
  section: { fontSize: 18, fontWeight: "800", marginBottom: 13 },
  option: { flexDirection: "row", alignItems: "center", padding: 13, borderRadius: 17, borderWidth: 1.5, marginBottom: 10, gap: 12 },
  optionIcon: { height: 45, width: 45, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  optionTitle: { fontSize: 13, fontWeight: "800" },
  optionDesc: { fontSize: 10, marginTop: 5, lineHeight: 15 },
  radio: { height: 20, width: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  radioInner: { height: 10, width: 10, borderRadius: 5 },
  startButton: { height: 52, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 10 },
  startText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  info: { flexDirection: "row", gap: 12, padding: 15, borderRadius: 16, marginTop: 20 },
  tip: { flexDirection: "row", gap: 10, padding: 15, borderRadius: 15, marginTop: 12, alignItems: "center" },
  tipText: { flex: 1, fontSize: 11, lineHeight: 17 },
});
