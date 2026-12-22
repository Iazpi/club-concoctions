import { describe, expect, it } from "vitest";
import { SHAREABLE_IDS } from "@/lib/catalog";

describe("botellas repartibles entre asistentes", () => {
  it("la botella de sidra se puede repartir, igual que el resto de botellas", () => {
    for (const id of ["sidra", "bot-casa", "bot-premium", "cava", "taittinger", "veuve"]) {
      expect(SHAREABLE_IDS.has(id)).toBe(true);
    }
  });

  it("una consumición individual no se reparte", () => {
    expect(SHAREABLE_IDS.has("cana")).toBe(false);
  });
});
