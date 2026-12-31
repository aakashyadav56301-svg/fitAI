import { apiGet, Params } from "./apiclient";

export type Page<T> = { items: T[]; total: number; limit: number; offset: number };
export type Nutrition = { calories: number; proteinG: number; carbsG: number; fatG: number };

export type Exercise = {
  id: string; slug: string; name: string; category: string; level: string;
  equipment: string | null; primaryMuscles: string[]; secondaryMuscles: string[];
  images: string[]; videoUrl: string | null; instructions?: string[];
};
export type Food = {
  id: string; name: string; per100g?: Nutrition;
  servings?: { label: string; grams: number }[]; // assumed shape
};
export type Recipe = {
  id: string; slug: string; title: string; description: string; mealType: string;
  prepMinutes: number; cookMinutes: number; imageUrl: string | null;
  nutritionPerServing: Nutrition; steps?: string[];
  ingredients?: { food: { name: string }; grams: number; note?: string }[];
};

export const CatalogService = {
  exercises: (p: Params) => apiGet<Page<Exercise>>("/exercises", p),
  recommended: (p: Params) => apiGet<Page<Exercise>>("/exercises/recommended", p),
  exercise: (id: string) => apiGet<Exercise>(`/exercises/${id}`),
  foods: (p: Params) => apiGet<Page<Food>>("/foods", p),
  food: (id: string) => apiGet<Food>(`/foods/${id}`),
  recipes: (p: Params) => apiGet<Page<Recipe>>("/recipes", p),
  recipe: (id: string) => apiGet<Recipe>(`/recipes/${id}`),
  // AI-generated content for this user's profile (generated on first use, refresh=1 regenerates)
  aiExercises: (p: Params) => apiGet<Page<Exercise>>("/exercises/ai", p),
  aiFoods: (p: Params) => apiGet<Page<Food>>("/foods/ai", p),
  aiRecipes: (p: Params) => apiGet<Page<Recipe>>("/recipes/ai", p),
};