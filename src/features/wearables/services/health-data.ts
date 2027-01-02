import type {
  AggregateResult,
  RecordResult,
} from "react-native-health-connect";
import {
  getHealthConnectPermissionSnapshot,
  WEARABLE_READ_PERMISSIONS,
  type HealthConnectInitializationResult,
  type WearableReadRecordType,
} from "@/features/wearables/services/health-connect";
import type {
  DailyMetricStatus,
  HealthMetric,
  HealthMetricBase,
  HealthMetricSource,
  HealthMetricType,
  SleepStageMetric,
  WearableHealthDataSnapshot,
} from "@/features/wearables/types";

interface DateWindow {
  localDate: string;
  start: Date;
  end: Date;
}

type ReadOutcome<T> =
  | { ok: true; records: T[] }
  | { ok: false; records: [] };

type AggregateOutcome<T> =
  | { ok: true; result: T }
  | { ok: false };

type WearableRecordResult =
  | RecordResult<"HeartRate">
  | RecordResult<"OxygenSaturation">
  | RecordResult<"Steps">
  | RecordResult<"ActiveCaloriesBurned">
  | RecordResult<"Distance">
  | RecordResult<"SleepSession">
  | RecordResult<"ExerciseSession">;

const METRIC_FOR_PERMISSION: Record<WearableReadRecordType, HealthMetricType> = {
  HeartRate: "heart_rate",
  OxygenSaturation: "spo2",
  Steps: "steps",
  ActiveCaloriesBurned: "active_calories",
  Distance: "distance",
  SleepSession: "sleep",
  ExerciseSession: "exercise",
};

function toLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createDateWindow(now: Date, historyDays: number): DateWindow & { rangeStart: Date; rangeEnd: Date } {
  const safeDays = Number.isFinite(historyDays)
    ? Math.min(30, Math.max(1, Math.floor(historyDays)))
    : 14;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - safeDays + 1);
  return { localDate: toLocalDate(now), start, end, rangeStart, rangeEnd: end };
}

function parseTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function createSource(metadata: WearableRecordResult["metadata"]): HealthMetricSource | undefined {
  if (!metadata) return undefined;
  const source: HealthMetricSource = {};
  if (typeof metadata.dataOrigin === "string" && metadata.dataOrigin.length > 0) {
    source.id = metadata.dataOrigin;
  }
  const modified = parseTime(metadata.lastModifiedTime);
  if (modified) source.lastModifiedAt = modified;
  if (metadata.recordingMethod !== undefined) source.recordingMethod = metadata.recordingMethod;
  if (metadata.device) source.device = metadata.device;
  return Object.keys(source).length > 0 ? source : undefined;
}

function makeBase(
  type: HealthMetricType,
  recordId: string | undefined,
  fallbackId: string,
  start: string,
  end: string | undefined,
  metadata: WearableRecordResult["metadata"]
): HealthMetricBase {
  const source = createSource(metadata);
  return {
    id: recordId ? `health-connect:${type}:${recordId}:${start}` : `health-connect:${type}:${fallbackId}:${start}`,
    type,
    startTime: start,
    ...(end ? { endTime: end } : {}),
    recordedAt: start,
    ...(source ? { source } : {}),
  };
}

async function readAllRecords<T extends WearableReadRecordType>(
  healthConnect: typeof import("react-native-health-connect"),
  recordType: T,
  startTime: string,
  endTime: string
): Promise<ReadOutcome<RecordResult<T>>> {
  try {
    const records: RecordResult<T>[] = [];
    let pageToken: string | undefined;
    // Health Connect can return many individual samples (especially heart rate).
    for (let page = 0; page < 100; page += 1) {
      const result = await healthConnect.readRecords(recordType, {
        timeRangeFilter: { operator: "between", startTime, endTime },
        pageSize: 1000,
        ...(pageToken ? { pageToken } : {}),
      });
      records.push(...result.records);
      if (!result.pageToken) return { ok: true, records };
      pageToken = result.pageToken;
    }
    return { ok: true, records };
  } catch {
    return { ok: false, records: [] };
  }
}

