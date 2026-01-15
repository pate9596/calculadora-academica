import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppSettings, DEFAULT_SETTINGS, clampDecimals } from "./settings";

const KEY = "app_settings_v1";

function sanitize(input: any): AppSettings {
  const s: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(typeof input === "object" && input ? input : {}),
  };

  s.decimals = clampDecimals(Number(s.decimals));
  if (s.decimalSeparator !== "comma" && s.decimalSeparator !== "dot") s.decimalSeparator = DEFAULT_SETTINGS.decimalSeparator;
  if (s.rounding !== "normal" && s.rounding !== "up" && s.rounding !== "down") s.rounding = DEFAULT_SETTINGS.rounding;
  if (s.textSize !== "normal" && s.textSize !== "large" && s.textSize !== "xlarge") s.textSize = DEFAULT_SETTINGS.textSize;

  // booleans
  s.darkMode = !!s.darkMode;
  s.haptics = !!s.haptics;
  s.reduceMotion = !!s.reduceMotion;
  s.highContrast = !!s.highContrast;
  s.simplifyFractions = !!s.simplifyFractions;

  return s;
}

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitize(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(next: AppSettings) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
}

export async function resetSettings() {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}
