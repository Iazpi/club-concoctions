export type Season = "navidad" | null;

/** Navidad: del 1 de diciembre al 6 de enero (ambos incluidos). */
export function getSeason(date: Date = new Date()): Season {
  const m = date.getMonth();
  const d = date.getDate();
  if (m === 11 || (m === 0 && d <= 6)) return "navidad";
  return null;
}
