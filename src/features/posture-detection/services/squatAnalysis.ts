import { LANDMARK_NAMES, type LandmarkName, type LandmarkPoint, type PoseFrame } from "@yosefsabag/mediapipe-pose";
import type { ExerciseAnalysis, SquatMetrics } from "../types/analysis.types";
import type { SquatReferencePhase } from "../data/squatReference";
import { angleAtJoint, clamp01, torsoInclinationDeg } from "../utils/angleCalculator";

export const SQUAT_THRESHOLDS = {
  minimumVisibility: 0.55,
  standingKneeAngleDeg: 155,
  descentKneeAngleDeg: 138,
  squatKneeAngleDeg: 120,
  risingKneeAngleDeg: 135,
  torsoInclinationMaxDeg: 50,
  hipAngleMaxWhenSquattingDeg: 145,
  kneeAsymmetryMaxDeg: 18,
  sideAlignmentMaxRatio: 0.22,
  kneeInwardDriftMaxRatio: 0.28,
  squatDepthTargetDeg: 120,
} as const;

const REQUIRED: readonly LandmarkName[] = [
  "leftShoulder", "rightShoulder", "leftHip", "rightHip",
  "leftKnee", "rightKnee", "leftAnkle", "rightAnkle",
];

function isReliable(point: LandmarkPoint | null): point is LandmarkPoint {
  return !!point && point.visibility >= SQUAT_THRESHOLDS.minimumVisibility && point.presence >= SQUAT_THRESHOLDS.minimumVisibility;
}

function meanPoint(a: LandmarkPoint, b: LandmarkPoint): LandmarkPoint {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
    visibility: Math.min(a.visibility, b.visibility),
    presence: Math.min(a.presence, b.presence),
  };
}

function insufficient(confidence: number): ExerciseAnalysis {
  return {
    exercise: "squat",
    status: "insufficient-data",
    phase: "unknown",
    metrics: null,
    feedback: ["Step back until your shoulders, hips, knees, and ankles are visible."],
    confidence,
  };
}

