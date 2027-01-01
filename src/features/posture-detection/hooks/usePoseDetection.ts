import { useCallback, useRef, useState } from "react";
import type { PoseFailure, PoseFrame } from "@yosefsabag/mediapipe-pose";
import { summarizePose } from "../utils/landmarkUtils";
import { smoothPoseFrame } from "../utils/smoothPoseFrame";
import type { PoseSnapshot } from "../types/pose.types";

interface UsePoseDetectionOptions {
  enabled: boolean;
  uiUpdateIntervalMs?: number;
}

const DEFAULT_UI_UPDATE_INTERVAL_MS = 100;

export function usePoseDetection({
  enabled,
  uiUpdateIntervalMs = DEFAULT_UI_UPDATE_INTERVAL_MS,
}: UsePoseDetectionOptions) {
  const latestFrameRef = useRef<PoseFrame | null>(null);
  const smoothedFrameRef = useRef<PoseFrame | null>(null);
  const lastUiUpdateAt = useRef(0);
  const [snapshot, setSnapshot] = useState<PoseSnapshot | null>(null);
  const [failure, setFailure] = useState<PoseFailure | null>(null);

  const onPoseFrame = useCallback(
    (frame: PoseFrame) => {
      if (!enabled) return;

      latestFrameRef.current = frame;
      const smoothedFrame = smoothPoseFrame(frame, smoothedFrameRef.current);
      smoothedFrameRef.current = smoothedFrame;
      const now = Date.now();
      if (now - lastUiUpdateAt.current < uiUpdateIntervalMs) return;
      lastUiUpdateAt.current = now;

      setSnapshot({ frame: smoothedFrame, ...summarizePose(smoothedFrame) });
      setFailure(null);
    },
    [enabled, uiUpdateIntervalMs],
  );

  const onPoseFailure = useCallback((nextFailure: PoseFailure) => {
    latestFrameRef.current = null;
    smoothedFrameRef.current = null;
    setFailure(nextFailure);
  }, []);

  const reset = useCallback(() => {
    latestFrameRef.current = null;
    smoothedFrameRef.current = null;
    lastUiUpdateAt.current = 0;
    setSnapshot(null);
    setFailure(null);
  }, []);

  return {
    snapshot,
    latestFrameRef,
    latestSmoothedFrameRef: smoothedFrameRef,
    failure,
    onPoseFrame,
    onPoseFailure,
    reset,
  };
}
