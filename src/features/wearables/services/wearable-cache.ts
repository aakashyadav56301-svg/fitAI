import AsyncStorage from "@react-native-async-storage/async-storage";
import type { HealthMetric, HealthMetricType, WearableHealthDataSnapshot } from "@/features/wearables/types";

const WEARABLE_CACHE_KEY = "@fitai_wearables_cache_v1";
const WEARABLE_ACCESS_KEY = "@fitai_wearables_access_enabled_v1";
const CACHE_SCHEMA_VERSION = 1;
const HEALTH_METRIC_TYPES: HealthMetricType[] = [
  "heart_rate",
  "spo2",
  "steps",
  "active_calories",
  "distance",
  "sleep",
  "exercise",
];

export interface WearableCache {
  lastSuccessfulSyncAt: string;
  snapshot: WearableHealthDataSnapshot;
}

export type WearableCacheReadResult =
  | { status: "loaded"; cache: WearableCache | null }
  | { status: "invalid" }
  | { status: "storage-error" };

export type WearableCacheWriteResult = "saved" | "invalid-timestamp" | "invalid-snapshot" | "storage-error";
export type WearableCacheClearResult = "cleared" | "storage-error";
export type WearableAccessStateReadResult =
  | { status: "loaded"; enabled: boolean }
  | { status: "invalid" }
  | { status: "storage-error" };
export type WearableAccessStateWriteResult = "saved" | "storage-error";

let storageQueue = Promise.resolve();

function withCacheLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(operation, operation);
  storageQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMetricType(value: unknown): value is HealthMetricType {
  return value === "heart_rate" ||
    value === "spo2" ||
    value === "steps" ||
    value === "active_calories" ||
    value === "distance" ||
    value === "sleep" ||
    value === "exercise";
}

function isTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNumberOrNull(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isMetricSource(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isObject(value)) return false;
  if (value.id !== undefined && typeof value.id !== "string") return false;
  if (value.lastModifiedAt !== undefined && !isTimestamp(value.lastModifiedAt)) return false;
  if (value.recordingMethod !== undefined && !Number.isFinite(value.recordingMethod)) return false;
  if (value.device === undefined) return true;
  if (!isObject(value.device)) return false;
  return (value.device.manufacturer === undefined || typeof value.device.manufacturer === "string") &&
    (value.device.model === undefined || typeof value.device.model === "string") &&
    (value.device.type === undefined || Number.isFinite(value.device.type));
}

function isSleepStage(value: unknown): value is Record<string, unknown> & { startTime: string; endTime: string; stage: number } {
  return isObject(value) &&
    isTimestamp(value.startTime) &&
    isTimestamp(value.endTime) &&
    Date.parse(value.startTime) < Date.parse(value.endTime) &&
    Number.isFinite(value.stage);
}

