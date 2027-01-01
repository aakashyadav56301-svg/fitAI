import { LANDMARK_NAMES, type LandmarkPoint, type PoseFrame } from "@yosefsabag/mediapipe-pose";

const DEFAULT_CURRENT_WEIGHT = 0.6;

function smoothLandmarks(
  next: PoseFrame["landmarks"],
  previous: PoseFrame["landmarks"] | undefined,
  currentWeight: number,
): PoseFrame["landmarks"] {
  const result = { ...next };

  for (const name of LANDMARK_NAMES) {
    const point = next[name];
    const prior = previous?.[name];
    if (!point || !prior || point.visibility < 0.5 || prior.visibility < 0.5) continue;
    result[name] = {
      ...point,
      x: prior.x + (point.x - prior.x) * currentWeight,
      y: prior.y + (point.y - prior.y) * currentWeight,
      z: prior.z + (point.z - prior.z) * currentWeight,
    } satisfies LandmarkPoint;
  }

  return result;
}

export function smoothPoseFrame(
  frame: PoseFrame,
  previous: PoseFrame | null,
  currentWeight = DEFAULT_CURRENT_WEIGHT,
): PoseFrame {
  if (!previous || frame.cameraFacing !== previous.cameraFacing) return frame;

  return {
    ...frame,
    landmarks: smoothLandmarks(frame.landmarks, previous.landmarks, currentWeight),
    worldLandmarks: smoothLandmarks(frame.worldLandmarks, previous.worldLandmarks, currentWeight),
  };
}
