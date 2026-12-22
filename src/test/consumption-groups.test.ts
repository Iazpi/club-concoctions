import { describe, expect, it } from "vitest";
import { groupLines } from "@/lib/consumption-groups";

const line = (id: string, productId: string, unitPrice: number, qty = 1, ts = 0) => ({
  id,
  productId,
  unitPrice,
  qty,
  ts,
});

describe("agrupar consumiciones de un asistente", () => {
  it("varias botellas compartidas del mismo producto salen en una línea con sus unidades y el importe sumado", () => {
    const items = [
      line("a", "bot-casa", 2.25, 1, 1), // 9 € entre 4
      line("b", "agua-gr", 0.25, 1, 2),
      line("c", "bot-casa", 1.5, 1, 3), // 9 € entre 6
      line("d", "bot-casa", 2.25, 1, 4),
    ];
    const groups = groupLines(items, () => true);
    expect(groups).toHaveLength(2);
    const vino = groups[0]!;
    expect(vino.productId).toBe("bot-casa");
    expect(vino.units).toBe(3);
    expect(vino.total).toBeCloseTo(6);
    expect(vino.last.id).toBe("d");
  });

  it("no mezcla la parte compartida con la individual del mismo producto", () => {
    const items = [line("a", "bot-casa", 9, 1, 1), line("b", "bot-casa", 3, 1, 2)];
    const groups = groupLines(items, (l) => l.unitPrice < 9);
    expect(groups.map((g) => [g.shared, g.units, g.total])).toEqual([
      [false, 1, 9],
      [true, 1, 3],
    ]);
  });

  it("suma las unidades de líneas individuales repetidas", () => {
    const groups = groupLines(
      [line("a", "cana", 1, 2, 1), line("b", "cana", 1, 1, 2)],
      () => false,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]!.units).toBe(3);
    expect(groups[0]!.total).toBe(3);
  });
});
