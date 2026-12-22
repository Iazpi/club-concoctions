// Agrupa las líneas de consumo de un asistente para mostrarlas resumidas:
// una línea por producto (separando las compartidas de las individuales).

export interface GroupableLine {
  id: string;
  productId: string;
  unitPrice: number;
  qty: number;
  ts: number;
}

export interface LineGroup<T extends GroupableLine> {
  key: string;
  productId: string;
  shared: boolean;
  units: number;
  total: number;
  /** Líneas originales, de la más antigua a la más reciente */
  lines: T[];
  /** La línea añadida más recientemente */
  last: T;
}

export function groupLines<T extends GroupableLine>(
  items: T[],
  isShared: (line: T) => boolean,
): LineGroup<T>[] {
  const groups = new Map<string, LineGroup<T>>();
  for (const line of items) {
    const shared = isShared(line);
    const key = `${line.productId}|${shared ? "s" : "i"}`;
    const existing = groups.get(key);
    if (existing) {
      existing.units += line.qty;
      existing.total += line.unitPrice * line.qty;
      existing.lines.push(line);
      if (line.ts >= existing.last.ts) existing.last = line;
    } else {
      groups.set(key, {
        key,
        productId: line.productId,
        shared,
        units: line.qty,
        total: line.unitPrice * line.qty,
        lines: [line],
        last: line,
      });
    }
  }
  return Array.from(groups.values());
}
