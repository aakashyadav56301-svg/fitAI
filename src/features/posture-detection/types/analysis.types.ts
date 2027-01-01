import type { SquatReferencePhase } from "../data/squatReference";

export type ExerciseId = "squat";
export type AnalysisStatus = "insufficient-data" | "ready" | "good" | "needs-correction";

export interface SquatMetrics {
  leftKneeAngleDeg: number;
  rightKneeAngleDeg: number;
  averageKneeAngleDeg: number;
  leftHipAngleDeg: number;
  rightHipAngleDeg: number;
  torsoInclinationDeg: number;
  depthProgress: number;
  sideAlignmentError: number;
  kneeInwardDriftRatio: number | null;
}

export interface ExerciseAnalysis {
  exercise: ExerciseId;
  status: AnalysisStatus;
  phase: SquatReferencePhase | "unknown";
  metrics: SquatMetrics | null;
  feedback: string[];
  confidence: number;
}
