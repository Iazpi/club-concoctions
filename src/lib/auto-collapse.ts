// Tras apuntar una consumición, la cuenta del asistente se pliega sola
// pasado este tiempo, para que la lista de asistentes siga siendo corta.
export const AUTO_COLLAPSE_MS = 10_000;

/** Unidades apuntadas a cada asistente. */
export function unitsByAttendee(
  consumptions: { attendeeId: string; qty: number }[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of consumptions) out[c.attendeeId] = (out[c.attendeeId] ?? 0) + c.qty;
  return out;
}

/** Asistentes a los que se les ha añadido alguna unidad entre dos momentos. */
export function attendeesWithAdditions(
  prev: Record<string, number>,
  next: Record<string, number>,
): string[] {
  return Object.keys(next).filter((id) => (next[id] ?? 0) > (prev[id] ?? 0));
}
