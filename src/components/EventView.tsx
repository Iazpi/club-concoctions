import { useEffect, useRef, useState } from "react";
import type { Event, Attendee, Consumption } from "@/lib/store";
import {
  addAttendee,
  removeAttendee,
  updateAttendee,
  updateConsumptionQty,
  addSharedConsumption,
  removeSharedGroup,
  setEventClosed,
  deleteEvent,
  setAttendeeCleaningExempt,
} from "@/lib/store";
import { cleaningShares } from "@/lib/cleaning";
import { groupLines } from "@/lib/consumption-groups";
import { AUTO_COLLAPSE_MS, attendeesWithAdditions, unitsByAttendee } from "@/lib/auto-collapse";
import { getProduct, fmt, CLEANING_COST, SHAREABLE_IDS, SOCIOS, type Product } from "@/lib/catalog";
import { Card, Chip } from "@/components/ui";
import { AddConsumptionSheet, ShareDialog } from "./AddConsumptionSheet";
import { Plus, Minus, Trash2, UserPlus, Users, ChevronRight } from "lucide-react";


export function EventView({ event }: { event: Event }) {
  const [newName, setNewName] = useState("");
  const [guestSocio, setGuestSocio] = useState(false);
  const [sheetAtt, setSheetAtt] = useState<Attendee | null>(null);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const collapseTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const cancelCollapse = (id: string) => {
    const t = collapseTimers.current.get(id);
    if (t) clearTimeout(t);
    collapseTimers.current.delete(id);
  };
  const toggleOpen = (id: string) => {
    cancelCollapse(id);
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Al apuntar una consumición, la cuenta de ese asistente se pliega sola
  // a los 10 segundos; cada consumición nueva reinicia la cuenta atrás.
  const prevUnits = useRef<Record<string, number> | null>(null);
  useEffect(() => {
    const units = unitsByAttendee(event.consumptions);
    const prev = prevUnits.current;
    prevUnits.current = units;
    if (!prev) return;
    for (const id of attendeesWithAdditions(prev, units)) {
      cancelCollapse(id);
      collapseTimers.current.set(
        id,
        setTimeout(() => {
          collapseTimers.current.delete(id);
          setOpenIds((p) => {
            if (!p.has(id)) return p;
            const next = new Set(p);
            next.delete(id);
            return next;
          });
        }, AUTO_COLLAPSE_MS),
      );
    }
  }, [event.consumptions]);
  useEffect(() => {
    const timers = collapseTimers.current;
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);
  const [reshare, setReshare] = useState<{ product: Product; attendee: Attendee } | null>(null);


  // Detect shared consumptions: flagged as shared AND actually split (unit
  // price below the full product price)
  const isShared = (c: Consumption) => {
    if (c.expenseName) return c.shared === true;
    const p = getProduct(c.productId);
    if (!p) return false;
    const splitPrice = c.unitPrice < p.socio && c.unitPrice < p.noSocio;
    if (!splitPrice) return false;
    return c.shared === true || SHAREABLE_IDS.has(p.id);
  };

  const totals = event.attendees.map((a) => {
    const items = event.consumptions.filter((c) => c.attendeeId === a.id);
    const subtotal = items.reduce((s, c) => s + c.unitPrice * c.qty, 0);
    return { a, items, subtotal };
  });


  const cleaning = cleaningShares(event);
  const cleaningPayers = event.attendees.filter((a) => !a.cleaningExempt).length;

  const grandTotal = totals.reduce((s, t) => s + t.subtotal, 0) + (event.splitCleaning ? CLEANING_COST : 0);

  const usedSocios = new Set(
    event.attendees.filter((a) => a.socio).map((a) => a.name),
  );
  const availableSocios = SOCIOS.filter((n) => !usedSocios.has(n));

  const addSocio = (name: string) => {
    if (!name) return;
    addAttendee(event.id, name, true);
  };

  const addGuest = () => {
    const n = newName.trim();
    if (!n) return;
    addAttendee(event.id, n, guestSocio);
    setNewName("");
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl font-semibold">{event.name}</h2>
            <p className="text-sm text-muted-foreground">
              {new Date(event.date).toLocaleDateString("es-ES", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-muted-foreground">{event.attendees.length} asistentes</span>
            <span className="mx-1 text-muted-foreground">·</span>
            <span className="font-semibold text-primary">{fmt(grandTotal)}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <div className="ml-auto flex gap-2">
            <button
              className="btn-secondary"
              onClick={() => setEventClosed(event.id, !event.closed)}
            >
              {event.closed ? "Reabrir evento" : "Cerrar evento"}
            </button>
            <button
              className="btn-ghost text-destructive"
              onClick={() => {
                if (confirm(`¿Borrar el evento "${event.name}"?`)) deleteEvent(event.id);
              }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {!event.closed && (
        <Card className="p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">
              Añadir socio
            </h3>
            {availableSocios.length > 0 ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  className="input-base flex-1"
                  value=""
                  onChange={(e) => {
                    addSocio(e.target.value);
                    e.currentTarget.value = "";
                  }}
                >
                  <option value="" disabled>
                    Selecciona un socio…
                  </option>
                  {availableSocios.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Todos los socios ya están añadidos.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-muted-foreground mb-2">
              Añadir invitado
            </h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                className="input-base flex-1"
                placeholder="Nombre"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addGuest()}
              />
              <button className="btn-primary" onClick={addGuest}>
                <UserPlus className="w-4 h-4" /> Añadir
              </button>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm w-fit cursor-pointer">
              <input
                type="checkbox"
                checked={guestSocio}
                onChange={(e) => setGuestSocio(e.target.checked)}
                className="w-4 h-4 accent-[color:var(--primary)]"
              />
              <span className={guestSocio ? "text-primary font-medium" : "text-muted-foreground"}>
                Aplicar tarifa de socio
              </span>
            </label>
          </div>

        </Card>
      )}

      {totals.length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">
          Todavía no hay asistentes. Añade el primero para empezar a apuntar consumiciones.
        </Card>
      )}

      <div className="grid gap-3">
        {totals.map(({ a, items, subtotal }) => {
          const cleaningPer = cleaning[a.id] ?? 0;
          const total = subtotal + cleaningPer;
          const open = openIds.has(a.id);
          return (
            <Card key={a.id} className={`p-3 ${a.paid ? "opacity-60" : ""}`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    className="flex items-center gap-1.5 min-w-0 py-1 text-left"
                    onClick={() => toggleOpen(a.id)}
                    aria-expanded={open}
                    aria-label={`${open ? "Ocultar" : "Ver"} cuenta de ${a.name}`}
                  >
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`}
                    />
                    <span className={`font-semibold text-base truncate ${a.paid ? "line-through" : ""}`}>{a.name}</span>
                  </button>
                  <button
                    onClick={() => updateAttendee(event.id, a.id, { socio: !a.socio })}
                    className="hover:opacity-80 shrink-0"
                    title="Cambiar tipo"
                  >
                    <Chip tone={a.socio ? "socio" : "accent"}>{a.socio ? "Socio" : "No socio"}</Chip>
                  </button>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-lg font-bold text-primary tabular-nums ${a.paid ? "line-through" : ""}`}>{fmt(total)}</span>
                  {!event.closed && (
                    <button
                      className="btn-secondary !p-2"
                      onClick={() => setSheetAtt(a)}
                      aria-label={`Añadir consumición a ${a.name}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {open && (
                <div className="mt-2 pt-2 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm w-fit cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!a.paid}
                    onChange={(e) => updateAttendee(event.id, a.id, { paid: e.target.checked })}
                    className="w-4 h-4 accent-[color:var(--primary)]"
                  />
                  <span className={a.paid ? "text-primary font-medium" : "text-muted-foreground"}>Pagado</span>
                </label>
                {!event.closed && (
                  <button
                    className="btn-ghost !p-2 text-destructive"
                    aria-label={`Quitar a ${a.name}`}
                    onClick={() => {
                      if (confirm(`¿Quitar a ${a.name}?`)) removeAttendee(event.id, a.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {items.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground">Sin consumiciones todavía.</p>
              )}

              {items.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-sm">
                  {groupLines(items, isShared).map((g) => {
                    const c = g.last;
                    const p = getProduct(g.productId);
                    const shared = g.shared;
                    return (
                      <li key={g.key} className="flex items-center justify-between gap-2">
                        <span className={c.expenseName ? "min-w-0 flex-1 flex flex-wrap items-center gap-1.5" : "truncate flex items-center gap-1.5"}>
                          {shared && (
                            <Users className="w-3.5 h-3.5 text-info shrink-0" />
                          )}
                          {c.expenseName ?? p?.name ?? c.productId}
                          {c.expenseName && <span className="text-xs text-muted-foreground">· sociedad</span>}
                          {shared && (
                            <span className="text-xs text-muted-foreground">· compartida</span>
                          )}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {!event.closed && (
                            <button
                              className="btn-ghost !p-1"
                              aria-label={c.expenseName ? `Quitar gasto ${c.expenseName}` : `Quitar ${p?.name ?? c.productId}`}
                              onClick={() =>
                                (shared || !!c.expenseName)
                                  ? (confirm(
                                      c.expenseName
                                        ? `Se quitará el gasto "${c.expenseName}" de todas las cuentas a las que se asignó. ¿Continuar?`
                                        : g.units > 1
                                        ? `Se quitará la última de las ${g.units} repartidas, para todos los que la compartan. ¿Continuar?`
                                        : `Esta consumición está repartida entre varios. Se eliminará para todos los que la compartan. ¿Continuar?`,
                                    ) && removeSharedGroup(event.id, c.id))
                                  : updateConsumptionQty(event.id, c.id, c.qty - 1)
                              }
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <span className="w-6 text-center font-medium">{g.units}</span>
                          {!event.closed && !c.expenseName && (
                            <button
                              className="btn-ghost !p-1"
                              onClick={() => {
                                if (shared) {
                                  if (p) setReshare({ product: p, attendee: a });
                                } else {
                                  updateConsumptionQty(event.id, c.id, c.qty + 1);
                                }
                              }}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <div className="flex items-center gap-1">
                            <span className="w-16 text-right tabular-nums font-medium">
                              {fmt(g.total)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}



              {event.splitCleaning && (
                <div className="mt-2 pt-2 border-t border-border text-xs text-muted-foreground space-y-2">
                  <div className="flex justify-between gap-3">
                    <span>{a.cleaningExempt
                      ? "Sin coste de limpieza"
                      : `Parte limpieza (${fmt(CLEANING_COST)} repartido entre ${cleaningPayers} asistentes que pagan limpieza)`}</span>
                    <span className="shrink-0">{fmt(cleaningPer)}</span>
                  </div>
                  {!event.closed && (
                    <>
                      <button
                        className="btn-ghost !px-0 !py-1 text-primary disabled:opacity-50"
                        aria-label={`${a.cleaningExempt ? "Incluir" : "Quitar"} limpieza ${a.cleaningExempt ? "a" : "de"} ${a.name}`}
                        disabled={!a.cleaningExempt && cleaningPayers <= 1}
                        onClick={() => {
                          cancelCollapse(a.id);
                          if (confirm(a.cleaningExempt
                            ? `¿Incluir a ${a.name} en la limpieza? Los ${fmt(CLEANING_COST)} se repartirán de nuevo entre quienes la pagan, incluso en cuentas marcadas como pagadas.`
                            : `¿Quitar la limpieza a ${a.name}? Los ${fmt(CLEANING_COST)} se repartirán entre los demás que la pagan, incluso en cuentas marcadas como pagadas. Sus consumiciones no cambian.`)) {
                            setAttendeeCleaningExempt(event.id, a.id, !a.cleaningExempt);
                          }
                        }}
                      >
                        {a.cleaningExempt ? "Incluir en limpieza" : "Quitar limpieza"}
                      </button>
                      {!a.cleaningExempt && cleaningPayers <= 1 && (
                        <p>Debe quedar al menos un asistente que pague los {fmt(CLEANING_COST)}.</p>
                      )}
                    </>
                  )}
                </div>
              )}

                </div>
              )}
            </Card>
          );
        })}
      </div>

      {sheetAtt && (
        <AddConsumptionSheet
          event={event}
          attendee={sheetAtt}
          onClose={() => setSheetAtt(null)}
        />
      )}

      {reshare && (
        <ShareDialog
          event={event}
          defaultAttendee={reshare.attendee}
          product={reshare.product}
          onClose={() => setReshare(null)}
          onConfirm={(ids, totalPrice) => {
            addSharedConsumption(event.id, ids, reshare.product.id, totalPrice);
            setReshare(null);
          }}
        />
      )}
    </div>
  );
}
