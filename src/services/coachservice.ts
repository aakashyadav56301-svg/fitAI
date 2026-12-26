import { api } from "./planservice";

export type Message = { id: string; role: "user" | "assistant" | "tool"; content: string };
export type Conversation = { id: string; title: string; updated_at?: string };
type ChatResponse = { conversationId: string; reply: string; assistantMessage?: Message };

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
};