async function aggregate<T extends "HeartRate" | "Steps" | "ActiveCaloriesBurned" | "Distance" >(
  healthConnect: typeof import("react-native-health-connect"),
  recordType: T,
  startTime: string,
  endTime: string
): Promise<AggregateOutcome<AggregateResult<T>>> {
  try {
    const result = await healthConnect.aggregateRecord({
      recordType,
      timeRangeFilter: { operator: "between", startTime, endTime },
    });
    return { ok: true, result };
  } catch {
    return { ok: false };
  }
}

function normalizeRecords(type: "HeartRate", records: RecordResult<"HeartRate">[]): HealthMetric[];
function normalizeRecords(type: "OxygenSaturation", records: RecordResult<"OxygenSaturation">[]): HealthMetric[];
function normalizeRecords(type: "Steps", records: RecordResult<"Steps">[]): HealthMetric[];
function normalizeRecords(type: "ActiveCaloriesBurned", records: RecordResult<"ActiveCaloriesBurned">[]): HealthMetric[];
function normalizeRecords(type: "Distance", records: RecordResult<"Distance">[]): HealthMetric[];
function normalizeRecords(type: "SleepSession", records: RecordResult<"SleepSession">[]): HealthMetric[];
function normalizeRecords(type: "ExerciseSession", records: RecordResult<"ExerciseSession">[]): HealthMetric[];
function normalizeRecords(type: WearableReadRecordType, records: unknown[]): HealthMetric[] {
  const normalized: HealthMetric[] = [];

  records.forEach((rawRecord, recordIndex) => {
    const fallbackId = `${type}:${recordIndex}`;

    if (type === "HeartRate") {
      const record = rawRecord as RecordResult<"HeartRate">;
      const metadata = record.metadata;
      const recordStart = parseTime(record.startTime);
      const recordEnd = parseTime(record.endTime);
      if (!recordStart || !recordEnd || Date.parse(recordStart) > Date.parse(recordEnd)) return;
      record.samples.forEach((sample, sampleIndex) => {
        const time = parseTime(sample.time);
        if (
          !time ||
          Date.parse(time) < Date.parse(recordStart) ||
          Date.parse(time) > Date.parse(recordEnd) ||
          !Number.isFinite(sample.beatsPerMinute) ||
          sample.beatsPerMinute <= 0
        ) return;
        normalized.push({
          ...makeBase("heart_rate", metadata?.id ? `${metadata.id}:${sampleIndex}` : undefined, `${fallbackId}:${sampleIndex}`, time, undefined, metadata),
          type: "heart_rate",
          value: sample.beatsPerMinute,
          unit: "bpm",
          sampleKind: "individual",
        });
      });
      return;
    }

    if (type === "OxygenSaturation") {
      const record = rawRecord as RecordResult<"OxygenSaturation">;
      const time = parseTime(record.time);
      if (!time || !Number.isFinite(record.percentage) || record.percentage <= 0 || record.percentage > 100) return;
      normalized.push({
        ...makeBase("spo2", record.metadata?.id, fallbackId, time, undefined, record.metadata),
        type: "spo2",
        value: record.percentage,
        unit: "%",
        sampleKind: "individual",
      });
      return;
    }

    if (type === "Steps") {
      const record = rawRecord as RecordResult<"Steps">;
      const start = parseTime(record.startTime);
      const end = parseTime(record.endTime);
      if (!start || !end || Date.parse(start) >= Date.parse(end) || !isFiniteNonNegative(record.count)) return;
      normalized.push({ ...makeBase("steps", record.metadata?.id, fallbackId, start, end, record.metadata), type: "steps", value: record.count, unit: "steps" });
      return;
    }

    if (type === "ActiveCaloriesBurned") {
      const record = rawRecord as RecordResult<"ActiveCaloriesBurned">;
      const start = parseTime(record.startTime);
      const end = parseTime(record.endTime);
      const kilocalories = record.energy?.inKilocalories;
      if (!start || !end || Date.parse(start) >= Date.parse(end) || !isFiniteNonNegative(kilocalories)) return;
      normalized.push({ ...makeBase("active_calories", record.metadata?.id, fallbackId, start, end, record.metadata), type: "active_calories", value: kilocalories, unit: "kcal" });
      return;
    }

    if (type === "Distance") {
      const record = rawRecord as RecordResult<"Distance">;
      const start = parseTime(record.startTime);
      const end = parseTime(record.endTime);
      const meters = record.distance?.inMeters;
      if (!start || !end || Date.parse(start) >= Date.parse(end) || !isFiniteNonNegative(meters)) return;
      normalized.push({ ...makeBase("distance", record.metadata?.id, fallbackId, start, end, record.metadata), type: "distance", value: meters, unit: "m" });
      return;
    }

    if (type === "SleepSession") {
      const record = rawRecord as RecordResult<"SleepSession">;
      const start = parseTime(record.startTime);
      const end = parseTime(record.endTime);
      if (!start || !end || Date.parse(start) >= Date.parse(end)) return;
      const validStages: SleepStageMetric[] = (record.stages ?? []).flatMap((stage) => {
        const stageStart = parseTime(stage.startTime);
        const stageEnd = parseTime(stage.endTime);
        return stageStart && stageEnd &&
          Date.parse(stageStart) >= Date.parse(start) &&
          Date.parse(stageEnd) <= Date.parse(end) &&
          Date.parse(stageStart) < Date.parse(stageEnd) &&
          Number.isFinite(stage.stage)
          ? [{ startTime: stageStart, endTime: stageEnd, stage: stage.stage }]
          : [];
      }).sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
      const rawStages = record.stages ?? [];
      const orderedStages = [...validStages].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
      const stagesFullyClassified = rawStages.length > 0 &&
        validStages.length === rawStages.length &&
        orderedStages.every((stage, index) =>
          // Health Connect 5.2 SleepStageType: sleeping=2, light=4, deep=5, REM=6.
          stage.stage >= 1 && stage.stage <= 6 &&
          (index === 0 || Date.parse(stage.startTime) >= Date.parse(orderedStages[index - 1].endTime))
        );
      const asleepStageDurationMinutes = stagesFullyClassified
        ? validStages.reduce((total, stage) =>
          // Awake (1) and out-of-bed (3) intervals are not asleep duration.
          stage.stage === 2 || stage.stage === 4 || stage.stage === 5 || stage.stage === 6
            ? total + (Date.parse(stage.endTime) - Date.parse(stage.startTime)) / 60_000
            : total,
        0)
        : null;
      normalized.push({
        ...makeBase("sleep", record.metadata?.id, fallbackId, start, end, record.metadata),
        type: "sleep",
        value: (Date.parse(end) - Date.parse(start)) / 60_000,
        unit: "minutes",
        asleepStageDurationMinutes,
        stages: validStages,
      });
      return;
    }

    const record = rawRecord as RecordResult<"ExerciseSession">;
    const start = parseTime(record.startTime);
    const end = parseTime(record.endTime);
    if (!start || !end || Date.parse(start) >= Date.parse(end) || !Number.isFinite(record.exerciseType)) return;
    normalized.push({
      ...makeBase("exercise", record.metadata?.id, fallbackId, start, end, record.metadata),
      type: "exercise",
      value: record.title?.trim() || "Exercise session",
      unit: "session",
      exerciseType: record.exerciseType,
      durationSeconds: (Date.parse(end) - Date.parse(start)) / 1000,
    });
  });

  return normalized;
}

