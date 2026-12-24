import { tokenStorage } from "@/utils/tokenstorage";

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

export type Params = Record<string, string | number | boolean | undefined>;

export async function apiGet<T>(path: string, params: Params = {}): Promise<T> {
  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");

  // Assumes the session has an accessToken field
  const session = await tokenStorage.getSession();
  const res = await fetch(`${BASE_URL}${path}${query ? `?${query}` : ""}`, {
    headers: { Authorization: `Bearer ${session?.accessToken}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const code = body?.code ?? body?.error?.code;
    throw new ApiError(res.status, body?.message ?? `Request failed (${res.status})`, code);
  }
  return body as T;
}