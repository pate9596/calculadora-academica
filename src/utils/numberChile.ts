// utils/numberChile.ts

// 1) Convierte un string "chileno" a número para calcular
//    "1.234,56" -> 1234.56
//    "10.000"   -> 10000
export function parseCLNumber(input: string): number | null {
  const s = input.trim();
  if (!s) return 0;

  // deja solo dígitos, punto, coma y signo
  if (!/^[0-9.,\-+]+$/.test(s)) return null;

  // miles fuera (.)
  const noThousands = s.replaceAll(".", "");
  // decimal a punto
  const normalized = noThousands.replaceAll(",", ".");

  // valida forma final
  if (!/^[\-+]?\d+(\.\d+)?$/.test(normalized)) return null;

  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

// 2) Formatea un número a estilo CL: miles con "." y decimal con ","
export function formatCLNumber(value: number, decimals: number): string {
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);

  // fixed para controlar decimales
  const fixed = abs.toFixed(decimals); // "1234.50"
  const [intPart, decPart] = fixed.split(".");

  // miles con puntos
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  // decimales con coma
  if (decimals > 0) return `${sign}${withThousands},${decPart}`;
  return `${sign}${withThousands}`;
}
