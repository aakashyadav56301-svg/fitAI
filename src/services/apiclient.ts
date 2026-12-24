import { CONFIG } from "@/constants/config";
import { authenticatedRequest } from "@/services/authservices";

export const BASE_URL = CONFIG.API_BASE_URL;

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

  try {
    return await authenticatedRequest<T>(`${path}${query ? `?${query}` : ""}`, "GET");
  } catch (error) {
    const e = error as Error & { status?: number; code?: string };
    throw new ApiError(e.status ?? 0, e.message ?? "Request failed", e.code);
  }
}
