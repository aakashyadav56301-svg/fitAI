import type { PoseFailure, PoseFrame } from "@yosefsabag/mediapipe-pose";

export type { LandmarkName, LandmarkPoint, NamedLandmarks, NamedPose, PoseFrame } from "@yosefsabag/mediapipe-pose";
export type PoseDetectionFailure = PoseFailure;

export interface PoseSnapshot {
  frame: PoseFrame;
  visibleLandmarkCount: number;
  averageVisibility: number;
  hasVisiblePerson: boolean;
}
