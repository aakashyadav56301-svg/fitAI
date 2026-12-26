import React, { useCallback, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { ArrowLeft, Bell, BellOff, Trash2 } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { FadeIn, PressableScale } from "@/components/animated";
import { AppNotification, getNotifications, saveNotifications } from "@/utils/notifications";
import { raised } from "@/utils/raised";

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const [list, setList] = useState<AppNotification[]>([]);

  useFocusEffect(
    useCallback(() => {
      getNotifications().then((saved) => {
        setList(saved); // unread items stay highlighted on this visit
        saveNotifications(saved.map((n) => ({ ...n, read: true })));
      });
    }, [])
  );

  const update = (next: AppNotification[]) => {
    setList(next);
    saveNotifications(next);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={s.header}>
        <PressableScale accessibilityLabel="Back" onPress={() => router.back()}>
          <ArrowLeft color={colors.text} size={24} />
        </PressableScale>
        <Text style={[s.heading, { color: colors.text }]}>Notifications</Text>
        {list.length > 0 && (
          <PressableScale onPress={() => update([])}>
            <Text style={{ color: colors.orange, fontWeight: "800" }}>Clear all</Text>
          </PressableScale>
        )}
      </View>
      <FlatList
        data={list}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <BellOff color={colors.secondary} size={40} />
            <Text style={{ color: colors.secondary }}>No notifications yet</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <FadeIn delay={Math.min(index, 6) * 60}>
            <View style={[s.card, raised, { backgroundColor: colors.card }]}>
              <View style={[s.icon, { backgroundColor: colors.orange + (item.read ? "15" : "35") }]}>
                <Bell color={colors.orange} size={19} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: item.read ? "600" : "900" }}>{item.title}</Text>
                {item.message ? <Text style={{ color: colors.secondary, fontSize: 12, marginTop: 3 }}>{item.message}</Text> : null}
                <Text style={{ color: colors.secondary, fontSize: 10, marginTop: 5 }}>{new Date(item.time).toLocaleString()}</Text>
              </View>
              <PressableScale accessibilityLabel="Delete" onPress={() => update(list.filter((n) => n.id !== item.id))}>
                <Trash2 color={colors.secondary} size={17} />
              </PressableScale>
            </View>
          </FadeIn>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  heading: { flex: 1, fontSize: 22, fontWeight: "900" },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, marginBottom: 10 },
  icon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", gap: 12, marginTop: 100 },
});