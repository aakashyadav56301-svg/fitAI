import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Flame, Beef, Wheat, Droplets, Clock3, Utensils, Dumbbell, Circle, CircleCheck, PlayCircle } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { FadeIn, PressableScale } from "@/components/animated";
import { imageUri } from "@/components/catelog";
import { CatalogService } from "@/services/catalogservices";
import { raised } from "@/utils/raised";

export default function Details() {
  const { type, id } = useLocalSearchParams<{ type: "exercise" | "food" | "recipe"; id: string }>();
  const { colors } = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(0);
  const [serving, setServing] = useState(-1); // -1 means 100 g
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    CatalogService[type](id).then(setData).catch((e) => setError(e.message));
  }, [type, id]);

  const back = (
    <PressableScale accessibilityLabel="Back" onPress={() => router.back()} style={[s.back, raised, { top: top + 10, backgroundColor: colors.card }]}>
      <ArrowLeft color={colors.text} size={22} />
    </PressableScale>
  );

  if (!data) {
    return (
      <View style={[s.center, { backgroundColor: colors.background }]}>
        <Stack.Screen options={{ headerShown: false }} />
        {error ? <Text style={{ color: colors.text }}>{error}</Text> : <ActivityIndicator color={colors.orange} size="large" />}
        {back}
      </View>
    );
  }

  const image: string | undefined = type === "exercise" ? data.images?.[0] : data.imageUrl;
  const card = [s.card, raised, { backgroundColor: colors.card }];

  // Nutrition: per serving for recipes, scaled by the chosen serving for foods
  const grams = data.servings?.[serving]?.grams ?? 100;
  const base = type === "recipe" ? data.nutritionPerServing : data.per100g;
  const scale = type === "food" ? grams / 100 : 1;
  const macros = base
    ? [
        { Icon: Flame, color: colors.orange, value: base.calories, unit: "", label: "kcal" },
        { Icon: Beef, color: "#E5534B", value: base.proteinG, unit: "g", label: "Protein" },
        { Icon: Wheat, color: "#3299E0", value: base.carbsG, unit: "g", label: "Carbs" },
        { Icon: Droplets, color: colors.green, value: base.fatG, unit: "g", label: "Fat" },
      ]
    : [];

  const text = (x: any): string => (typeof x === "string" ? x : x?.text ?? x?.instruction ?? "");
  const lists =
    type === "recipe"
      ? [
          { title: "Ingredients", rows: (data.ingredients ?? []).map((i: any) => `${i.food?.name ?? "Ingredient"}  •  ${i.grams} g`) },
          { title: "Steps", rows: (data.steps ?? []).map(text) },
        ]
      : type === "exercise"
        ? [{ title: "Instructions", rows: (data.instructions ?? []).map(text) }]
        : [];

    const rawTags: any[] =
    type === "recipe"
      ? [data.mealType, `${(data.prepMinutes ?? 0) + (data.cookMinutes ?? 0)} min`]
      : type === "exercise"
        ? [data.level, data.equipment, ...(data.primaryMuscles ?? [])]
        : [data.category];

  const tags = rawTags
    .map((t) => (typeof t === "object" ? t?.name ?? "" : String(t ?? "")))
    .filter(Boolean);

  const pill = (label: string, active: boolean, onPress: () => void) => (
    <PressableScale key={label} onPress={onPress} style={[s.pill, { backgroundColor: active ? colors.orange : colors.card }]}>
      <Text style={{ color: active ? "#FFF" : colors.text, fontWeight: "700", fontSize: 12 }}>{label}</Text>
    </PressableScale>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingBottom: bottom + 24 }} showsVerticalScrollIndicator={false}>
        {image ? (
          <Image source={{ uri: imageUri(image) }} style={s.hero} />
        ) : (
          <LinearGradient colors={["#FF974A", "#D95C13"]} style={[s.center, s.hero]}>
            {type === "exercise" ? <Dumbbell color="#FFF" size={70} /> : <Utensils color="#FFF" size={70} />}
          </LinearGradient>
        )}

        <View style={s.body}>
          <FadeIn style={card}>
            <Text style={[s.title, { color: colors.text }]}>{data.title ?? data.name}</Text>
            {data.description ? <Text style={{ color: colors.secondary, marginTop: 6 }}>{data.description}</Text> : null}
            <View style={s.wrap}>
              {tags.filter(Boolean).map((t) => (
                <View key={t} style={[s.tag, { backgroundColor: colors.orange + "20" }]}>
                  {t.endsWith(" min") && <Clock3 color={colors.orange} size={12} />}
                  <Text style={{ color: colors.orange, fontSize: 11, fontWeight: "700", textTransform: "capitalize" }}>{t}</Text>
                </View>
              ))}
            </View>
          </FadeIn>

          {(type === "exercise" || type === "recipe") && (
            <FadeIn delay={100}>
              <PressableScale
                accessibilityLabel="Watch on YouTube"
                onPress={() => {
                  const query =
                    type === "exercise"
                      ? `${data.name ?? data.title} exercise tutorial`
                      : `${data.title} cooking recipe`;
                  const url =
                    data.videoUrl ||
                    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
                  Linking.openURL(url);
                }}
                style={[card, s.videoRow, { backgroundColor: colors.card }]}
              >
                <PlayCircle color={colors.orange} size={28} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "800", fontSize: 14 }}>
                    {data.videoUrl ? "Watch tutorial on YouTube" : "Find tutorial on YouTube"}
                  </Text>
                  <Text style={{ color: colors.secondary, fontSize: 11, marginTop: 2 }}>
                    {data.videoUrl
                      ? "Opens the demo video for this exercise"
                      : `Searches YouTube for “${type === "exercise" ? data.name ?? data.title : data.title}”`}
                  </Text>
                </View>
              </PressableScale>
            </FadeIn>
          )}

          {type === "food" && data.servings?.length ? (
            <FadeIn delay={80} style={s.wrap}>
              {pill("100 g", serving === -1, () => setServing(-1))}
              {data.servings.map((v: any, i: number) => pill(`${v.label ?? v.name} (${v.grams} g)`, serving === i, () => setServing(i)))}
            </FadeIn>
          ) : null}

          {macros.length > 0 && (
            <FadeIn delay={140} style={s.macros}>
              {macros.map(({ Icon, color, value, unit, label }) => (
                <View key={label} style={[card, s.macro]}>
                  <Icon color={color} size={20} />
                  <Text style={{ color: colors.text, fontWeight: "900", fontSize: 15 }}>{Math.round((value ?? 0) * scale)}{unit}</Text>
                  <Text style={{ color: colors.secondary, fontSize: 10 }}>{label}</Text>
                </View>
              ))}
            </FadeIn>
          )}

          {lists.length > 1 && <View style={s.wrap}>{lists.map((l, i) => pill(l.title, tab === i, () => setTab(i)))}</View>}

          {lists[tab] && (
            <FadeIn key={tab} delay={80}>
              <Text style={[s.section, { color: colors.text }]}>
                {lists[tab].title} ({lists[tab].rows.length})
              </Text>
              {lists[tab].rows.map((row: string, i: number) => {
                const key = `${tab}-${i}`;
                const checked = done.includes(key);
                const Icon = checked ? CircleCheck : Circle;
                return (
                  <PressableScale
                    key={key}
                    onPress={() => setDone((old) => (checked ? old.filter((k) => k !== key) : [...old, key]))}
                    style={[card, s.row]}
                  >
                    <Icon color={checked ? colors.green : colors.orange} size={22} />
                    <Text style={{ flex: 1, lineHeight: 21, color: checked ? colors.secondary : colors.text, textDecorationLine: checked ? "line-through" : "none" }}>
                      {row}
                    </Text>
                  </PressableScale>
                );
              })}
            </FadeIn>
          )}
        </View>
      </ScrollView>
      {back}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  back: { position: "absolute", left: 16, width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  hero: { width: "100%", height: 260, flex: 0 },
  body: { padding: 16, marginTop: -40, gap: 12 },
  card: { padding: 14, borderRadius: 18 },
  title: { fontSize: 22, fontWeight: "900" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  tag: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  pill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20 },
  macros: { flexDirection: "row", gap: 8 },
  macro: { flex: 1, alignItems: "center", gap: 4, paddingHorizontal: 4 },
  section: { fontSize: 17, fontWeight: "800", marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 },
  videoRow: { flexDirection: "row", alignItems: "center", gap: 12 },
});