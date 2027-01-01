import type { LandmarkPoint } from "@yosefsabag/mediapipe-pose";

export function angleAtJoint(a: LandmarkPoint, joint: LandmarkPoint, c: LandmarkPoint): number {
  const first = [a.x - joint.x, a.y - joint.y, a.z - joint.z];
  const second = [c.x - joint.x, c.y - joint.y, c.z - joint.z];
  const dot = first.reduce((sum, value, index) => sum + value * second[index], 0);
  const firstLength = Math.hypot(...first);
  const secondLength = Math.hypot(...second);
  if (firstLength === 0 || secondLength === 0) return Number.NaN;
  const cosine = Math.max(-1, Math.min(1, dot / (firstLength * secondLength)));
  return (Math.acos(cosine) * 180) / Math.PI;
}

export function torsoInclinationDeg(shoulder: LandmarkPoint, hip: LandmarkPoint): number {
  const horizontal = Math.hypot(shoulder.x - hip.x, shoulder.z - hip.z);
  const vertical = Math.abs(shoulder.y - hip.y);
  if (horizontal === 0 && vertical === 0) return Number.NaN;
  return (Math.atan2(horizontal, vertical) * 180) / Math.PI;
}

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
