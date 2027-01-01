import { CLEANING_COST } from "@/lib/catalog";
import { splitExpense } from "@/lib/other-expenses";
import type { Event } from "@/lib/store";

export function cleaningShares(event: Pick<Event, "attendees" | "splitCleaning">): Record<string, number> {
  if (!event.splitCleaning) return {};
  const payers = event.attendees.filter((a) => !a.cleaningExempt);
  const amounts = splitExpense(CLEANING_COST, payers.length, "total");
  return Object.fromEntries(payers.map((a, i) => [a.id, amounts[i] ?? 0]));
}

export function withCleaningExemption(event: Event, attendeeId: string, exempt: boolean): Event {
  if (event.closed || !event.splitCleaning) return event;
  const attendee = event.attendees.find((a) => a.id === attendeeId);
  if (!attendee || (exempt && !attendee.cleaningExempt && event.attendees.filter((a) => !a.cleaningExempt).length <= 1)) return event;
  return {
    ...event,
    attendees: event.attendees.map((a) => a.id === attendeeId ? { ...a, cleaningExempt: exempt } : a),
  };
}