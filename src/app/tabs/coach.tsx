import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Send, Sparkles, Dumbbell, Utensils, HeartPulse } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { FadeIn, PressableScale } from "@/components/animated";

const IDEAS = [
  { Icon: Dumbbell, text: "Plan a 20 minute workout" },
  { Icon: Utensils, text: "Suggest a high-protein dinner" },
  { Icon: HeartPulse, text: "How do I recover from sore legs?" },
];

export default function CoachScreen() {
  const { colors } = useTheme();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ text: string; mine: boolean }[]>([]);
  const scroll = useRef<ScrollView>(null);

  const send = (text: string) => {
    if (!text.trim()) return;
    // Replace this placeholder reply with your Coach AI API call
    setMessages((old) => [...old, { text: text.trim(), mine: true }, { text: "Coach AI isn’t connected yet.", mine: false }]);
    setInput("");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          ref={scroll}
          onContentSizeChange={() => scroll.current?.scrollToEnd()}
          contentContainerStyle={s.content}
          keyboardShouldPersistTaps="handled"
        >
          <FadeIn style={s.header}>
            <Sparkles size={34} color={colors.orange} />
            <Text style={[s.title, { color: colors.text }]}>Coach AI</Text>
            <Text style={{ color: colors.secondary }}>Ask about training, food or recovery.</Text>
          </FadeIn>

          {messages.length === 0 &&
            IDEAS.map(({ Icon, text }, i) => (
              <FadeIn key={text} delay={150 * (i + 1)}>
                <PressableScale onPress={() => send(text)} style={[s.idea, { backgroundColor: colors.card }]}>
                  <Icon size={20} color={colors.orange} />
                  <Text style={{ color: colors.text, fontWeight: "600" }}>{text}</Text>
                </PressableScale>
              </FadeIn>
            ))}

          {messages.map((m, i) => (
            <FadeIn key={i} style={{ alignSelf: m.mine ? "flex-end" : "flex-start", maxWidth: "80%" }}>
              <View style={[s.bubble, { backgroundColor: m.mine ? colors.orange : colors.card }]}>
                <Text style={{ color: m.mine ? "#FFFFFF" : colors.text }}>{m.text}</Text>
              </View>
            </FadeIn>
          ))}
        </ScrollView>

        <View style={s.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => send(input)}
            placeholder="Message your coach"
            placeholderTextColor={colors.secondary}
            style={[s.input, { backgroundColor: colors.card, color: colors.text }]}
          />
          <PressableScale onPress={() => send(input)} accessibilityLabel="Send" style={[s.send, { backgroundColor: colors.orange }]}>
            <Send size={19} color="#FFFFFF" />
          </PressableScale>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 10 },
  header: { alignItems: "center", gap: 6, marginVertical: 24 },
  title: { fontSize: 29, fontWeight: "900" },
  idea: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 18 },
  bubble: { padding: 13, borderRadius: 18 },
  inputRow: { flexDirection: "row", gap: 10, padding: 14 },
  input: { flex: 1, borderRadius: 22, paddingHorizontal: 18, height: 46 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});