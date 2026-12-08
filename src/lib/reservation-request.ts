import { SOCIOS } from "@/lib/catalog";

export function canSubmitReservation(socio: string, reason: string, blocked: boolean): boolean {
  return SOCIOS.includes(socio) && reason.trim().length > 0 && !blocked;
}
