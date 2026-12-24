export const HOURS = [9, 12, 16, 20];

export const targetAt = (goal: number, index: number) =>
  Math.round((goal * (index + 1)) / HOURS.length);

// Latest slot that has started, or -1 before the first one
export const currentSlot = (hour = new Date().getHours()) =>
  HOURS.filter((h) => h <= hour).length - 1;