function deduplicate(metrics: HealthMetric[]): HealthMetric[] {
  const unique = new Map<string, HealthMetric>();
  for (const metric of metrics) {
    const sourceId = metric.source?.id;
    const value = metric.type === "sleep"
      ? `${metric.value}:${metric.stages.map((stage) => `${stage.startTime}-${stage.endTime}-${stage.stage}`).join(",")}`
      : metric.type === "exercise"
        ? `${metric.value}:${metric.exerciseType}:${metric.durationSeconds}`
        : metric.value;
    const key = sourceId
      ? `${metric.type}|${sourceId}|${metric.startTime}|${metric.endTime ?? ""}|${value}`
      : metric.id;
    const existing = unique.get(key);
    const existingModified = existing?.source?.lastModifiedAt ? Date.parse(existing.source.lastModifiedAt) : -1;
    const nextModified = metric.source?.lastModifiedAt ? Date.parse(metric.source.lastModifiedAt) : -1;
    if (!existing || nextModified > existingModified) unique.set(key, metric);
  }
  return [...unique.values()].sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
}

function initialMetricStatus(): Record<HealthMetricType, DailyMetricStatus> {
  return {
    heart_rate: { status: "no-data", recordCount: 0 },
    spo2: { status: "no-data", recordCount: 0 },
    steps: { status: "no-data", recordCount: 0 },
    active_calories: { status: "no-data", recordCount: 0 },
    distance: { status: "no-data", recordCount: 0 },
    sleep: { status: "no-data", recordCount: 0 },
    exercise: { status: "no-data", recordCount: 0 },
  };
}

