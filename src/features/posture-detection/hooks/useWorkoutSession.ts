import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import type { ExerciseAnalysis } from "../types/analysis.types";

export type WorkoutSessionStatus = "idle" | "running" | "paused" | "completed";

export interface WorkoutSessionSummary {
  clientSessionId: string;
  date: string;
  exercise: "Squat";
  reps: number;
  durationSeconds: number;
  postureAccuracyPercent: number | null;
  correctSamples: number;
  incorrectSamples: number;
}

export function useWorkoutSession() {
  const [status, setStatus] = useState<WorkoutSessionStatus>("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const sampleCounts = useRef({ correct: 0, incorrect: 0 });
  const lastSampleAt = useRef(0);
  const clientSessionId = useRef<string | null>(null);
  const sessionDate = useRef<string | null>(null);

  useEffect(() => {
    if (status !== "running") return;
    const timer = setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") setStatus((current) => current === "running" ? "paused" : current);
    });
    return () => subscription.remove();
  }, []);

  const start = useCallback(() => {
    if (status === "idle") {
      setElapsedSeconds(0);
      sampleCounts.current = { correct: 0, incorrect: 0 };
      lastSampleAt.current = 0;
      clientSessionId.current = Crypto.randomUUID();
      const now = new Date();
      sessionDate.current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    }
    setStatus("running");
  }, [status]);

  const pause = useCallback(() => setStatus((current) => current === "running" ? "paused" : current), []);
  const resume = useCallback(() => setStatus((current) => current === "paused" ? "running" : current), []);

  const recordAnalysis = useCallback((analysis: ExerciseAnalysis) => {
    if (status !== "running" || analysis.status === "insufficient-data") return;
    const now = Date.now();
    if (now - lastSampleAt.current < 500) return;
    lastSampleAt.current = now;
    if (analysis.status === "good") sampleCounts.current.correct += 1;
    if (analysis.status === "needs-correction") sampleCounts.current.incorrect += 1;
  }, [status]);

  const finish = useCallback((reps: number): WorkoutSessionSummary => {
    setStatus("completed");
    const { correct, incorrect } = sampleCounts.current;
    const measured = correct + incorrect;
    return {
      clientSessionId: clientSessionId.current ?? Crypto.randomUUID(),
      date: sessionDate.current ?? new Date().toISOString().slice(0, 10),
      exercise: "Squat",
      reps,
      durationSeconds: elapsedSeconds,
      postureAccuracyPercent: measured ? Math.round((correct / measured) * 100) : null,
      correctSamples: correct,
      incorrectSamples: incorrect,
    };
  }, [elapsedSeconds]);

  return { status, elapsedSeconds, start, pause, resume, finish, recordAnalysis };
}
