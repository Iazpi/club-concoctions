import { describe, expect, it } from "vitest";
import type { Reservation } from "@/lib/store";
import {
  canRequestCancellation,
  isActiveReservation,
  withCancelRequest,
  withCancelResolved,
} from "@/lib/reservation-cancel";

const base: Reservation = {
  id: "r1",
  date: "2027-01-10",
  slot: "noche",
  name: "Cata",
  surname: "",
  reason: "Cena",
  status: "aprobada",
  createdAt: 1,
};

describe("cancelación de reservas", () => {
  it("solicitar la cancelación no libera la franja hasta que el administrador acepte", () => {
    const r = withCancelRequest(base, "  No puedo ir ", 100);
    expect(r.status).toBe("aprobada");
    expect(isActiveReservation(r)).toBe(true);
    expect(r.cancelRequest).toEqual({ reason: "No puedo ir", requestedAt: 100 });
    expect(canRequestCancellation(r)).toBe(false);
  });

  it("el motivo es opcional", () => {
    expect(withCancelRequest(base, "", 100).cancelRequest?.reason).toBe("");
  });

  it("si el administrador acepta, la reserva queda cancelada y la franja libre", () => {
    const r = withCancelResolved(withCancelRequest(base, "No puedo ir", 100), true, 200);
    expect(r.status).toBe("cancelada");
    expect(isActiveReservation(r)).toBe(false);
    expect(r.cancelReason).toBe("No puedo ir");
    expect(r.resolvedAt).toBe(200);
  });

  it("si el administrador rechaza, la reserva se mantiene y se puede volver a pedir", () => {
    const r = withCancelResolved(withCancelRequest(base, "No puedo ir", 100), false, 200);
    expect(r.status).toBe("aprobada");
    expect(r.cancelRequest).toBeUndefined();
    expect(r.cancelRejectedAt).toBe(200);
    expect(canRequestCancellation(r)).toBe(true);
  });

  it("no se puede pedir cancelar una reserva rechazada o ya cancelada", () => {
    expect(canRequestCancellation({ ...base, status: "rechazada" })).toBe(false);
    expect(canRequestCancellation({ ...base, status: "cancelada" })).toBe(false);
  });

  it("sin petición, resolver no cambia nada", () => {
    expect(withCancelResolved(base, true, 200)).toBe(base);
  });
});
