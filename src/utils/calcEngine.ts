export function calculate(expression: string): string {
  try {
    const sanitized = expression.replace(/÷/g, "/").replace(/×/g, "*");
    const result = Function(`return ${sanitized}`)();
    return Number.isFinite(result) ? result.toString() : "Error";
  } catch {
    return "Error";
  }
}