export function analyzeSquat(
  frame: PoseFrame,
  previousPhase: SquatReferencePhase | "unknown" = "unknown",
): ExerciseAnalysis {
  const visibleCount = LANDMARK_NAMES.filter((name) => isReliable(frame.worldLandmarks[name])).length;
  const confidence = visibleCount / LANDMARK_NAMES.length;
  if (!REQUIRED.every((name) => isReliable(frame.worldLandmarks[name]))) return insufficient(confidence);

  const points = frame.worldLandmarks;
  const leftKneeAngleDeg = angleAtJoint(points.leftHip!, points.leftKnee!, points.leftAnkle!);
  const rightKneeAngleDeg = angleAtJoint(points.rightHip!, points.rightKnee!, points.rightAnkle!);
  const leftHipAngleDeg = angleAtJoint(points.leftShoulder!, points.leftHip!, points.leftKnee!);
  const rightHipAngleDeg = angleAtJoint(points.rightShoulder!, points.rightHip!, points.rightKnee!);
  const averageKneeAngleDeg = (leftKneeAngleDeg + rightKneeAngleDeg) / 2;
  const torsoInclination = torsoInclinationDeg(
    meanPoint(points.leftShoulder!, points.rightShoulder!),
    meanPoint(points.leftHip!, points.rightHip!),
  );
  const hipWidth = Math.hypot(points.leftHip!.x - points.rightHip!.x, points.leftHip!.z - points.rightHip!.z);
  const sideAlignmentError = hipWidth > 0
    ? Math.max(
        Math.abs(points.leftShoulder!.y - points.rightShoulder!.y),
        Math.abs(points.leftHip!.y - points.rightHip!.y),
      ) / hipWidth
    : Number.NaN;

  const kneeInwardDriftRatio = frame.cameraFacing === "front" && hipWidth > 0
    && isReliable(points.leftFootIndex) && isReliable(points.rightFootIndex)
    ? Math.max(
        inwardDrift(points.leftHip!, points.rightHip!, points.leftKnee!, points.leftFootIndex, hipWidth),
        inwardDrift(points.leftHip!, points.rightHip!, points.rightKnee!, points.rightFootIndex, hipWidth),
      )
    : null;

  const metrics: SquatMetrics = {
    leftKneeAngleDeg,
    rightKneeAngleDeg,
    averageKneeAngleDeg,
    leftHipAngleDeg,
    rightHipAngleDeg,
    torsoInclinationDeg: torsoInclination,
    depthProgress: clamp01((170 - averageKneeAngleDeg) / (170 - 90)),
    sideAlignmentError,
    kneeInwardDriftRatio,
  };

  const phase = classifyPhase(averageKneeAngleDeg, previousPhase);
  const feedback: string[] = [];
  if (Math.abs(leftKneeAngleDeg - rightKneeAngleDeg) > SQUAT_THRESHOLDS.kneeAsymmetryMaxDeg) {
    feedback.push("Bend both knees evenly.");
  }
  if (Number.isFinite(sideAlignmentError) && sideAlignmentError > SQUAT_THRESHOLDS.sideAlignmentMaxRatio) {
    feedback.push("Keep your hips level and balance your weight across both feet.");
  }
  if (kneeInwardDriftRatio !== null && kneeInwardDriftRatio > SQUAT_THRESHOLDS.kneeInwardDriftMaxRatio) {
    feedback.push("Guide your knees to track over your feet.");
  }
  if (phase !== "standing" && torsoInclination > SQUAT_THRESHOLDS.torsoInclinationMaxDeg) {
    feedback.push("Keep your chest lifted as you sit your hips back.");
  }
  if (phase === "squatting" && (leftHipAngleDeg + rightHipAngleDeg) / 2 > SQUAT_THRESHOLDS.hipAngleMaxWhenSquattingDeg) {
    feedback.push("Send your hips a little farther back as you lower.");
  }
  if (phase === "squatting" && averageKneeAngleDeg > SQUAT_THRESHOLDS.squatDepthTargetDeg) {
    feedback.push("Lower a little further if it feels comfortable.");
  }

  const status = feedback.length > 0
    ? "needs-correction"
    : phase === "squatting" && averageKneeAngleDeg <= SQUAT_THRESHOLDS.squatDepthTargetDeg
      ? "good"
      : "ready";
  if (feedback.length === 0 && status === "good") feedback.push("Good squat position.");
  if (feedback.length === 0 && status === "ready") feedback.push("Move smoothly and keep your balance.");

  return { exercise: "squat", status, phase, metrics, feedback, confidence };
}

function classifyPhase(
  kneeAngle: number,
  previous: SquatReferencePhase | "unknown",
): SquatReferencePhase {
  if (previous === "standing" || previous === "unknown") {
    return kneeAngle <= SQUAT_THRESHOLDS.descentKneeAngleDeg ? "squatting" : "standing";
  }
  if (previous === "squatting") {
    return kneeAngle >= SQUAT_THRESHOLDS.risingKneeAngleDeg ? "returning" : "squatting";
  }
  if (kneeAngle <= SQUAT_THRESHOLDS.descentKneeAngleDeg) return "squatting";
  if (kneeAngle >= SQUAT_THRESHOLDS.standingKneeAngleDeg) return "standing";
  return "returning";
}

function inwardDrift(
  leftHip: LandmarkPoint,
  rightHip: LandmarkPoint,
  knee: LandmarkPoint,
  ankle: LandmarkPoint,
  hipWidth: number,
) {
  const centerX = (leftHip.x + rightHip.x) / 2;
  const outward = Math.sign(knee.x - centerX);
  if (outward === 0) return 0;
  return Math.max(0, (Math.abs(ankle.x - centerX) - Math.abs(knee.x - centerX)) / hipWidth);
}
