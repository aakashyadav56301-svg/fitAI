import { useCallback, useRef, useState } from "react";
import type { ExerciseAnalysis } from "../types/analysis.types";
import { SquatRepCounter, type RepCounterSnapshot } from "../services/repCounter";

const EMPTY: RepCounterSnapshot = { count: 0, stage: "waiting-for-standing" };

export function useRepCounter(enabled: boolean) {
  const counterRef = useRef(new SquatRepCounter());
  const lastSnapshotRef = useRef(EMPTY);
  const [snapshot, setSnapshot] = useState(EMPTY);

  const onAnalysis = useCallback((analysis: ExerciseAnalysis) => {
    if (!enabled) return lastSnapshotRef.current;
    const next = counterRef.current.update(analysis);
    if (next.count !== lastSnapshotRef.current.count || next.stage !== lastSnapshotRef.current.stage) {
      lastSnapshotRef.current = next;
      setSnapshot(next);
    }
    return next;
  }, [enabled]);

  const reset = useCallback(() => {
    counterRef.current.reset();
    lastSnapshotRef.current = EMPTY;
    setSnapshot(EMPTY);
  }, []);

  const resetCycle = useCallback(() => {
    counterRef.current.resetCycle();
    const next = counterRef.current.snapshot();
    lastSnapshotRef.current = next;
    setSnapshot(next);
  }, []);

  return { ...snapshot, onAnalysis, reset, resetCycle };
}
