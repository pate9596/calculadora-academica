import { AppSettings } from "../settings/settings";

export function roundWithMode(value: number, decimals: number, mode: AppSettings["rounding"]) {
  const factor = Math.pow(10, decimals);
  const x = value * factor;

  if (mode === "up") return Math.ceil(x) / factor;
  if (mode === "down") return Math.floor(x) / factor;

  // normal
  return Math.round(x) / factor;
}

export function formatNumberString(raw: string, settings: AppSettings) {
  // raw puede ser "Error" o "0" o "12.3"
  if (!raw || raw === "Error") return raw || "0";

  const n = Number(raw);
  if (!isFinite(n)) return raw;

  const fixed = roundWithMode(n, settings.decimals, settings.rounding).toFixed(settings.decimals);

  // siempre devuelve con punto decimal interno
  return fixed;
}

export function toInternalNumberString(input: string, settings: AppSettings) {
  // convierte "12,5" a "12.5" para operaciones internas
  return input.replace(",", ".");
}
