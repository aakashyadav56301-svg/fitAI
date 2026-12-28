import React, { useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, Modal, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { Send, Sparkles, History, SquarePen, Pencil, Trash2, Check, X, Dumbbell, Utensils, HeartPulse, Play, ImageOff } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { PressableScale } from "@/components/animated";
import { CoachService, Conversation, Message, ChatAction } from "@/services/coachservice";
import { PlanPreview } from "@/components/planpreview";

const IDEAS = [
  { Icon: Dumbbell, text: "Plan a 20 minute workout" },
  { Icon: Utensils, text: "Suggest a high-protein dinner" },
  { Icon: HeartPulse, text: "How do I recover from sore legs?" },
];

// ---- Rich message rendering: links, YouTube thumbnails, images ----

const URL_RE = /https?:\/\/[^\s)>"']+/g;
const YOUTUBE_RE = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{6,})/;

type Segment =
  | { kind: "text"; text: string }
  | { kind: "youtube"; url: string; id: string }
  | { kind: "image"; url: string }
  | { kind: "link"; url: string };

function parseSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const lines = content.split("\n");

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const video = /^(?:video|tutorial|recipe video):\s*(https?:\/\/\S+)/i.exec(trimmed);
    const image = /^(?:image|photo):\s*(https?:\/\/\S+)/i.exec(trimmed);

    if (video) {
      const url = video[1];
      const yt = YOUTUBE_RE.exec(url);
      segments.push(yt ? { kind: "youtube", url, id: yt[1] } : { kind: "link", url });
    } else if (image) {
      segments.push({ kind: "image", url: image[1] });
    } else {
      const matches = [...trimmed.matchAll(URL_RE)];
      if (!matches.length) {
        segments.push({ kind: "text", text: line });
      } else {
        let last = 0;
        for (const m of matches) {
          const before = trimmed.slice(last, m.index);
          if (before.trim()) segments.push({ kind: "text", text: before });
          segments.push({ kind: "link", url: m[0] });
          last = (m.index ?? 0) + m[0].length;
        }
        const after = trimmed.slice(last);
        if (after.trim()) segments.push({ kind: "text", text: after });
      }
    }

    if (i < lines.length - 1) segments.push({ kind: "text", text: "\n" });
  });

  return segments;
}

