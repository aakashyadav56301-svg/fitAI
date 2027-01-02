import type { Device, RecordingMethod } from "react-native-health-connect";

export type HealthMetricType =
  | "heart_rate"
  | "spo2"
  | "steps"
  | "active_calories"
  | "distance"
  | "sleep"
  | "exercise";

export interface HealthMetricSource {
  /** Health Connect dataOrigin package name, when the provider supplies it. */
  id?: string;
  lastModifiedAt?: string;
  recordingMethod?: RecordingMethod;
  device?: Device;
}

export interface HealthMetricBase {
  id: string;
  type: HealthMetricType;
  startTime: string;
  endTime?: string;
  /** Event/sample time, distinct from source record modification time. */
  recordedAt: string;
  source?: HealthMetricSource;
}

export interface HeartRateMetric extends HealthMetricBase {
  type: "heart_rate";
  value: number;
  unit: "bpm";
  sampleKind: "individual";
}

export interface OxygenSaturationMetric extends HealthMetricBase {
  type: "spo2";
  value: number;
  unit: "%";
  sampleKind: "individual";
}

export interface QuantityMetric extends HealthMetricBase {
  type: "steps" | "active_calories" | "distance";
  value: number;
  unit: "steps" | "kcal" | "m";
}

export interface SleepStageMetric {
  startTime: string;
  endTime: string;
  /** Health Connect's numeric stage code is preserved; unknown codes are not guessed. */
  stage: number;
}

export interface SleepMetric extends HealthMetricBase {
  type: "sleep";
  /** Full Health Connect session interval, which can include awake time. */
  value: number;
  unit: "minutes";
  asleepStageDurationMinutes: number | null;
  stages: SleepStageMetric[];
}

export interface ExerciseMetric extends HealthMetricBase {
  type: "exercise";
  value: string;
  unit: "session";
  exerciseType: number;
  durationSeconds: number;
}

export type HealthMetric =
  | HeartRateMetric
  | OxygenSaturationMetric
  | QuantityMetric
  | SleepMetric
  | ExerciseMetric;

export type MetricReadStatus =
  | "available"
  | "no-data"
  | "permission-not-granted"
  | "read-failed"
  | "provider-unavailable";

export interface DailyMetricStatus {
  status: MetricReadStatus;
  recordCount: number;
}

export interface DailyHealthSummary {
  localDate: string;
  heartRateAverageBpm: number | null;
  heartRateMinimumBpm: number | null;
  heartRateMaximumBpm: number | null;
  heartRateSampleCount: number | null;
  spo2LatestPercent: number | null;
  steps: number | null;
  activeCaloriesKcal: number | null;
  distanceMeters: number | null;
  sleepSessionDurationMinutes: number | null;
  sleepAsleepStageMinutes: number | null;
  exerciseSessionCount: number | null;
  /** Aggregated values may include multiple origins; retain the provider IDs. */
  sourceIds: Partial<Record<HealthMetricType, string[]>>;
}

export interface WearableHealthDataSnapshot {
  localDate: string;
  timeZone: string;
  rangeStart: string;
  rangeEnd: string;
  generatedAt: string;
  providerStatus: "ready" | "unsupported-platform" | "unavailable" | "provider-update-required" | "initialization-failed";
  today: DailyHealthSummary;
  recentHistory: HealthMetric[];
  metricStatus: Record<HealthMetricType, DailyMetricStatus>;
  historyReadFailures: HealthMetricType[];
}
