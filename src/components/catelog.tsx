import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useTheme } from "@/constants/themecontext";
import { ApiError, BASE_URL, Params } from "@/services/apiclient";
import { Page } from "@/services/catalogservices";

export const imageUri = (u: string) => (u.startsWith("http") ? u : `${BASE_URL}${u}`);

export function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.chips}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={[s.chip, { backgroundColor: value === o ? colors.orange : colors.card }]}>
          <Text style={[s.chipText, { color: value === o ? "#FFF" : colors.text }]}>{o}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function Search({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { colors } = useTheme();
  return <TextInput value={value} onChangeText={onChange} placeholder="Search" placeholderTextColor={colors.secondary} style={[s.search, { backgroundColor: colors.card, color: colors.text }]} />;
}

export function CatalogList<T extends { id: string }>({ fetcher, params, type, render, header }: {
  fetcher: (p: Params) => Promise<Page<T>>;
  params: Params;
  type: "exercise" | "food" | "recipe";
  render: (item: T) => { title: string; subtitle: string; image?: string | null; action?: React.ReactNode };
  header?: React.ReactElement;
}) {
  const { colors } = useTheme();
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | Error | null>(null);
  const request = useRef(0);
  const busy = useRef(false);
  const key = JSON.stringify(params);

  const load = useCallback(async (offset: number) => {
    const id = ++request.current;
    busy.current = true;
    setLoading(true);
    setError(null);
    try {
      const page = await fetcher({ ...JSON.parse(key), limit: 20, offset });
      if (id !== request.current) return; // ignore outdated responses
      setItems((old) => (offset ? [...old, ...page.items] : page.items));
      setTotal(page.total);
    } catch (e) {
      if (id === request.current) setError(e as Error);
    }
    if (id === request.current) {
      busy.current = false;
      setLoading(false);
    }
  }, [fetcher, key]);

  useEffect(() => {
    setItems([]);
    const t = setTimeout(() => load(0), 350); // debounce typing
    return () => {
      clearTimeout(t);
      request.current++;
    };
  }, [load]);

  const needsProfile = error instanceof ApiError && error.code === "ONBOARDING_REQUIRED";

  return (
    <FlatList
      data={items}
      ListHeaderComponent={header}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(i) => i.id}
      contentContainerStyle={s.list}
      onEndReached={() => !busy.current && !error && items.length < total && load(items.length)}
      onEndReachedThreshold={0.4}
      renderItem={({ item }) => {
        const row = render(item);
        return (
          <Pressable style={[s.card, { backgroundColor: colors.card }]} onPress={() => router.push({ pathname: "/details/id", params: { type, id: item.id } })}>
            {row.image ? <Image source={{ uri: imageUri(row.image) }} style={s.thumb} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={[s.title, { color: colors.text }]}>{row.title}</Text>
              <Text style={[s.sub, { color: colors.secondary }]}>{row.subtitle}</Text>
            </View>
            {row.action}
          </Pressable>
        );
      }}
      ListEmptyComponent={!loading && !error ? <Text style={s.message}>No results. Try another filter.</Text> : null}
      ListFooterComponent={
        loading ? <ActivityIndicator color="#F07820" style={{ margin: 20 }} /> : error ? (
          <Pressable onPress={() => (needsProfile ? router.push("/auth/complete-profile") : load(items.length))}>
            <Text style={s.message}>
              {needsProfile ? "Complete your profile to see recommendations. Tap here." : `${error.message}. Tap to retry.`}
            </Text>
          </Pressable>
        ) : null
      }
    />
  );
}

const s = StyleSheet.create({
  chips: { paddingVertical: 8, gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 22 },
  chipText: { fontWeight: "700", textTransform: "capitalize" },
  search: { marginVertical: 6, padding: 12, borderRadius: 14 },
  list: { padding: 20, paddingBottom: 35 },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, marginBottom: 11 },
  thumb: { width: 58, height: 58, borderRadius: 16 },
  title: { fontSize: 13, fontWeight: "800" },
  sub: { marginTop: 5, fontSize: 11 },
  message: { textAlign: "center", color: "#888", margin: 20 },
});