function MessageBody({ content, mine }: { content: string; mine: boolean }) {
  const { colors } = useTheme();
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const segments = parseSegments(content);
  const linkColor = mine ? "#FFE8D6" : "#3299E0";
  const markFailed = (url: string) => setFailed((f) => ({ ...f, [url]: true }));

  // Render segments in document order so each suggestion's media appears
  // directly under that suggestion's text.
  const nodes: React.ReactNode[] = [];
  let textBuffer: string[] = [];

  const flushText = (key: string) => {
    if (!textBuffer.length) return;
    const text = textBuffer.join("");
    textBuffer = [];
    nodes.push(
      <Text key={`t-${key}`} selectable style={{ color: mine ? "#FFF" : colors.text, lineHeight: 21 }}>
        {text}
      </Text>,
    );
  };

  segments.forEach((seg, i) => {
    if (seg.kind === "text") {
      textBuffer.push(seg.text);
      return;
    }
    flushText(`pre-${i}`);

    if (seg.kind === "link") {
      nodes.push(
        <Text
          key={`l-${i}`}
          onPress={() => Linking.openURL(seg.url)}
          style={{ color: linkColor, textDecorationLine: "underline" }}
        >
          {seg.url.length > 48 ? seg.url.slice(0, 48) + "…" : seg.url}
        </Text>,
      );
      return;
    }

    if (seg.kind === "youtube") {
      nodes.push(
        <PressableScale key={`yt-${i}`} onPress={() => Linking.openURL(seg.url)} style={[s.videoCard, { backgroundColor: mine ? "#00000030" : colors.muted }]}>
          {failed[seg.url] ? (
            <View style={[s.thumb, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }]}>
              <Play size={20} color={colors.orange} />
            </View>
          ) : (
            <Image
              source={{ uri: `https://img.youtube.com/vi/${seg.id}/mqdefault.jpg` }}
              style={s.thumb}
              contentFit="cover"
              transition={200}
              onError={() => markFailed(seg.url)}
            />
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: mine ? "#FFF" : colors.text, fontWeight: "700", fontSize: 12 }}>▶ Watch tutorial</Text>
            <Text numberOfLines={1} style={{ color: mine ? "#FFFFFFCC" : colors.secondary, fontSize: 11 }}>
              youtube.com
            </Text>
          </View>
          <Play size={18} color={mine ? "#FFF" : colors.orange} />
        </PressableScale>,
      );
      return;
    }

    // seg.kind === "image"
    nodes.push(
      failed[seg.url] ? (
        <View key={`imgf-${i}`} style={[s.chatImage, { backgroundColor: colors.muted, alignItems: "center", justifyContent: "center", gap: 6 }]}>
          <ImageOff size={22} color={colors.secondary} />
          <Text style={{ color: colors.secondary, fontSize: 11 }}>Photo unavailable</Text>
        </View>
      ) : (
        <Image
          key={`img-${i}`}
          source={{ uri: seg.url }}
          style={s.chatImage}
          contentFit="cover"
          transition={200}
          placeholderContentFit="cover"
          onError={() => markFailed(seg.url)}
        />
      ),
    );
  });

  flushText("end");

  return <View style={{ gap: 8 }}>{nodes}</View>;
}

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
  const [pendingAction, setPendingAction] = useState<ChatAction | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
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
        if (r.action) {
          setPendingAction(r.action);
        }
      } catch (e) {
        setMessages((old) => old.filter((m) => m.id !== temp.id));
        setInput(text); // keep the draft so it can be sent again
        throw e;
      }
    });
  };

  const confirmAction = () => {
    if (!pendingAction || actionBusy) return;
    setActionBusy(true);
    attempt(async () => {
      await CoachService.confirmAction(pendingAction.actionId);
      setPendingAction(null);
      // Add a confirmation message to the chat
      setMessages((old) => [...old, { id: `confirm-${Date.now()}`, role: "assistant", content: "Plan saved! Your 7-day diet and workout plan is now active." }]);
    }).finally(() => setActionBusy(false));
  };

  const rejectAction = () => {
    if (!pendingAction || actionBusy) return;
    setActionBusy(true);
    attempt(async () => {
      await CoachService.rejectAction(pendingAction.actionId);
      setPendingAction(null);
      setMessages((old) => [...old, { id: `reject-${Date.now()}`, role: "assistant", content: "Plan proposal discarded. Let me know if you'd like a different plan!" }]);
    }).finally(() => setActionBusy(false));
  };

  const openHistory = () => attempt(async () => setHistory(await CoachService.list()));
  const newChat = () => {
    setChatId(undefined);
    setMessages([]);
    setError("");
    setHistory(null);
    setPendingAction(null);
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
                <MessageBody content={mine ? item.content : clean(item.content)} mine={mine} />
              </View>
            );
          }}
          ListFooterComponent={
            <>
              {pendingAction && (
                <PlanPreview
                  proposal={pendingAction.proposal}
                  expiresAt={pendingAction.expiresAt}
                  onConfirm={confirmAction}
                  onReject={rejectAction}
                  busy={actionBusy}
                />
              )}
              {busy && <ActivityIndicator color={colors.orange} style={{ margin: 12 }} />}
            </>
          }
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
  videoCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 12 },
  thumb: { width: 84, height: 52, borderRadius: 8, backgroundColor: "#00000030" },
  chatImage: { width: "100%", height: 160, borderRadius: 12, backgroundColor: "#00000015" },
  error: { paddingHorizontal: 16, fontSize: 12 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, padding: 12 },
  input: { flex: 1, maxHeight: 120, minHeight: 46, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 12 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});