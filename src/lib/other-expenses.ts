export type ExpenseMode = "total" | "per-person";

// Asigna los céntimos sobrantes a las primeras personas: la suma coincide con el gasto.
export function splitExpense(amount: number, count: number, mode: ExpenseMode): number[] {
  const cents = Math.round((amount + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0 || !Number.isInteger(count) || count <= 0) return [];
  if (mode === "per-person") return Array.from({ length: count }, () => cents / 100);
  const base = Math.floor(cents / count);
  const remainder = cents % count;
  return Array.from({ length: count }, (_, index) => (base + (index < remainder ? 1 : 0)) / 100);
}

export function parseExpenseAmount(text: string): number {
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(text.trim())) return NaN;
  return Number(text.trim().replace(",", "."));
}
