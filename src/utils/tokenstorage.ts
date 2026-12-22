import * as SecureStore from "expo-secure-store";

export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

const ACCESS_TOKEN_KEY = "fittrack_access_token";
const REFRESH_TOKEN_KEY = "fittrack_refresh_token";
const EXPIRES_AT_KEY = "fittrack_expires_at";

export const tokenStorage = {
  async saveSession(session: Session): Promise<void> {
    await SecureStore.setItemAsync(
      ACCESS_TOKEN_KEY,
      session.accessToken
    );

    await SecureStore.setItemAsync(
      REFRESH_TOKEN_KEY,
      session.refreshToken
    );

    await SecureStore.setItemAsync(
      EXPIRES_AT_KEY,
      String(session.expiresAt)
    );
  },

  async getSession(): Promise<Session | null> {
    const accessToken =
      await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);

    const refreshToken =
      await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);

    const expiresAt =
      await SecureStore.getItemAsync(EXPIRES_AT_KEY);

    if (!accessToken || !refreshToken || !expiresAt) {
      return null;
    }

    return {
      accessToken,
      refreshToken,
      expiresAt: Number(expiresAt),
    };
  },

  async clearSession(): Promise<void> {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(EXPIRES_AT_KEY);
  },

  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
};