function emptySnapshot(
  now: Date,
  rangeStart: Date,
  rangeEnd: Date,
  initialization: HealthConnectInitializationResult,
  grantedTypes: WearableReadRecordType[]
): WearableHealthDataSnapshot {
  const metricStatus = initialMetricStatus();
  for (const permission of WEARABLE_READ_PERMISSIONS) {
    const metricType = METRIC_FOR_PERMISSION[permission.recordType];
    metricStatus[metricType] = initialization.status !== "ready"
      ? { status: "provider-unavailable", recordCount: 0 }
      : grantedTypes.includes(permission.recordType)
        ? { status: "no-data", recordCount: 0 }
        : { status: "permission-not-granted", recordCount: 0 };
  }
  return {
    localDate: toLocalDate(now),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    rangeStart: rangeStart.toISOString(),
    rangeEnd: rangeEnd.toISOString(),
    generatedAt: now.toISOString(),
    providerStatus: initialization.status,
    today: {
      localDate: toLocalDate(now),
      heartRateAverageBpm: null,
      heartRateMinimumBpm: null,
      heartRateMaximumBpm: null,
      heartRateSampleCount: null,
      spo2LatestPercent: null,
      steps: null,
      activeCaloriesKcal: null,
      distanceMeters: null,
      sleepSessionDurationMinutes: null,
      sleepAsleepStageMinutes: null,
      exerciseSessionCount: null,
      sourceIds: {},
    },
    recentHistory: [],
    metricStatus,
    historyReadFailures: [],
  };
}

function todayMetricStatus(status: "available" | "no-data" | "read-failed", count: number): DailyMetricStatus {
  return { status, recordCount: count };
}

function origins(result: { dataOrigins: string[] } | null): string[] {
  return result ? [...new Set(result.dataOrigins.filter((origin) => typeof origin === "string" && origin.length > 0))] : [];
}

