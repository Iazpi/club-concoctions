import { describe, expect, it, vi } from "vitest";
import { splitExpense, parseExpenseAmount } from "@/lib/other-expenses";
import { normalizeProduct, PRODUCTS } from "@/lib/catalog";

vi.mock("@/lib/shared-state.functions", () => ({ saveSharedState: vi.fn(async () => ({ ok: true })), getSharedState: vi.fn() }));
import { createEvent, addAttendee, addOtherExpense, getState, removeSharedGroup, setEventClosed, deleteEvent } from "@/lib/store";

it("guarda el gasto en las cuentas elegidas, lo elimina en conjunto y no modifica eventos cerrados", () => {
  const id = createEvent("Prueba", "2026-12-26", true);
  addAttendee(id, "Cata", true);
  addAttendee(id, "Edu", true);
  const event = () => getState().events.find((e) => e.id === id)!;
  const [cata, edu] = event().attendees;
  expect(event().consumptions.map((c) => c.unitPrice)).toEqual([1, 1]);
  addOtherExpense(id, "Comida", [cata!.id, edu!.id, cata!.id, "inexistente"], 10, "total");
  const costs = event().consumptions.filter((c) => c.expenseName);
  expect(costs.map((c) => c.unitPrice)).toEqual([5, 5]);
  expect(costs.map((c) => c.attendeeId)).toEqual([cata!.id, edu!.id]);
  removeSharedGroup(id, costs[0]!.id);
  expect(event().consumptions).toHaveLength(2);
  addOtherExpense(id, "Menú", [edu!.id], 20, "per-person");
  expect(event().consumptions.filter((c) => c.expenseName).map((c) => c.unitPrice)).toEqual([20]);
  setEventClosed(id, true);
  addOtherExpense(id, "Extra", [cata!.id], 10, "total");
  expect(event().consumptions).toHaveLength(3);
  deleteEvent(id);
});

describe("Otros: gastos pagados por la sociedad", () => {
  it("reparte el total entre las personas elegidas", () => {
    expect(splitExpense(180, 3, "total")).toEqual([60, 60, 60]);
    expect(splitExpense(180, 1, "total")).toEqual([180]);
  });
  it("aplica el importe por persona sin dividirlo", () => {
    expect(splitExpense(20, 3, "per-person")).toEqual([20, 20, 20]);
  });
  it("conserva todos los céntimos del total", () => {
    expect(splitExpense(10, 3, "total")).toEqual([3.34, 3.33, 3.33]);
  });
  it("no admite gastos inválidos o sin asistentes", () => {
    expect(splitExpense(10, 0, "total")).toEqual([]);
    expect(splitExpense(-10, 2, "total")).toEqual([]);
    expect(splitExpense(NaN, 2, "total")).toEqual([]);
    expect(parseExpenseAmount("12,50")).toBe(12.5);
    expect(parseExpenseAmount("12.50")).toBe(12.5);
    expect(parseExpenseAmount("12foo")).toBeNaN();
  });
  it("mantiene el servicio por comensal y muestra la categoría antigua como Otros", () => {
    const service = PRODUCTS.find((p) => p.id === "comensal")!;
    expect(service.socio).toBe(1);
    expect(service.noSocio).toBe(1);
    expect(normalizeProduct({ ...service, category: "COMIDAS Y CENAS" as typeof service.category }).category).toBe("OTROS");
  });
});
