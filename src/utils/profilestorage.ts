import AsyncStorage from "@react-native-async-storage/async-storage";

export type Gender = "male" | "female" | "other";

export type FitnessGoal =
  | "lose_weight"
  | "build_muscle"
  | "stay_fit"
  | "improve_endurance";

export type ActivityLevel =
  | "sedentary"
  | "lightly_active"
  | "moderately_active"
  | "very_active";

export interface UserProfile {
  email: string;
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  activityLevel: ActivityLevel;
  completedAt: string;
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

  async saveBasicInfo(email: string, name: string): Promise<void> {
    const cleanEmail = email.trim().toLowerCase();
    const existing = await this.getProfile(cleanEmail);

    const updated: Partial<UserProfile> = {
      ...existing,
      email: cleanEmail,
      name: name.trim(),
    };

    await AsyncStorage.setItem(profileKey(cleanEmail), JSON.stringify(updated));
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    const cleanEmail = profile.email.trim().toLowerCase();
    const data: UserProfile = {
      ...profile,
      email: cleanEmail,
      name: profile.name.trim(),
    };

    await AsyncStorage.setItem(profileKey(cleanEmail), JSON.stringify(data));
    await this.setActiveEmail(cleanEmail);
  },

  async getProfile(email: string): Promise<Partial<UserProfile> | null> {
    try {
      const raw = await AsyncStorage.getItem(profileKey(email));
      if (!raw) return null;
      return JSON.parse(raw) as Partial<UserProfile>;
    } catch {
      return null;
    }
  },

  async isProfileComplete(email: string): Promise<boolean> {
    const profile = await this.getProfile(email);
    if (!profile) return false;

    return Boolean(
      profile.completedAt &&
        profile.age &&
        profile.gender &&
        profile.heightCm &&
        profile.weightKg &&
        profile.fitnessGoal &&
        profile.activityLevel
    );
  },
};
