import type { PoseFrame } from "@yosefsabag/mediapipe-pose";
import type { ExerciseAnalysis, ExerciseId } from "../types/analysis.types";
import type { SquatReferencePhase } from "../data/squatReference";
import { analyzeSquat } from "./squatAnalysis";

type ExerciseAnalyzer = (
  frame: PoseFrame,
  previousPhase?: SquatReferencePhase | "unknown",
) => ExerciseAnalysis;

const ANALYZERS: Record<ExerciseId, ExerciseAnalyzer> = {
  squat: analyzeSquat,
};

export function analyzeExercise(
  exercise: ExerciseId,
  frame: PoseFrame,
  previousPhase: SquatReferencePhase | "unknown" = "unknown",
) {
  return ANALYZERS[exercise](frame, previousPhase);
}
