// src/settings/settings.ts
export type TextSize = "normal" | "large" | "xlarge";
export type RoundingMode = "normal" | "up" | "down";

export type AppSettings = {
  darkMode: boolean;
  haptics: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  textSize: TextSize;

  // cálculo
  decimals: number; // 0..6
  rounding: RoundingMode;
};

export const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  haptics: true,
  reduceMotion: false,
  highContrast: false,
  textSize: "normal",
  decimals: 2,
  rounding: "normal",
};

export function textScale(size: TextSize): number {
  if (size === "xlarge") return 1.25;
  if (size === "large") return 1.12;
  return 1;
}
