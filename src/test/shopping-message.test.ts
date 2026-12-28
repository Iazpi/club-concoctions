import { describe, expect, it } from "vitest";
import { shoppingMessage } from "@/lib/shopping-message";
import type { ShoppingItem } from "@/lib/store";

const item = (name: string, createdAt: number, list?: "bodega" | "menaje", bought = false): ShoppingItem => ({
  id: name, name, createdAt, list, bought, addedBy: "", category: "Otros",
});

describe("aviso de compras completo", () => {
  it("incluye los nuevos y los pendientes de ambos apartados, separados y con los más recientes primero", () => {
    const message = shoppingMessage(["Papel WC"], [item("Vino", 1, "bodega"), item("Servilletas", 2, "menaje"), item("Cerveza", 3, "bodega"), item("Papel WC", 4, "menaje")]);
    expect(message).toContain("lo siguiente:\n• Papel WC\n\n");
    expect(message).toContain("Bodeguero:\n• Cerveza\n• Vino\n\nMenaje:\n• Papel WC\n• Servilletas");
  });
  it("excluye los comprados y trata los artículos antiguos sin apartado como Menaje", () => {
    const message = shoppingMessage(["Jabón"], [item("Comprado", 9, "bodega", true), item("Jabón", 1)]);
    expect(message).not.toContain("Comprado");
    expect(message).toContain("Menaje:\n• Jabón");
    expect(message).toContain("Bodeguero:\nSin artículos pendientes.");
  });
  it("conserva las cantidades indicadas", () => {
    expect(shoppingMessage(["Agua"], [{ ...item("Agua", 1, "bodega"), qty: "2 cajas" }])).toContain("• Agua — 2 cajas");
  });
});