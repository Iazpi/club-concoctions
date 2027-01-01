import { describe, expect, it, vi } from "vitest";
import { cleaningShares, withCleaningExemption } from "@/lib/cleaning";
vi.mock("@/lib/shared-state.functions", () => ({ saveSharedState: vi.fn(async () => ({ ok: true })), getSharedState: vi.fn() }));
import { addAttendee, createEvent, deleteEvent, getState, setAttendeeCleaningExempt, type Event } from "@/lib/store";

function fixture(count = 3): Event {
  return { id: "event", name: "Cena", date: "2027-01-01", splitCleaning: true, closed: false,
    attendees: Array.from({ length: count }, (_, i) => ({ id: String(i), name: `Socio ${i}`, socio: true })),
    consumptions: [{ id: "drink", attendeeId: "0", productId: "sidra", unitPrice: 3, qty: 1, ts: 1 }] };
}

describe("limpieza por asistente", () => {
  it("incluye por defecto a los asistentes de eventos existentes", () => {
    expect(cleaningShares(fixture())).toEqual({ "0": 8, "1": 8, "2": 8 });
  });
  it("quita la limpieza sin cambiar bebidas y redistribuye los 24 €", () => {
    const event = fixture();
    const next = withCleaningExemption(event, "2", true);
    expect(cleaningShares(next)).toEqual({ "0": 12, "1": 12 });
    expect(next.consumptions).toEqual(event.consumptions);
    expect(next.attendees).toHaveLength(3);
  });
  it("permite excluir varias personas y volver a incluirlas", () => {
    const next = withCleaningExemption(withCleaningExemption(fixture(), "2", true), "1", true);
    expect(cleaningShares(next)).toEqual({ "0": 24 });
    expect(cleaningShares(withCleaningExemption(next, "2", false))).toEqual({ "0": 12, "2": 12 });
  });
  it("conserva exactamente 2400 céntimos cuando el reparto no es exacto", () => {
    const shares = Object.values(cleaningShares(fixture(7)));
    expect(shares.map((s) => Math.round(s * 100))).toEqual([343, 343, 343, 343, 343, 343, 342]);
    expect(shares.reduce((sum, s) => sum + Math.round(s * 100), 0)).toBe(2400);
  });
  it("no permite excluir al último pagador ni cambiar eventos cerrados", () => {
    const event = fixture(1);
    expect(withCleaningExemption(event, "0", true)).toBe(event);
    const closed = { ...fixture(), closed: true };
    expect(withCleaningExemption(closed, "0", true)).toBe(closed);
  });
  it("no cobra limpieza cuando el evento no la reparte", () => {
    expect(cleaningShares({ ...fixture(), splitCleaning: false })).toEqual({});
  });
  it("guarda la exclusión y la conserva al añadir nuevos asistentes", () => {
    const id = createEvent("Prueba limpieza", "2027-01-01", false, true);
    const event = () => getState().events.find((e) => e.id === id)!;
    addAttendee(id, "Cata", true);
    addAttendee(id, "Edu", true);
    const edu = event().attendees[1]!;
    setAttendeeCleaningExempt(id, edu.id, true);
    addAttendee(id, "Leo", true);
    expect(event().attendees.find((a) => a.id === edu.id)?.cleaningExempt).toBe(true);
    expect(Object.values(cleaningShares(event()))).toEqual([12, 12]);
    deleteEvent(id);
  });
});