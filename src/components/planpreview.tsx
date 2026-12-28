import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, X, Utensils, Dumbbell, ChevronDown, ChevronUp } from "lucide-react-native";
import { useTheme } from "@/constants/themecontext";
import { PressableScale, FadeIn } from "@/components/animated";
import { raised } from "@/utils/raised";
import type { PlanProposal, DietPlanData, WorkoutPlanData } from "@/services/coachservice";

type Props = {
  proposal: PlanProposal;
  expiresAt: string | null;
  onConfirm: () => void;
  onReject: () => void;
  busy?: boolean;
};

export function PlanPreview({ proposal, expiresAt, onConfirm, onReject, busy }: Props) {
  const { colors } = useTheme();
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  const [showDiet, setShowDiet] = useState(true);

  const isExpired = expiresAt ? new Date(expiresAt).getTime() <= Date.now() : false;

  return (
    <View style={[s.container, { backgroundColor: colors.card }, raised]}>
      <View style={s.header}>
        <Text style={[s.headerText, { color: colors.text }]}>Your 7-Day Plan Proposal</Text>
        {isExpired && <Text style={[s.expired, { color: colors.danger }]}>Expired</Text>}
      </View>

      <ScrollView style={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Diet section toggle */}
        <PressableScale
          onPress={() => setShowDiet(!showDiet)}
          style={[s.sectionToggle, { backgroundColor: colors.background }]}
        >
          <Utensils size={18} color={colors.orange} />
          <Text style={[s.sectionTitle, { color: colors.text }]}>Diet Plan</Text>
          {showDiet ? <ChevronUp size={18} color={colors.secondary} /> : <ChevronDown size={18} color={colors.secondary} />}
        </PressableScale>

        {showDiet && <DietPreview data={proposal.diet} expandedDay={expandedDay} onToggleDay={setExpandedDay} />}

        {/* Workout section */}
        <View style={s.divider} />
        <PressableScale
          onPress={() => setExpandedDay(null)}
          style={[s.sectionToggle, { backgroundColor: colors.background }]}
        >
          <Dumbbell size={18} color={colors.orange} />
          <Text style={[s.sectionTitle, { color: colors.text }]}>Workout Plan</Text>
        </PressableScale>

        <WorkoutPreview data={proposal.workout} />
      </ScrollView>

      {!isExpired && (
        <View style={s.actions}>
          <PressableScale
            onPress={onReject}
            disabled={busy}
            style={[s.actionBtn, { backgroundColor: colors.muted, opacity: busy ? 0.5 : 1 }]}
          >
            <X size={18} color={colors.text} />
            <Text style={[s.actionText, { color: colors.text }]}>Reject</Text>
          </PressableScale>
          <PressableScale
            onPress={onConfirm}
            disabled={busy}
            style={[s.actionBtn, { backgroundColor: colors.green, opacity: busy ? 0.5 : 1 }]}
          >
            <Check size={18} color="#FFF" />
            <Text style={[s.actionText, { color: "#FFF" }]}>Confirm & Save</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

function DietPreview({ data, expandedDay, onToggleDay }: { data: DietPlanData; expandedDay: string | null; onToggleDay: (d: string | null) => void }) {
  const { colors } = useTheme();

  return (
    <View style={s.section}>
      {data.days.map((day) => (
        <View key={day.day + (day.date ?? "")}>
          <PressableScale
            onPress={() => onToggleDay(expandedDay === day.day ? null : day.day)}
            style={[s.dayRow, { borderBottomColor: colors.muted }]}
          >
            <Text style={[s.dayLabel, { color: colors.text }]}>{day.day.toUpperCase()}</Text>
            <Text style={[s.dayCalories, { color: colors.secondary }]}>
              {day.totals?.calories ?? 0} kcal • {day.meals?.length ?? 0} meals
            </Text>
          </PressableScale>
          {expandedDay === day.day && day.meals && (
            <View style={[s.mealList, { backgroundColor: colors.background }]}>
              {day.meals.map((meal) => (
                <View key={meal.id} style={s.mealRow}>
                  <Text style={[s.mealSlot, { color: colors.orange }]}>{meal.slot}</Text>
                  <Text style={[s.mealTitle, { color: colors.text }]}>{meal.title}</Text>
                  <Text style={[s.mealCal, { color: colors.secondary }]}>
                    {meal.nutrition.calories} kcal • {meal.servings}x
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
      {data.warnings.length > 0 && (
        <View style={[s.warnings, { backgroundColor: colors.orange + "15" }]}>
          {data.warnings.map((w, i) => (
            <Text key={i} style={{ color: colors.text, fontSize: 11 }}>⚠ {w}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

function WorkoutPreview({ data }: { data: WorkoutPlanData }) {
  const { colors } = useTheme();

  return (
    <View style={s.section}>
      {data.days.map((day) => (
        <View key={day.day + (day.date ?? "")} style={[s.workoutDay, { borderBottomColor: colors.muted }]}>
          <View style={s.workoutHeader}>
            <Text style={[s.dayLabel, { color: colors.text }]}>{day.day.toUpperCase()}</Text>
            <Text style={[s.workoutType, { color: day.type === "rest" ? colors.secondary : colors.orange }]}>
              {day.type === "rest" ? "Rest" : day.type === "mobility" ? "Mobility" : day.focus}
            </Text>
          </View>
          {day.items.length > 0 && (
            <View style={s.exerciseList}>
              {day.items.slice(0, 3).map((item) => (
                <Text key={item.id} style={[s.exerciseItem, { color: colors.secondary }]} numberOfLines={1}>
                  • {item.name} {item.sets ? `${item.sets}×${item.reps ?? ""}` : item.durationMinutes ? `${item.durationMinutes}min` : ""}
                </Text>
              ))}
              {day.items.length > 3 && (
                <Text style={[s.exerciseItem, { color: colors.secondary, fontStyle: "italic" }]}>
                  +{day.items.length - 3} more...
                </Text>
              )}
            </View>
          )}
        </View>
      ))}
      {data.warnings.length > 0 && (
        <View style={[s.warnings, { backgroundColor: colors.orange + "15" }]}>
          {data.warnings.map((w, i) => (
            <Text key={i} style={{ color: colors.text, fontSize: 11 }}>⚠ {w}</Text>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { borderRadius: 18, marginVertical: 10, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, paddingBottom: 8 },
  headerText: { fontSize: 16, fontWeight: "800" },
  expired: { fontSize: 12, fontWeight: "700" },
  scroll: { maxHeight: 400 },
  sectionToggle: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12 },
  sectionTitle: { flex: 1, fontSize: 14, fontWeight: "700" },
  divider: { height: 1, backgroundColor: "#00000010", marginHorizontal: 12 },
  section: { paddingHorizontal: 12 },
  dayRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  dayLabel: { fontSize: 13, fontWeight: "700" },
  dayCalories: { fontSize: 12 },
  mealList: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, marginVertical: 4 },
  mealRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 3 },
  mealSlot: { fontSize: 10, fontWeight: "700", textTransform: "capitalize", width: 60 },
  mealTitle: { flex: 1, fontSize: 12 },
  mealCal: { fontSize: 10 },
  workoutDay: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  workoutHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  workoutType: { fontSize: 12, fontWeight: "600" },
  exerciseList: { marginTop: 4, paddingLeft: 8 },
  exerciseItem: { fontSize: 11, paddingVertical: 1 },
  warnings: { padding: 10, borderRadius: 10, marginTop: 8, gap: 4 },
  actions: { flexDirection: "row", gap: 10, padding: 14 },
  actionBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: 12 },
  actionText: { fontSize: 14, fontWeight: "700" },
});