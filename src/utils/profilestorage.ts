import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  ProfileDetails,
  ProfileTargets,
  ProfileResponse,
} from "@/services/profileservice";

export type {
  Gender,
  FitnessGoal,
  ActivityLevel,
  PreferredWorkoutTime,
  ExperienceLevel,
  WorkoutLocation,
  DietPreference,
  ProfileDetails,
  ProfileTargets,
  ProfileResponse,
} from "@/services/profileservice";

export interface CachedProfile {
  email: string;
  details: Partial<ProfileDetails> | null;
  targets: ProfileTargets | null;
  onboardingCompleted: boolean;
}

const ACTIVE_EMAIL_KEY = "@fittrack_active_email";
const profileKey = (email: string) =>
  `@fittrack_profile:${email.trim().toLowerCase()}`;

export const profileStorage = {
  async setActiveEmail(email: string): Promise<void> {
    await AsyncStorage.setItem(ACTIVE_EMAIL_KEY, email.trim().toLowerCase());
  },

  async getActiveEmail(): Promise<string | null> {
    return AsyncStorage.getItem(ACTIVE_EMAIL_KEY);
  },

  async clearActiveEmail(): Promise<void> {
    await AsyncStorage.removeItem(ACTIVE_EMAIL_KEY);
  },

  async saveBasicInfo(email: string, fullName: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    const existing = await this.getCachedProfile(cleanEmail);

    const updated: CachedProfile = {
      email: cleanEmail,
      details: {
        ...(existing?.details ?? {}),
        fullName: fullName.trim(),
      },
      targets: existing?.targets ?? null,
      onboardingCompleted: existing?.onboardingCompleted ?? false,
    };

    await AsyncStorage.setItem(profileKey(cleanEmail), JSON.stringify(updated));
    await this.setActiveEmail(cleanEmail);
  },

  async saveProfileResponse(
    email: string,
    response: ProfileResponse
  ): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    const updated: CachedProfile = {
      email: cleanEmail,
      details: response.details,
      targets: response.targets,
      onboardingCompleted: response.onboardingCompleted,
    };

    await AsyncStorage.setItem(profileKey(cleanEmail), JSON.stringify(updated));
    await this.setActiveEmail(cleanEmail);
  },

  async getCachedProfile(email: string): Promise<CachedProfile | null> {
    try {
      const raw = await AsyncStorage.getItem(profileKey(email));
      if (!raw) return null;
      return JSON.parse(raw) as CachedProfile;
    } catch {
      return null;
    }
  },

  async isProfileComplete(email: string): Promise<boolean> {
    const cached = await this.getCachedProfile(email);
    return Boolean(cached?.onboardingCompleted);
  },
};
