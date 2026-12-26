import React, { useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Send, Sparkles, History, SquarePen, Pencil, Trash2, Check, X, Dumbbell, Utensils, HeartPulse } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { PressableScale } from "@/components/animated";
import { CoachService, Conversation, Message } from "@/services/coachservice";

const IDEAS = [
  { Icon: Dumbbell, text: "Plan a 20 minute workout" },
  { Icon: Utensils, text: "Suggest a high-protein dinner" },
  { Icon: HeartPulse, text: "How do I recover from sore legs?" },
];

export default function CoachScreen() {
  const { colors } = useTheme();
  const [chatId, setChatId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<Conversation[] | null>(null);
  const [editing, setEditing] = useState({ id: "", title: "" });
  const [removing, setRemoving] = useState("");
  const list = useRef<FlatList>(null);
  const atBottom = useRef(true);

  const attempt = async (action: () => Promise<void>) => {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (e: any) {
      setError(e.message);
    }
    setBusy(false);
  };

  const send = (value: string) => {
    const text = value.trim();
    if (!text || busy) return;
    const temp: Message = { id: `temp-${Date.now()}`, role: "user", content: text };
    atBottom.current = true;
    setMessages((old) => [...old, temp]);
    setInput("");
    attempt(async () => {
      try {
        const r = await CoachService.send(text, chatId);
        setChatId(r.conversationId);
        setMessages((old) => [...old, r.assistantMessage ?? { id: `a-${temp.id}`, role: "assistant", content: r.reply }]);
      } catch (e) {
        setMessages((old) => old.filter((m) => m.id !== temp.id));
        setInput(text); // keep the draft so it can be sent again
        throw e;
      }
    });
  };

  const openHistory = () => attempt(async () => setHistory(await CoachService.list()));
  const newChat = () => {
    setChatId(undefined);
    setMessages([]);
    setError("");
    setHistory(null);
  };
  const openChat = (id: string) => {
    newChat();
    setChatId(id);
    attempt(async () => setMessages(await CoachService.messages(id)));
  };
  const saveTitle = () =>
    attempt(async () => {
      const title = editing.title.trim().slice(0, 100);
      if (title) await CoachService.rename(editing.id, title);
      setEditing({ id: "", title: "" });
      setHistory(await CoachService.list());
    });
  const archive = (id: string) =>
    attempt(async () => {
      await CoachService.archive(id);
      if (id === chatId) {
        setChatId(undefined);
        setMessages([]);
      }
      setHistory(await CoachService.list());
    });

  const clean = (t: string) => t.replace(/\*\*/g, "").replace(/^#+\s*/gm, "").replace(/^\s*[*-]\s+/gm, "• ");
  const iconButton = (label: string, Icon: typeof Send, onPress: () => void) => (
    <PressableScale accessibilityLabel={label} onPress={onPress} style={[s.icon, { backgroundColor: colors.card }]}>
      <Icon size={19} color={colors.orange} />
    </PressableScale>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={s.header}>
        <Sparkles size={24} color={colors.orange} />
        <Text style={[s.title, { color: colors.text }]}>Coach AI</Text>
        {iconButton("History", History, openHistory)}
        {iconButton("New chat", SquarePen, newChat)}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          keyboardShouldPersistTaps="handled"
          onScroll={({ nativeEvent: n }) => (atBottom.current = n.contentOffset.y + n.layoutMeasurement.height > n.contentSize.height - 80)}
          onContentSizeChange={() => atBottom.current && list.current?.scrollToEnd()}
          ListEmptyComponent={
            busy ? null : (
              <View style={{ gap: 10 }}>
                {IDEAS.map(({ Icon, text }) => (
                  <PressableScale key={text} onPress={() => send(text)} style={[s.idea, { backgroundColor: colors.card }]}>
                    <Icon size={20} color={colors.orange} />
                    <Text style={{ color: colors.text, fontWeight: "600" }}>{text}</Text>
                  </PressableScale>
                ))}
              </View>
            )
          }
          renderItem={({ item }) => {
            if (item.role === "tool") return null;
            const mine = item.role === "user";
            return (
              <View style={[s.bubble, { alignSelf: mine ? "flex-end" : "flex-start", backgroundColor: mine ? colors.orange : colors.card }]}>
                <Text selectable style={{ color: mine ? "#FFF" : colors.text, lineHeight: 21 }}>{mine ? item.content : clean(item.content)}</Text>
              </View>
            );
          }}
          ListFooterComponent={busy ? <ActivityIndicator color={colors.orange} style={{ margin: 12 }} /> : null}
        />

        {error ? <Text style={[s.error, { color: colors.danger }]}>⚠ {error}</Text> : null}
        <View style={s.inputRow}>
          <TextInput value={input} onChangeText={setInput} multiline maxLength={8000} placeholder="Message your coach" placeholderTextColor={colors.secondary} style={[s.input, { backgroundColor: colors.card, color: colors.text }]} />
          <PressableScale accessibilityLabel="Send" disabled={busy || !input.trim()} onPress={() => send(input)} style={[s.send, { backgroundColor: colors.orange, opacity: busy || !input.trim() ? 0.5 : 1 }]}>
            <Send size={19} color="#FFF" />
          </PressableScale>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={history !== null} animationType="slide" onRequestClose={() => setHistory(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={s.header}>
            <Text style={[s.title, { color: colors.text }]}>Chat history</Text>
            {iconButton("Close", X, () => setHistory(null))}
          </View>
          {error ? <Text style={[s.error, { color: colors.danger }]}>⚠ {error}</Text> : null}
          <FlatList
            data={history ?? []}
            keyExtractor={(c) => c.id}
            contentContainerStyle={{ padding: 16, gap: 10 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={{ color: colors.secondary, textAlign: "center" }}>No conversations yet</Text>}
            renderItem={({ item }) => (
              <PressableScale onPress={() => openChat(item.id)} style={[s.idea, { backgroundColor: colors.card }]}>
                <View style={{ flex: 1 }}>
                  {editing.id === item.id ? (
                    <TextInput autoFocus value={editing.title} maxLength={100} onChangeText={(title) => setEditing({ id: item.id, title })} onSubmitEditing={saveTitle} style={{ color: colors.text, padding: 0 }} />
                  ) : (
                    <Text numberOfLines={1} style={{ color: colors.text, fontWeight: "700" }}>{item.title}</Text>
                  )}
                  {item.updated_at ? <Text style={{ color: colors.secondary, fontSize: 11 }}>{new Date(item.updated_at).toLocaleDateString()}</Text> : null}
                </View>
                {editing.id === item.id
                  ? iconButton("Save title", Check, saveTitle)
                  : iconButton("Rename", Pencil, () => setEditing({ id: item.id, title: item.title }))}
                {removing === item.id ? (
                  <PressableScale onPress={() => archive(item.id)}>
                    <Text style={{ color: colors.danger, fontWeight: "800" }}>Archive?</Text>
                  </PressableScale>
                ) : (
                  iconButton("Archive", Trash2, () => setRemoving(item.id))
                )}
              </PressableScale>
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  title: { flex: 1, fontSize: 22, fontWeight: "900" },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  idea: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  bubble: { maxWidth: "85%", padding: 13, borderRadius: 18 },
  error: { paddingHorizontal: 16, fontSize: 12 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, padding: 12 },
  input: { flex: 1, maxHeight: 120, minHeight: 46, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 12 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});