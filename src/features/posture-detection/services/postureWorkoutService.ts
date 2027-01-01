import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "@/services/planservice";
import type { WorkoutSessionSummary } from "../hooks/useWorkoutSession";

const PENDING_KEY = "@fitai_pending_posture_workouts_v1";
let storageQueue = Promise.resolve();

function withStorageLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(operation, operation);
  storageQueue = next.then(() => undefined, () => undefined);
  return next;
}

export interface PostureWorkoutRequest {
  clientSessionId: string;
  exercise: "squat";
  date: string;
  reps: number;
  durationSeconds: number;
  correctSamples: number;
  incorrectSamples: number;
}

export interface SavedPostureWorkout {
  id: string;
  clientSessionId: string;
  exercise: "squat";
  date: string;
  reps: number;
  durationSeconds: number;
  postureAccuracyPercent: number | null;
  correctSamples: number;
  incorrectSamples: number;
  savedAt: string;
}

interface SaveResponse {
  summary: SavedPostureWorkout;
}

export type PostureWorkoutSaveResult =
  | { status: "saved"; summary: SavedPostureWorkout }
  | { status: "pending"; message: string; locallyStored: true }
  | { status: "local-error"; message: string; locallyStored: false };

const toRequest = (summary: WorkoutSessionSummary): PostureWorkoutRequest => ({
  clientSessionId: summary.clientSessionId,
  exercise: "squat",
  date: summary.date,
  reps: summary.reps,
  durationSeconds: summary.durationSeconds,
  correctSamples: summary.correctSamples,
  incorrectSamples: summary.incorrectSamples,
});

async function readPending(): Promise<PostureWorkoutRequest[]> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value as PostureWorkoutRequest[] : [];
  } catch {
    return [];
  }
}

async function writePending(summaries: PostureWorkoutRequest[]) {
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(summaries));
}

async function enqueue(summary: PostureWorkoutRequest) {
  return withStorageLock(async () => {
    const pending = await readPending();
    if (!pending.some((item) => item.clientSessionId === summary.clientSessionId)) {
      pending.push(summary);
      await writePending(pending);
    }
  });
}

async function removePending(clientSessionId: string) {
  return withStorageLock(async () => {
    const pending = await readPending();
    await writePending(pending.filter((item) => item.clientSessionId !== clientSessionId));
  });
}

async function postSummary(summary: PostureWorkoutRequest): Promise<SavedPostureWorkout> {
  const response = await api<SaveResponse>("/tracking/posture-workouts", "POST", summary);
  return response.summary;
}

export async function savePostureWorkoutSummary(summary: WorkoutSessionSummary): Promise<PostureWorkoutSaveResult> {
  const request = toRequest(summary);
  let locallyStored = false;
  try {
    await enqueue(request);
    locallyStored = true;
  } catch {
    // Keep trying the network; the completed summary remains in screen state if storage is unavailable.
  }

  try {
    const saved = await postSummary(request);
    if (locallyStored) await removePending(request.clientSessionId);
    return { status: "saved", summary: saved };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Workout summary could not be uploaded.";
    return locallyStored
      ? { status: "pending", message, locallyStored: true }
      : { status: "local-error", message, locallyStored: false };
  }
}

export async function syncPendingPostureWorkouts(): Promise<number> {
  const pending = await readPending();
  let synced = 0;
  for (const summary of pending) {
    try {
      await postSummary(summary);
      await removePending(summary.clientSessionId);
      synced += 1;
    } catch {
      break;
    }
  }
  return synced;
}
