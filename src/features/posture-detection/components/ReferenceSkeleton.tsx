import React from "react";
import { Circle, Line, Svg } from "react-native-svg";
import {
  REFERENCE_CONNECTIONS,
  SQUAT_REFERENCE,
  type SquatReferencePhase,
} from "../data/squatReference";

interface ReferenceSkeletonProps {
  phase: SquatReferencePhase;
  color?: string;
}

export function ReferenceSkeleton({ phase, color = "#FFB454" }: ReferenceSkeletonProps) {
  const pose = SQUAT_REFERENCE[phase];

  return (
    <Svg width={104} height={160} viewBox="0 0 100 160" accessible={false}>
      {REFERENCE_CONNECTIONS.map(([from, to]) => (
        <Line
          key={`${from}-${to}`}
          x1={pose.points[from].x}
          y1={pose.points[from].y}
          x2={pose.points[to].x}
          y2={pose.points[to].y}
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      <Circle cx={pose.points.head.x} cy={pose.points.head.y} r={7} fill={color} />
      {REFERENCE_CONNECTIONS.flatMap(([from, to]) => [from, to])
        .filter((name, index, all) => all.indexOf(name) === index && name !== "head")
        .map((name) => (
          <Circle key={name} cx={pose.points[name].x} cy={pose.points[name].y} r={4} fill={color} />
        ))}
    </Svg>
  );
}
