import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTheme } from "@/constants/themecontext";
import { imageUri } from "@/components/catelog";
import { CatalogService, Exercise, Food, Nutrition, Recipe } from "@/services/catalogservices";

const macros = (n: Nutrition) => `${n.calories} kcal • P ${n.proteinG} g • C ${n.carbsG} g • F ${n.fatG} g`;

export default function Details() {
  const { type, id } = useLocalSearchParams<{ type: "exercise" | "food" | "recipe"; id: string }>();
  const { colors } = useTheme();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    CatalogService[type](id).then(setData).catch((e) => setError(e.message));
  }, [type, id]);

  if (error) return <Text style={{ padding: 24, color: colors.text }}>{error}</Text>;
  if (!data) return <ActivityIndicator color="#F07820" style={{ flex: 1 }} />;

  const e = data as Exercise, f = data as Food, r = data as Recipe;
  const image = type === "exercise" ? e.images?.[0] : r.imageUrl;
  let info = "";
  let sections: [string, string[]][] = [];

  if (type === "exercise") {
    info = `${e.level} • ${e.primaryMuscles.join(", ")}`;
    sections = [["Instructions", e.instructions ?? []]];
  } else if (type === "recipe") {
    info = macros(r.nutritionPerServing);
    sections = [
      ["Ingredients", (r.ingredients ?? []).map((i) => `${i.food.name}: ${i.grams} g`)],
      ["Steps", r.steps ?? []],
    ];
  } else {
    info = f.per100g ? `Per 100 g: ${macros(f.per100g)}` : "";
    sections = [["Servings", (f.servings ?? []).map((v) => `${v.label}: ${v.grams} g`)]];
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 20, gap: 10 }}>
      {image ? <Image source={{ uri: imageUri(image) }} style={{ height: 220, borderRadius: 16 }} /> : null}
      <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text }}>{type === "recipe" ? r.title : data.name}</Text>
      <Text style={{ color: "#F07820", fontWeight: "600" }}>{info}</Text>
      {sections.map(([title, lines]) => (
        <React.Fragment key={title}>
          <Text style={{ fontSize: 18, fontWeight: "700", marginTop: 10, color: colors.text }}>{title}</Text>
          {lines.map((line, i) => <Text key={i} style={{ lineHeight: 22, color: colors.text }}>{`${i + 1}. ${line}`}</Text>)}
        </React.Fragment>
      ))}
    </ScrollView>
  );
}