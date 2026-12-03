import { describe, it, expect } from "vitest";
import { getSeason } from "@/lib/season";

describe("getSeason", () => {
  it("navidad del 1 dic al 6 ene", () => {
    expect(getSeason(new Date(2026, 11, 1))).toBe("navidad");
    expect(getSeason(new Date(2027, 0, 6))).toBe("navidad");
  });
  it("fuera de fechas no hay tema", () => {
    expect(getSeason(new Date(2026, 10, 30))).toBe(null);
    expect(getSeason(new Date(2027, 0, 7))).toBe(null);
  });
});
