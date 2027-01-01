
import { CONFIG } from "@/constants/config";
import {
  tokenStorage,
  type Session,
} from "@/utils/tokenstorage";

const BASE_URL = CONFIG.API_BASE_URL;

export interface AuthUser {
  id: string;
  email: string;
  emailVerified?: boolean;
  createdAt?: string;
  onboardingCompleted?: boolean;
}

interface ApiErrorBody {
  code?: string;
  message?: string;
  details?: Array<{
    field?: string;
    message?: string;
    attemptsLeft?: number;
    retryAfterSeconds?: number;
  }>;
}

export class AuthError extends Error {
  code?: string;
  status?: number;
  details?: ApiErrorBody["details"];

  constructor(
    message: string,
    status?: number,
    body?: ApiErrorBody
  ) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = body?.code;
    this.details = body?.details;
  }
}

async function request<T>(
  endpoint: string,
  method: string,
  body?: unknown
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    });
  } catch {
    throw new Error(
      "Unable to connect to the server. Check your network and backend."
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new AuthError(
      data.message || "Something went wrong.",
      response.status,
      data
    );
  }

  return data as T;
}

export async function authenticatedRequest<T>(
  endpoint: string,
  method: string,
  body?: unknown
): Promise<T> {
  const accessToken = await tokenStorage.getAccessToken();

  if (!accessToken) {
    throw new AuthError("Please log in again.", 401, {
      code: "SESSION_EXPIRED",
    });
  }

  const send = (token: string) =>
    fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    });

  let response: Response;

  try {
    response = await send(accessToken);
  } catch {
    throw new Error("Unable to connect to the server.");
  }

  if (response.status === 401) {
    const refreshToken = await tokenStorage.getRefreshToken();

    if (!refreshToken) {
      await tokenStorage.clearSession();
      throw new AuthError("Please log in again.", 401, {
        code: "SESSION_EXPIRED",
      });
    }

    try {
      const refreshed = await request<Session>(
        "/auth/refresh",
        "POST",
        { refreshToken }
      );

      await tokenStorage.saveSession(refreshed);

      // Retry the original request exactly once.
      response = await send(refreshed.accessToken);
    } catch {
      await tokenStorage.clearSession();

      throw new AuthError("Your session has expired. Please log in again.", 401, {
        code: "SESSION_EXPIRED",
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new AuthError(
      data.message || "Something went wrong.",
      response.status,
      data
    );
  }

  return data as T;
}

export const AuthService = {
  // SIGNUP
  async signup(email: string, password: string, confirmPassword: string) {
    const result = await request<{
      session: Session;
      user: AuthUser;
      onboardingCompleted: boolean;
    }>("/auth/signup", "POST", {
      email: email.trim().toLowerCase(),
      password,
      confirmPassword,
    });

    await tokenStorage.saveSession(result.session);
    return result;
  },

  // LOGIN
  async login(email: string, password: string) {
    const result = await request<{
      otpRequired: boolean;
      email?: string;
      otpExpiresInSeconds?: number;
      session?: Session;
      user?: AuthUser;
      onboardingCompleted?: boolean;
    }>("/auth/login", "POST", {
      email: email.trim().toLowerCase(),
      password,
    });

    // Some backend configurations issue a session immediately instead of
    // requiring email OTP. Persist it before the app makes authenticated calls.
    if (!result.otpRequired) {
      if (!result.session?.accessToken || !result.session.refreshToken) {
        throw new AuthError(
          "The login response did not include a valid session.",
          502,
          { code: "INVALID_SESSION_RESPONSE" }
        );
      }
      await tokenStorage.saveSession(result.session);
    }

    return result;
  },

  // LOGIN OTP VERIFICATION
  async verifyLogin(email: string, code: string) {
    const result = await request<{
      session: Session;
      user: AuthUser;
      onboardingCompleted: boolean;
    }>("/auth/login/verify", "POST", {
      email: email.trim().toLowerCase(),
      code,
    });

    await tokenStorage.saveSession(result.session);
    return result;
  },

  // RESEND LOGIN OTP: backend requires email AND password
  resendLoginOtp(email: string, password: string) {
    return this.login(email, password);
  },

  // FORGOT PASSWORD (always returns generic 200 message)
  forgotPassword(email: string) {
    return request<{ message?: string }>(
      "/auth/password/forgot",
      "POST",
      { email: email.trim().toLowerCase() }
    );
  },

  // RESET PASSWORD
  resetPassword(
    email: string,
    code: string,
    password: string,
    confirmPassword: string
  ) {
    return request<{ message?: string }>(
      "/auth/password/reset",
      "POST",
      {
        email: email.trim().toLowerCase(),
        code,
        password,
        confirmPassword,
      }
    );
  },

  // CURRENT USER
  getMe() {
    return authenticatedRequest<AuthUser>(
      "/auth/me",
      "GET"
    );
  },

  // LOGOUT
  async logout() {
    try {
      await authenticatedRequest<void>(
        "/auth/logout",
        "POST"
      );
    } finally {
      await tokenStorage.clearSession();
    }
  },

  // BIOMETRIC CHALLENGE
  biometricChallenge(deviceId: string) {
    return request<{
      challengeId: string;
      nonce: string;
      expiresInSeconds: number;
    }>("/auth/biometric/challenge", "POST", {
      deviceId,
    });
  },

  // BIOMETRIC LOGIN
  async biometricLogin(
    deviceId: string,
    challengeId: string,
    signature: string
  ) {
    const result = await request<{
      session: Session;
      user: AuthUser;
      onboardingCompleted: boolean;
    }>("/auth/biometric/login", "POST", {
      deviceId,
      challengeId,
      signature,
    });

    await tokenStorage.saveSession(result.session);
    return result;
  },

  // BIOMETRIC ENROLLMENT
  enrollBiometric(
    deviceId: string,
    publicKey: string,
    deviceName?: string
  ) {
    return authenticatedRequest<{ enrolled: boolean }>(
      "/auth/biometric/enroll",
      "POST",
      { deviceId, deviceName, publicKey }
    );
  },

  // REMOVE BIOMETRIC DEVICE
  removeBiometricDevice(deviceId: string) {
    return authenticatedRequest<void>(
      `/auth/biometric/devices/${encodeURIComponent(deviceId)}`,
      "DELETE"
    );
  },
};
