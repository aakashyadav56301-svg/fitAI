import { api } from "./planservice";

export type ChatAttachment = {
  type: "image" | "video" | "youtube_search" | "source";
  url: string;
  title: string;
  groupTitle?: string;
};
export type Message = {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  metadata?: { attachments?: ChatAttachment[]; [key: string]: unknown };
};
export type Conversation = { id: string; title: string; updated_at?: string };

export type ActionStatus = "pending" | "confirmed" | "rejected" | "executed" | "expired" | "failed";

export type PlanMeal = {
  id: string;
  slot: string;
  recipeId: string;
  title: string;
  servings: number;
  nutrition: { calories: number; proteinG: number; carbsG: number; fatG: number };
};

export type PlanDay = {
  date?: string;
  day: string;
  meals?: PlanMeal[];
  totals?: { calories: number; proteinG: number; carbsG: number; fatG: number };
};

export type DietPlanData = {
  targets: { calories: number; proteinG: number; carbsG: number; fatG: number; waterMl: number };
  days: PlanDay[];
  warnings: string[];
};

export type WorkoutItem = {
  id: string;
  exerciseId: string;
  slug: string;
  name: string;
  kind: "strength" | "cardio" | "mobility";
  equipment: string;
  primaryMuscles: string[];
  sets?: number;
  reps?: string;
  restSeconds?: number;
  durationMinutes?: number;
  holdSeconds?: number;
};

export type WorkoutDay = {
  date?: string;
  day: string;
  type: "workout" | "rest" | "mobility";
  focus: string;
  estMinutes: number;
  items: WorkoutItem[];
};

export type WorkoutPlanData = {
  split: string;
  daysPerWeek: number;
  days: WorkoutDay[];
  warnings: string[];
};

export type PlanProposal = {
  diet: DietPlanData;
  workout: WorkoutPlanData;
};

export type PendingAction = {
  id: string;
  action_name: string;
  status: ActionStatus;
  payload: Record<string, unknown>;
  expires_at: string | null;
  execution_result: Record<string, unknown> | null;
};

export type ChatAction = {
  type: "proposal";
  actionId: string;
  actionName: string;
  status: ActionStatus;
  expiresAt: string | null;
  proposal: PlanProposal;
};

export type ChatSource = { title: string; uri: string };

type ChatResponse = {
  conversationId: string;
  reply: string;
  assistantMessage?: Message;
  action?: ChatAction | null;
  sources?: ChatSource[];
  attachments?: ChatAttachment[];
};

export const CoachService = {
  send: (message: string, conversationId?: string) =>
    api<ChatResponse>("/ai/chat", "POST", {
      message,
      conversationId,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  // The exact list and detail shapes are not confirmed, so accept the likely ones
  list: async (): Promise<Conversation[]> => {
    const r = await api("/ai/conversations");
    return Array.isArray(r) ? r : r.conversations ?? r.items ?? [];
  },
  messages: async (id: string): Promise<Message[]> => {
    const r = await api(`/ai/conversations/${id}`);
    return r.messages ?? r.conversation?.messages ?? [];
  },
  rename: (id: string, title: string) => api(`/ai/conversations/${id}`, "PATCH", { title }),
  archive: (id: string) => api(`/ai/conversations/${id}`, "DELETE"),
  confirmAction: (actionId: string) => api<PendingAction>(`/ai/actions/${actionId}/confirm`, "POST"),
  rejectAction: (actionId: string) => api<PendingAction>(`/ai/actions/${actionId}/reject`, "POST"),
};