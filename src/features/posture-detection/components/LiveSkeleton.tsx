import React, { useMemo } from "react";
import { Circle, Line, Svg } from "react-native-svg";
import { LANDMARK_NAMES, type LandmarkName, type PoseFrame } from "@yosefsabag/mediapipe-pose";

type Connection = readonly [LandmarkName, LandmarkName];

const POSE_CONNECTIONS: readonly Connection[] = [
  ["leftShoulder", "rightShoulder"],
  ["leftShoulder", "leftElbow"], ["leftElbow", "leftWrist"],
  ["rightShoulder", "rightElbow"], ["rightElbow", "rightWrist"],
  ["leftShoulder", "leftHip"], ["rightShoulder", "rightHip"],
  ["leftHip", "rightHip"],
  ["leftHip", "leftKnee"], ["leftKnee", "leftAnkle"],
  ["rightHip", "rightKnee"], ["rightKnee", "rightAnkle"],
  ["leftAnkle", "leftHeel"], ["leftHeel", "leftFootIndex"],
  ["rightAnkle", "rightHeel"], ["rightHeel", "rightFootIndex"],
];

interface LiveSkeletonProps {
  frame: PoseFrame | null;
  width: number;
  height: number;
  color: string;
}

export function LiveSkeleton({ frame, width, height, color }: LiveSkeletonProps) {
  const drawing = useMemo(() => {
    if (!frame || width <= 0 || height <= 0 || frame.imageWidth <= 0 || frame.imageHeight <= 0) return null;

    // PoseCameraView mirrors front-camera pixels before inference, matching its mirrored preview.
    // FILL_CENTER/resizeAspectFill uses cover scaling and centered cropping.
    const scale = Math.max(width / frame.imageWidth, height / frame.imageHeight);
    const offsetX = (width - frame.imageWidth * scale) / 2;
    const offsetY = (height - frame.imageHeight * scale) / 2;
    const points = new Map<LandmarkName, { x: number; y: number }>();

    for (const name of LANDMARK_NAMES) {
      const landmark = frame.landmarks[name];
      if (!landmark || landmark.visibility < 0.5 || landmark.presence < 0.5) continue;
      points.set(name, {
        x: landmark.x * frame.imageWidth * scale + offsetX,
        y: landmark.y * frame.imageHeight * scale + offsetY,
      });
    }

    return {
      points,
      connections: POSE_CONNECTIONS.flatMap(([from, to]) => {
        const start = points.get(from);
        const end = points.get(to);
        return start && end ? [{ from, to, start, end }] : [];
      }),
    };
  }, [frame, height, width]);

  if (!drawing) return null;

  return (
    <Svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none" accessible={false}>
      {drawing.connections.map(({ from, to, start, end }) => (
        <Line
          key={`${from}-${to}`}
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          stroke={color}
          strokeWidth={3}
          strokeLinecap="round"
          opacity={0.9}
        />
      ))}
      {[...drawing.points.entries()].map(([name, point]) => (
        <Circle key={name} cx={point.x} cy={point.y} r={4} fill={color} stroke="#101419" strokeWidth={1.5} />
      ))}
    </Svg>
  );
}
