import { authenticatedRequest } from "@/services/authservices";

export type Gender = "male" | "female" | "other";

export type FitnessGoal =
  | "lose_fat"
  | "build_muscle"
  | "maintain"
  | "get_fitter";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "very_active";

export type PreferredWorkoutTime =
  | "morning"
  | "afternoon"
  | "evening"
  | "flexible";

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export type WorkoutLocation = "gym" | "home" | "outdoor";

export type DietPreference =
  | "vegetarian"
  | "eggetarian"
  | "non_vegetarian"
  | "vegan"
  | "no_preference";

export interface ProfileDetails {
  fullName: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  goal: FitnessGoal;
  targetWeightKg?: number;
  activityLevel: ActivityLevel;
  wakeTime?: string;
  sleepTime?: string;
  preferredWorkoutTime?: PreferredWorkoutTime;
  mealsPerDay?: number;
  experience: ExperienceLevel;
  daysPerWeek: number;
  workoutLocation?: WorkoutLocation;
  equipment?: string[];
  allergies?: string[];
  injuries?: string[];
  dietPreference: DietPreference;
}

export interface ProfileTargets {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  tdee: number;
  calorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  notes: string[];
}

export interface ProfileResponse {
  details: ProfileDetails | null;
  targets: ProfileTargets | null;
  onboardingCompleted: boolean;
}

export const ProfileService = {
  getProfile() {
    return authenticatedRequest<ProfileResponse>("/profile", "GET");
  },

  updateProfile(details: ProfileDetails) {
    return authenticatedRequest<{
      details: ProfileDetails;
      targets: ProfileTargets;
      onboardingCompleted: true;
    }>("/profile", "PUT", details);
  },
};
