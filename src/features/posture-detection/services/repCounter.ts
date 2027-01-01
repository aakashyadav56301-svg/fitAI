import type { ExerciseAnalysis } from "../types/analysis.types";

export type RepStage = "waiting-for-standing" | "standing" | "descending" | "bottom" | "ascending";

export interface RepCounterSnapshot {
  count: number;
  stage: RepStage;
}

export const REP_THRESHOLDS = {
  standingAngleDeg: 155,
  descendingAngleDeg: 138,
  bottomAngleDeg: 120,
  ascendingAngleDeg: 135,
  bottomDwellMs: 120,
  repCooldownMs: 500,
} as const;

export class SquatRepCounter {
  private count = 0;
  private stage: RepStage = "waiting-for-standing";
  private bottomEnteredAt = 0;
  private lastRepAt = -Infinity;

  snapshot(): RepCounterSnapshot {
    return { count: this.count, stage: this.stage };
  }

  resetCycle() {
    this.stage = "waiting-for-standing";
    this.bottomEnteredAt = 0;
  }

  reset() {
    this.count = 0;
    this.lastRepAt = -Infinity;
    this.resetCycle();
  }

  update(analysis: ExerciseAnalysis, timestampMs = Date.now()): RepCounterSnapshot {
    const kneeAngle = analysis.metrics?.averageKneeAngleDeg;
    if (
      analysis.exercise !== "squat" ||
      analysis.status === "insufficient-data" ||
      !analysis.metrics ||
      !Number.isFinite(kneeAngle)
    ) {
      return this.snapshot();
    }

    const angle = kneeAngle!;
    switch (this.stage) {
      case "waiting-for-standing":
        if (angle >= REP_THRESHOLDS.standingAngleDeg) this.stage = "standing";
        break;
      case "standing":
        if (angle <= REP_THRESHOLDS.descendingAngleDeg) this.stage = "descending";
        break;
      case "descending":
        if (angle <= REP_THRESHOLDS.bottomAngleDeg) {
          this.stage = "bottom";
          this.bottomEnteredAt = timestampMs;
        } else if (angle >= REP_THRESHOLDS.standingAngleDeg) {
          this.stage = "standing";
        }
        break;
      case "bottom":
        if (
          angle >= REP_THRESHOLDS.ascendingAngleDeg &&
          timestampMs - this.bottomEnteredAt >= REP_THRESHOLDS.bottomDwellMs
        ) {
          this.stage = "ascending";
        } else if (angle < REP_THRESHOLDS.bottomAngleDeg) {
          this.bottomEnteredAt = timestampMs;
        }
        break;
      case "ascending":
        if (angle <= REP_THRESHOLDS.bottomAngleDeg) {
          this.stage = "bottom";
          this.bottomEnteredAt = timestampMs;
        } else if (angle >= REP_THRESHOLDS.standingAngleDeg) {
          this.stage = "standing";
          if (timestampMs - this.lastRepAt >= REP_THRESHOLDS.repCooldownMs) {
            this.count += 1;
            this.lastRepAt = timestampMs;
          }
        }
        break;
    }

    return this.snapshot();
  }
}
