export type SquatReferencePhase = "standing" | "squatting" | "returning";
export type ReferencePointName =
  | "head" | "leftShoulder" | "rightShoulder" | "leftElbow" | "rightElbow"
  | "leftHand" | "rightHand" | "leftHip" | "rightHip" | "leftKnee" | "rightKnee"
  | "leftAnkle" | "rightAnkle";

export interface ReferencePoint {
  x: number;
  y: number;
}

export interface SquatReferencePose {
  label: string;
  guidance: string;
  points: Record<ReferencePointName, ReferencePoint>;
}

const standing: SquatReferencePose = {
  label: "Standing",
  guidance: "Start tall with feet planted and your body stacked comfortably.",
  points: {
    head: { x: 50, y: 12 },
    leftShoulder: { x: 40, y: 34 }, rightShoulder: { x: 60, y: 34 },
    leftElbow: { x: 32, y: 52 }, rightElbow: { x: 68, y: 52 },
    leftHand: { x: 30, y: 68 }, rightHand: { x: 70, y: 68 },
    leftHip: { x: 44, y: 72 }, rightHip: { x: 56, y: 72 },
    leftKnee: { x: 44, y: 110 }, rightKnee: { x: 56, y: 110 },
    leftAnkle: { x: 42, y: 148 }, rightAnkle: { x: 58, y: 148 },
  },
};

const squatting: SquatReferencePose = {
  label: "Squatting",
  guidance: "Sit your hips back and down while keeping both feet grounded.",
  points: {
    head: { x: 58, y: 26 },
    leftShoulder: { x: 48, y: 47 }, rightShoulder: { x: 66, y: 43 },
    leftElbow: { x: 57, y: 48 }, rightElbow: { x: 74, y: 42 },
    leftHand: { x: 68, y: 50 }, rightHand: { x: 84, y: 44 },
    leftHip: { x: 48, y: 86 }, rightHip: { x: 60, y: 82 },
    leftKnee: { x: 34, y: 112 }, rightKnee: { x: 72, y: 108 },
    leftAnkle: { x: 39, y: 148 }, rightAnkle: { x: 78, y: 145 },
  },
};

const returning: SquatReferencePose = {
  label: "Returning",
  guidance: "Drive through your feet and rise smoothly back to standing.",
  points: {
    head: { x: 54, y: 19 },
    leftShoulder: { x: 44, y: 40 }, rightShoulder: { x: 63, y: 38 },
    leftElbow: { x: 45, y: 53 }, rightElbow: { x: 67, y: 50 },
    leftHand: { x: 47, y: 68 }, rightHand: { x: 70, y: 66 },
    leftHip: { x: 46, y: 79 }, rightHip: { x: 58, y: 77 },
    leftKnee: { x: 40, y: 111 }, rightKnee: { x: 64, y: 109 },
    leftAnkle: { x: 41, y: 148 }, rightAnkle: { x: 62, y: 146 },
  },
};

export const SQUAT_REFERENCE: Record<SquatReferencePhase, SquatReferencePose> = {
  standing,
  squatting,
  returning,
};

export const SQUAT_REFERENCE_PHASES: readonly SquatReferencePhase[] = [
  "standing",
  "squatting",
  "returning",
];

export const REFERENCE_CONNECTIONS: readonly (readonly [ReferencePointName, ReferencePointName])[] = [
  ["head", "leftShoulder"], ["head", "rightShoulder"], ["leftShoulder", "rightShoulder"],
  ["leftShoulder", "leftElbow"], ["leftElbow", "leftHand"],
  ["rightShoulder", "rightElbow"], ["rightElbow", "rightHand"],
  ["leftShoulder", "leftHip"], ["rightShoulder", "rightHip"], ["leftHip", "rightHip"],
  ["leftHip", "leftKnee"], ["leftKnee", "leftAnkle"],
  ["rightHip", "rightKnee"], ["rightKnee", "rightAnkle"],
];
