import { tokenStorage } from "@/utils/tokenstorage";
import { ApiError, BASE_URL } from "./apiclient";

export const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const DEFAULT_TIMEOUT = 10_000;
const AI_TIMEOUT = 60_000; // AI chat can take longer
const PLAN_TIMEOUT = 180_000; // Plan generation (per-day AI calls, rate-limit waits, image search) takes minutes

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } catch (e: any) {
    if (e.name === "AbortError") {
      throw new ApiError(0, "Request timed out. Please check your connection and try again.");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export async function api<T = any>(path: string, method = "GET", body?: object, timeoutMs = DEFAULT_TIMEOUT): Promise<T> {
  const session = await tokenStorage.getSession();
  const isPlanGenerate = path.startsWith("/plans/generate");
  const isAiPath = path.startsWith("/ai/");
  const timeout = isPlanGenerate ? PLAN_TIMEOUT : isAiPath ? AI_TIMEOUT : timeoutMs;

  const res = await fetchWithTimeout(`${BASE_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${session?.accessToken}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  }, timeout);

  const json: any = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 429) {
      throw new ApiError(429, "Too many requests. Please wait a moment and try again.", "RATE_LIMITED");
    }
    throw new ApiError(res.status, json?.message ?? json?.error?.message ?? `Request failed (${res.status})`, json?.code ?? json?.error?.code);
  }
  return json as T;
}