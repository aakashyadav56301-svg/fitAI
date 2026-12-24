import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "@fittrack_daily_log";
export type Day = { water: number; meals: Record<string, number>; handled?: string[] };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export async function readLog(): Promise<Record<string, Day>> {
  return JSON.parse((await AsyncStorage.getItem(KEY)) ?? "{}");
}

let queue: Promise<unknown> = Promise.resolve();
function update(change: (day: Day) => void) {
  const next = queue.then(async () => {
    const log = await readLog();
    const day = (log[dayKey()] ??= { water: 0, meals: {} });
    change(day);
    await AsyncStorage.setItem(KEY, JSON.stringify(log));
    return day;
  });
  queue = next.catch(() => {});
  return next;
}

// notificationId stops the same reminder being counted twice
export const addWater = (ml: number, notificationId?: string) =>
  update((d) => {
    if (notificationId) {
      if (d.handled?.includes(notificationId)) return;
      d.handled = [...(d.handled ?? []), notificationId];
    }
    d.water = Math.max(0, d.water + ml);
  });

export const logMeal = (id: string, calories: number | null) =>
  update((d) => {
    if (calories === null) delete d.meals[id];
    else d.meals[id] = calories;
  });

export const clearMeals = () => update((d) => { d.meals = {}; });

export const caloriesOf = (day?: Day) =>
  Math.round(Object.values(day?.meals ?? {}).reduce((a, b) => a + b, 0));