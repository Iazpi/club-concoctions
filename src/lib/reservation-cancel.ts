import type { Reservation } from "@/lib/store";

/** Una reserva ocupa (o puede ocupar) su franja mientras no esté rechazada ni cancelada. */
export function isActiveReservation(r: Reservation): boolean {
  return r.status === "pendiente" || r.status === "aprobada";
}

export function canRequestCancellation(r: Reservation): boolean {
  return isActiveReservation(r) && !r.cancelRequest;
}

/** Deja la reserva como está (la franja sigue ocupada) y anota la petición. */
export function withCancelRequest(r: Reservation, reason: string, now: number): Reservation {
  if (!canRequestCancellation(r)) return r;
  const { cancelRejectedAt: _old, ...rest } = r;
  return { ...rest, cancelRequest: { reason: reason.trim().slice(0, 200), requestedAt: now } };
}

/** El administrador acepta (la franja queda libre) o rechaza (la reserva se mantiene). */
export function withCancelResolved(r: Reservation, accept: boolean, now: number): Reservation {
  if (!r.cancelRequest) return r;
  if (accept) {
    return { ...r, status: "cancelada", resolvedAt: now, cancelReason: r.cancelRequest.reason };
  }
  const { cancelRequest: _req, ...rest } = r;
  return { ...rest, cancelRejectedAt: now };
}