/** Reads normalized history and a local-calendar-day summary from Health Connect. */
export async function readWearableHealthData(
  now = new Date(),
  historyDays = 14
): Promise<WearableHealthDataSnapshot> {
  const window = createDateWindow(now, historyDays);
  const rangeStart = window.rangeStart.toISOString();
  const rangeEnd = window.rangeEnd.toISOString();
  const dayStart = window.start.toISOString();
  const dayEnd = window.end.toISOString();
  const permissionSnapshot = await getHealthConnectPermissionSnapshot();

  if (permissionSnapshot.initialization.status !== "ready") {
    return emptySnapshot(now, window.rangeStart, window.rangeEnd, permissionSnapshot.initialization, permissionSnapshot.granted);
  }

  const granted = new Set(permissionSnapshot.granted);
  const healthConnect = await import("react-native-health-connect");
  const requests = await Promise.all([
    granted.has("HeartRate") ? readAllRecords(healthConnect, "HeartRate", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("OxygenSaturation") ? readAllRecords(healthConnect, "OxygenSaturation", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("Steps") ? readAllRecords(healthConnect, "Steps", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("ActiveCaloriesBurned") ? readAllRecords(healthConnect, "ActiveCaloriesBurned", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("Distance") ? readAllRecords(healthConnect, "Distance", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("SleepSession") ? readAllRecords(healthConnect, "SleepSession", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
    granted.has("ExerciseSession") ? readAllRecords(healthConnect, "ExerciseSession", rangeStart, rangeEnd) : Promise.resolve({ ok: true as const, records: [] }),
  ]);

  const [heartRead, spo2Read, stepsRead, caloriesRead, distanceRead, sleepRead, exerciseRead] = requests;
  const raw = [
    ...(heartRead.ok ? normalizeRecords("HeartRate", heartRead.records) : []),
    ...(spo2Read.ok ? normalizeRecords("OxygenSaturation", spo2Read.records) : []),
    ...(stepsRead.ok ? normalizeRecords("Steps", stepsRead.records) : []),
    ...(caloriesRead.ok ? normalizeRecords("ActiveCaloriesBurned", caloriesRead.records) : []),
    ...(distanceRead.ok ? normalizeRecords("Distance", distanceRead.records) : []),
    ...(sleepRead.ok ? normalizeRecords("SleepSession", sleepRead.records) : []),
    ...(exerciseRead.ok ? normalizeRecords("ExerciseSession", exerciseRead.records) : []),
  ];
  const recentHistory = deduplicate(raw);
  const todayRecords = recentHistory.filter((metric) => {
    const start = Date.parse(metric.startTime);
    if (!metric.endTime) return start >= window.start.getTime() && start < window.end.getTime();
    const end = Date.parse(metric.endTime);
    return start < window.end.getTime() && end > window.start.getTime();
  });
  const todaySpo2 = todayRecords.filter((metric) => metric.type === "spo2").sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
  const todaySleep = todayRecords
    .filter((metric) => metric.type === "sleep")
    .sort((a, b) => Date.parse(b.endTime ?? b.startTime) - Date.parse(a.endTime ?? a.startTime));
  const todayExercise = todayRecords.filter((metric) => metric.type === "exercise" && Date.parse(metric.startTime) >= window.start.getTime() && Date.parse(metric.startTime) < window.end.getTime());

  const [heartAggregate, stepsAggregate, caloriesAggregate, distanceAggregate] = await Promise.all([
    granted.has("HeartRate") ? aggregate(healthConnect, "HeartRate", dayStart, dayEnd) : Promise.resolve({ ok: false as const }),
    granted.has("Steps") ? aggregate(healthConnect, "Steps", dayStart, dayEnd) : Promise.resolve({ ok: false as const }),
    granted.has("ActiveCaloriesBurned") ? aggregate(healthConnect, "ActiveCaloriesBurned", dayStart, dayEnd) : Promise.resolve({ ok: false as const }),
    granted.has("Distance") ? aggregate(healthConnect, "Distance", dayStart, dayEnd) : Promise.resolve({ ok: false as const }),
  ]);

  const metricStatus = initialMetricStatus();
  const setStatus = (type: HealthMetricType, grantedType: WearableReadRecordType, readFailed: boolean, count: number) => {
    metricStatus[type] = !granted.has(grantedType)
      ? { status: "permission-not-granted", recordCount: 0 }
      : todayMetricStatus(readFailed ? "read-failed" : count > 0 ? "available" : "no-data", count);
  };

  const heartResult = heartAggregate.ok ? heartAggregate.result : null;
  const stepsResult = stepsAggregate.ok ? stepsAggregate.result : null;
  const caloriesResult = caloriesAggregate.ok ? caloriesAggregate.result : null;
  const distanceResult = distanceAggregate.ok ? distanceAggregate.result : null;
  const heartOrigins = origins(heartResult);
  const stepsOrigins = origins(stepsResult);
  const caloriesOrigins = origins(caloriesResult);
  const distanceOrigins = origins(distanceResult);
  const heartCount = heartResult && Number.isFinite(heartResult.MEASUREMENTS_COUNT) ? heartResult.MEASUREMENTS_COUNT : 0;
  const stepTotal = stepsResult && Number.isFinite(stepsResult.COUNT_TOTAL) ? stepsResult.COUNT_TOTAL : null;
  const activeCalories = caloriesResult && Number.isFinite(caloriesResult.ACTIVE_CALORIES_TOTAL?.inKilocalories)
    ? caloriesResult.ACTIVE_CALORIES_TOTAL.inKilocalories
    : null;
  const distanceMeters = distanceResult && Number.isFinite(distanceResult.DISTANCE?.inMeters)
    ? distanceResult.DISTANCE.inMeters
    : null;
  const recentSleep = todaySleep[0];

  setStatus("heart_rate", "HeartRate", !heartAggregate.ok, heartCount);
  setStatus("spo2", "OxygenSaturation", !spo2Read.ok, todaySpo2.length);
  setStatus("steps", "Steps", !stepsAggregate.ok, Math.max(stepsOrigins.length > 0 ? 1 : 0, todayRecords.filter((metric) => metric.type === "steps").length));
  setStatus("active_calories", "ActiveCaloriesBurned", !caloriesAggregate.ok, Math.max(caloriesOrigins.length > 0 ? 1 : 0, todayRecords.filter((metric) => metric.type === "active_calories").length));
  setStatus("distance", "Distance", !distanceAggregate.ok, Math.max(distanceOrigins.length > 0 ? 1 : 0, todayRecords.filter((metric) => metric.type === "distance").length));
  setStatus("sleep", "SleepSession", !sleepRead.ok, todaySleep.length);
  setStatus("exercise", "ExerciseSession", !exerciseRead.ok, todayExercise.length);

  return {
    localDate: window.localDate,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    rangeStart,
    rangeEnd,
    generatedAt: now.toISOString(),
    providerStatus: permissionSnapshot.initialization.status,
    today: {
      localDate: window.localDate,
      heartRateAverageBpm: heartCount > 0 && heartResult && Number.isFinite(heartResult.BPM_AVG) ? heartResult.BPM_AVG : null,
      heartRateMinimumBpm: heartCount > 0 && heartResult && Number.isFinite(heartResult.BPM_MIN) ? heartResult.BPM_MIN : null,
      heartRateMaximumBpm: heartCount > 0 && heartResult && Number.isFinite(heartResult.BPM_MAX) ? heartResult.BPM_MAX : null,
      heartRateSampleCount: heartAggregate.ok ? heartCount : null,
      spo2LatestPercent: todaySpo2[0]?.type === "spo2" ? todaySpo2[0].value : null,
      steps: stepTotal !== null && stepsOrigins.length > 0 ? stepTotal : null,
      activeCaloriesKcal: activeCalories !== null && caloriesOrigins.length > 0 ? activeCalories : null,
      distanceMeters: distanceMeters !== null && distanceOrigins.length > 0 ? distanceMeters : null,
      sleepSessionDurationMinutes: recentSleep?.type === "sleep" ? recentSleep.value : null,
      sleepAsleepStageMinutes: recentSleep?.type === "sleep" ? recentSleep.asleepStageDurationMinutes : null,
      exerciseSessionCount: exerciseRead.ok ? todayExercise.length : null,
      sourceIds: {
        ...(heartOrigins.length ? { heart_rate: heartOrigins } : {}),
        ...(todaySpo2.length ? { spo2: [...new Set(todaySpo2.flatMap((metric) => metric.source?.id ? [metric.source.id] : []))] } : {}),
        ...(stepsOrigins.length ? { steps: stepsOrigins } : {}),
        ...(caloriesOrigins.length ? { active_calories: caloriesOrigins } : {}),
        ...(distanceOrigins.length ? { distance: distanceOrigins } : {}),
        ...(todaySleep.length ? { sleep: [...new Set(todaySleep.flatMap((metric) => metric.source?.id ? [metric.source.id] : []))] } : {}),
        ...(todayExercise.length ? { exercise: [...new Set(todayExercise.flatMap((metric) => metric.source?.id ? [metric.source.id] : []))] } : {}),
      },
    },
    recentHistory,
    metricStatus,
    historyReadFailures: [
      ...(heartRead.ok ? [] : ["heart_rate" as const]),
      ...(spo2Read.ok ? [] : ["spo2" as const]),
      ...(stepsRead.ok ? [] : ["steps" as const]),
      ...(caloriesRead.ok ? [] : ["active_calories" as const]),
      ...(distanceRead.ok ? [] : ["distance" as const]),
      ...(sleepRead.ok ? [] : ["sleep" as const]),
      ...(exerciseRead.ok ? [] : ["exercise" as const]),
    ],
  };
}
