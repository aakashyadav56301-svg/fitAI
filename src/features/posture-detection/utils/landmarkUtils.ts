import { LANDMARK_NAMES, type PoseFrame } from "@yosefsabag/mediapipe-pose";

export const LANDMARK_VISIBILITY_THRESHOLD = 0.5;
export const MIN_VISIBLE_LANDMARKS = 6;

export function summarizePose(frame: PoseFrame) {
  let visibleLandmarkCount = 0;
  let visibilityTotal = 0;

  for (const name of LANDMARK_NAMES) {
    const landmark = frame.landmarks[name];
    if (!landmark) continue;
    const visibility = Math.max(0, Math.min(1, landmark.visibility));
    if (visibility >= LANDMARK_VISIBILITY_THRESHOLD) visibleLandmarkCount += 1;
    visibilityTotal += visibility;
  }

  return {
    visibleLandmarkCount,
    averageVisibility: visibilityTotal / LANDMARK_NAMES.length,
    hasVisiblePerson: visibleLandmarkCount >= MIN_VISIBLE_LANDMARKS,
  };
}
