import { useCallback, useRef, useState } from "react";
import type { PoseFrame } from "@yosefsabag/mediapipe-pose";
import type { ExerciseAnalysis } from "../types/analysis.types";
import { analyzeExercise } from "../services/poseAnalysis";

interface UseSquatAnalysisOptions {
  enabled: boolean;
  uiUpdateIntervalMs?: number;
}

const EMPTY_ANALYSIS: ExerciseAnalysis = {
  exercise: "squat",
  status: "insufficient-data",
  phase: "unknown",
  metrics: null,
  feedback: ["Stand back so your full body is in view."],
  confidence: 0,
};

export function useSquatAnalysis({ enabled, uiUpdateIntervalMs = 100 }: UseSquatAnalysisOptions) {
  const phaseRef = useRef<ExerciseAnalysis["phase"]>("unknown");
  const lastUiUpdateAt = useRef(0);
  const [analysis, setAnalysis] = useState(EMPTY_ANALYSIS);

  const onPoseFrame = useCallback((frame: PoseFrame): ExerciseAnalysis | null => {
    if (!enabled) return null;
    const next = analyzeExercise("squat", frame, phaseRef.current);
    if (next.phase !== "unknown") phaseRef.current = next.phase;

    const now = Date.now();
    if (now - lastUiUpdateAt.current >= uiUpdateIntervalMs) {
      lastUiUpdateAt.current = now;
      setAnalysis(next);
    }
    return next;
  }, [enabled, uiUpdateIntervalMs]);

  const reset = useCallback(() => {
    phaseRef.current = "unknown";
    lastUiUpdateAt.current = 0;
    setAnalysis(EMPTY_ANALYSIS);
  }, []);

  return { analysis, onPoseFrame, reset };
}
