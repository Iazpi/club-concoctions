import type { ShoppingItem, ShoppingListKind } from "@/lib/store";

const LABELS: Record<ShoppingListKind, string> = { bodega: "Bodeguero", menaje: "Menaje" };

export function shoppingMessage(added: string[], items: ShoppingItem[]): string {
  const pending = items.filter((item) => !item.bought).sort((a, b) => b.createdAt - a.createdAt);
  const sections = (["bodega", "menaje"] as const).map((list) => {
    const entries = pending.filter((item) => (item.list ?? "menaje") === list);
    return `${LABELS[list]}:\n${entries.length ? entries.map((item) => `• ${item.name}${item.qty ? ` — ${item.qty}` : ""}`).join("\n") : "Sin artículos pendientes."}`;
  });
  return `Hola, he añadido a la lista de la compra de Barro CB lo siguiente:\n${added.map((name) => `• ${name}`).join("\n")}\n\nPor tanto, la lista de la compra al completo quedaría de la siguiente manera (solo pendientes):\n\n${sections.join("\n\n")}\n\nGracias.`;
}