function isHealthMetric(value: unknown): value is HealthMetric {
  if (!isObject(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    !isMetricType(value.type) ||
    !isTimestamp(value.startTime) ||
    !isTimestamp(value.recordedAt) ||
    (value.endTime !== undefined &&
      (!isTimestamp(value.endTime) || Date.parse(value.startTime) >= Date.parse(value.endTime))) ||
    !isMetricSource(value.source)) {
    return false;
  }

  switch (value.type) {
    case "heart_rate":
      return typeof value.value === "number" && Number.isFinite(value.value) && value.value > 0 &&
        value.unit === "bpm" && value.sampleKind === "individual";
    case "spo2":
      return typeof value.value === "number" && Number.isFinite(value.value) && value.value > 0 && value.value <= 100 &&
        value.unit === "%" && value.sampleKind === "individual";
    case "steps":
      return isNonNegativeNumber(value.value) && value.unit === "steps";
    case "active_calories":
      return isNonNegativeNumber(value.value) && value.unit === "kcal";
    case "distance":
      return isNonNegativeNumber(value.value) && value.unit === "m";
    case "sleep":
      return isNonNegativeNumber(value.value) &&
        value.unit === "minutes" &&
        (value.asleepStageDurationMinutes === null || isNonNegativeNumber(value.asleepStageDurationMinutes)) &&
        Array.isArray(value.stages) &&
        value.stages.every((stage) =>
          isSleepStage(stage) &&
          Date.parse(stage.startTime) >= Date.parse(value.startTime as string) &&
          typeof value.endTime === "string" && Date.parse(stage.endTime) <= Date.parse(value.endTime));
    case "exercise":
      return typeof value.value === "string" &&
        value.unit === "session" &&
        Number.isFinite(value.exerciseType) &&
        isNonNegativeNumber(value.durationSeconds);
  }
}

function isSnapshot(value: unknown): value is WearableHealthDataSnapshot {
  if (!isObject(value) ||
    typeof value.localDate !== "string" ||
    typeof value.timeZone !== "string" ||
    !isTimestamp(value.rangeStart) ||
    !isTimestamp(value.rangeEnd) ||
    !isTimestamp(value.generatedAt) ||
    ![
      "ready",
      "unsupported-platform",
      "unavailable",
      "provider-update-required",
      "initialization-failed",
    ].includes(String(value.providerStatus)) ||
    !isObject(value.today) ||
    typeof value.today.localDate !== "string" ||
    !isObject(value.metricStatus) ||
    !Array.isArray(value.recentHistory) ||
    !value.recentHistory.every(isHealthMetric) ||
    !Array.isArray(value.historyReadFailures) ||
    !value.historyReadFailures.every(isMetricType)) {
    return false;
  }

  const summary = value.today;
  const statuses = value.metricStatus;
  if (!isObject(summary) || !isObject(statuses) || !isObject(summary.sourceIds)) return false;
  if (![
    "heartRateAverageBpm",
    "heartRateMinimumBpm",
    "heartRateMaximumBpm",
    "heartRateSampleCount",
    "spo2LatestPercent",
    "steps",
    "activeCaloriesKcal",
    "distanceMeters",
    "sleepSessionDurationMinutes",
    "sleepAsleepStageMinutes",
    "exerciseSessionCount",
  ].every((field) => isNumberOrNull(summary[field]))) return false;

  return HEALTH_METRIC_TYPES.every((type) => {
    const status = statuses[type];
    return isObject(status) &&
      ["available", "no-data", "permission-not-granted", "read-failed", "provider-unavailable"].includes(String(status.status)) &&
      isNonNegativeNumber(status.recordCount);
  });
}

function isCache(value: unknown): value is WearableCache & { schemaVersion: number } {
  return isObject(value) &&
    value.schemaVersion === CACHE_SCHEMA_VERSION &&
    isTimestamp(value.lastSuccessfulSyncAt) &&
    isSnapshot(value.snapshot);
}

function deduplicateById(metrics: HealthMetric[]): HealthMetric[] {
  const records = new Map<string, HealthMetric>();
  for (const metric of metrics) {
    const current = records.get(metric.id);
    const currentTime = current?.source?.lastModifiedAt ? Date.parse(current.source.lastModifiedAt) : -1;
    const nextTime = metric.source?.lastModifiedAt ? Date.parse(metric.source.lastModifiedAt) : -1;
    const currentModified = Number.isFinite(currentTime) ? currentTime : -1;
    const nextModified = Number.isFinite(nextTime) ? nextTime : -1;
    if (!current || nextModified >= currentModified) records.set(metric.id, metric);
  }
  return [...records.values()].sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
}

function overlapsCacheRange(metric: HealthMetric, start: string, end: string): boolean {
  const metricStart = Date.parse(metric.startTime);
  const cacheStart = Date.parse(start);
  const cacheEnd = Date.parse(end);
  if (!metric.endTime) return metricStart >= cacheStart && metricStart < cacheEnd;
  return metricStart < cacheEnd && Date.parse(metric.endTime) > cacheStart;
}

async function readWearableCacheUnlocked(): Promise<WearableCacheReadResult> {
  try {
    const raw = await AsyncStorage.getItem(WEARABLE_CACHE_KEY);
    if (raw === null) return { status: "loaded", cache: null };
    const parsed: unknown = JSON.parse(raw);
    if (!isCache(parsed)) return { status: "invalid" };
    return {
      status: "loaded",
      cache: {
        lastSuccessfulSyncAt: parsed.lastSuccessfulSyncAt,
        snapshot: {
          ...parsed.snapshot,
          recentHistory: deduplicateById(parsed.snapshot.recentHistory),
        },
      },
    };
  } catch {
    return { status: "storage-error" };
  }
}

/** Reads only FitAI's local cache. Health Connect remains the source of truth. */
export function readWearableCache(): Promise<WearableCacheReadResult> {
  return withCacheLock(readWearableCacheUnlocked);
}

/**
 * Saves a completed Health Connect read in one storage entry. Records for denied or failed
 * metric reads are retained from the previous cache for the overlapping range and remain
 * marked with their current permission/read status in the new snapshot.
 */
export function writeWearableCache(
  snapshot: WearableHealthDataSnapshot,
  lastSuccessfulSyncAt: string
): Promise<WearableCacheWriteResult> {
  return withCacheLock(async () => {
    const timestamp = Date.parse(lastSuccessfulSyncAt);
    if (!Number.isFinite(timestamp)) return "invalid-timestamp";
    if (!isSnapshot(snapshot)) return "invalid-snapshot";

    const prior = await readWearableCacheUnlocked();
    if (prior.status === "storage-error") return "storage-error";

    const preserveTypes = new Set<HealthMetricType>(snapshot.historyReadFailures);
    for (const [type, status] of Object.entries(snapshot.metricStatus)) {
      if (
        isMetricType(type) &&
        (status.status === "permission-not-granted" ||
          status.status === "read-failed" ||
          status.status === "provider-unavailable")
      ) {
        preserveTypes.add(type);
      }
    }

    const previousMetrics = prior.status === "loaded" && prior.cache
      ? prior.cache.snapshot.recentHistory.filter((metric) =>
        preserveTypes.has(metric.type) && overlapsCacheRange(metric, snapshot.rangeStart, snapshot.rangeEnd)
      )
      : [];
    const cache: WearableCache = {
      lastSuccessfulSyncAt: new Date(timestamp).toISOString(),
      snapshot: {
        ...snapshot,
        recentHistory: deduplicateById([...previousMetrics, ...snapshot.recentHistory]),
      },
    };

    try {
      await AsyncStorage.setItem(
        WEARABLE_CACHE_KEY,
        JSON.stringify({ schemaVersion: CACHE_SCHEMA_VERSION, ...cache })
      );
      return "saved";
    } catch {
      return "storage-error";
    }
  });
}

/** Clears FitAI's local cache only; it does not revoke permissions or alter Health Connect records. */
export function clearWearableCache(): Promise<WearableCacheClearResult> {
  return withCacheLock(async () => {
    try {
      await AsyncStorage.removeItem(WEARABLE_CACHE_KEY);
      return "cleared";
    } catch {
      return "storage-error";
    }
  });
}

/** Reads FitAI's local pause/disconnect preference; Health Connect permissions are independent. */
export function readWearableAccessEnabled(): Promise<WearableAccessStateReadResult> {
  return withCacheLock(async () => {
    try {
      const value = await AsyncStorage.getItem(WEARABLE_ACCESS_KEY);
      if (value === null || value === "enabled") return { status: "loaded", enabled: true };
      if (value === "disabled") return { status: "loaded", enabled: false };
      return { status: "invalid" };
    } catch {
      return { status: "storage-error" };
    }
  });
}

/** Enables or pauses FitAI's wearable reads without changing permissions or cached readings. */
export function setWearableAccessEnabled(enabled: boolean): Promise<WearableAccessStateWriteResult> {
  return withCacheLock(async () => {
    try {
      await AsyncStorage.setItem(WEARABLE_ACCESS_KEY, enabled ? "enabled" : "disabled");
      return "saved";
    } catch {
      return "storage-error";
    }
  });
}

/** Disconnects wearable access within FitAI only. Health Connect permission grants remain unchanged. */
export function disconnectWearableAccessInFitAI(): Promise<WearableAccessStateWriteResult> {
  return setWearableAccessEnabled(false);
}

/** Re-enables FitAI access. Existing Health Connect permissions are still checked separately. */
export function reconnectWearableAccessInFitAI(): Promise<WearableAccessStateWriteResult> {
  return setWearableAccessEnabled(true);
}
