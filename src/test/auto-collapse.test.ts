import { describe, expect, it } from "vitest";
import { AUTO_COLLAPSE_MS, attendeesWithAdditions, unitsByAttendee } from "@/lib/auto-collapse";

describe("plegado automático de la cuenta", () => {
  it("espera 10 segundos", () => {
    expect(AUTO_COLLAPSE_MS).toBe(10_000);
  });

  it("solo afecta a quien se le ha añadido una consumición", () => {
    const antes = unitsByAttendee([
      { attendeeId: "cata", qty: 2 },
      { attendeeId: "edu", qty: 1 },
    ]);
    const despues = unitsByAttendee([
      { attendeeId: "cata", qty: 2 },
      { attendeeId: "cata", qty: 1 },
      { attendeeId: "edu", qty: 1 },
    ]);
    expect(attendeesWithAdditions(antes, despues)).toEqual(["cata"]);
  });

  it("quitar una consumición no pliega la cuenta", () => {
    const antes = unitsByAttendee([{ attendeeId: "cata", qty: 2 }]);
    const despues = unitsByAttendee([{ attendeeId: "cata", qty: 1 }]);
    expect(attendeesWithAdditions(antes, despues)).toEqual([]);
  });
});
