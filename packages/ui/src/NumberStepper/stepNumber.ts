export const stepNumber = (value: number, delta: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value + delta))
