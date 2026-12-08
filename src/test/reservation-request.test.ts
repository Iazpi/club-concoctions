import { describe, expect, it } from "vitest";
import { canSubmitReservation } from "@/lib/reservation-request";

describe("solicitudes de reserva", () => {
  it("permite reservar a un socio registrado", () => {
    expect(canSubmitReservation("Cata", "Cumpleaños", false)).toBe(true);
  });

  it("no permite reservar a una persona que no está en la lista de socios", () => {
    expect(canSubmitReservation("Invitado", "Cumpleaños", false)).toBe(false);
    expect(canSubmitReservation("", "Cumpleaños", false)).toBe(false);
  });
});
