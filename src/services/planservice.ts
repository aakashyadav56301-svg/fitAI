import { tokenStorage } from "@/utils/tokenstorage";
import { ApiError, BASE_URL } from "./apiclient";

export const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export async function api<T = any>(path: string, method = "GET", body?: object): Promise<T> {
  const session = await tokenStorage.getSession();
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${session?.accessToken}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const json: any = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, json?.message ?? json?.error?.message ?? `Request failed (${res.status})`, json?.code ?? json?.error?.code);
  }
  return json as T;
}