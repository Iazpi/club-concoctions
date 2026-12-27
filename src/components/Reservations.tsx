import { useMemo, useState } from "react";
import { waLink, WA_RESERVAS } from "@/lib/whatsapp";
import {
  useReservations,
  addReservation,
  setReservationStatus,
  requestReservationCancel,
  resolveReservationCancel,
  deleteReservation,
  slotsOverlap,
  SLOT_LABEL,
  type Slot,
  type Reservation,
} from "@/lib/store";
import { SOCIOS } from "@/lib/catalog";
import { canSubmitReservation } from "@/lib/reservation-request";
import { canRequestCancellation, isActiveReservation } from "@/lib/reservation-cancel";
import { Card, Input } from "@/components/ui";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Clock,
  Lock,
  Trash2,
  CalendarCheck,
} from "lucide-react";

// PIN de administrador (cámbialo cuando quieras en este archivo)
const ADMIN_PIN = "1898";

const SLOTS: Slot[] = ["manana", "tarde", "noche", "completo"];
const DOW = ["L", "M", "X", "J", "V", "S", "D"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const prettyDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return `${d} de ${MONTHS[(m ?? 1) - 1]} de ${y}`;
};

type Tab = "calendario" | "solicitar" | "admin";

export function Reservations() {
  const [tab, setTab] = useState<Tab>("calendario");
  const [selected, setSelected] = useState<string>(iso(new Date()));
  const reservations = useReservations();
  const pending = reservations.filter(
    (r) => r.status === "pendiente" || (isActiveReservation(r) && r.cancelRequest),
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex gap-5 border-b border-border/70">
        <TabBtn active={tab === "calendario"} onClick={() => setTab("calendario")} label="Calendario" />
        <TabBtn active={tab === "solicitar"} onClick={() => setTab("solicitar")} label="Solicitar" />
        <TabBtn active={tab === "admin"} onClick={() => setTab("admin")} label="Admin" count={pending} />
      </div>

      {tab === "calendario" && (
        <CalendarView
          selected={selected}
          onSelect={(d) => setSelected(d)}
          onRequest={(d) => {
            setSelected(d);
            setTab("solicitar");
          }}
        />
      )}
      {tab === "solicitar" && <RequestForm date={selected} setDate={setSelected} onDone={() => setTab("calendario")} />}
      {tab === "admin" && <AdminPanel />}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] border-b-2 -mb-px transition-colors ${
        active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
      {!!count && (
        <span className="ml-1.5 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">
          {count}
        </span>
      )}
    </button>
  );
}

function useDayInfo() {
  const reservations = useReservations();
  return useMemo(() => {
    const map = new Map<string, Reservation[]>();
    for (const r of reservations) {
      if (!isActiveReservation(r)) continue;
      const list = map.get(r.date) ?? [];
      list.push(r);
      map.set(r.date, list);
    }
    return map;
  }, [reservations]);
}

function CalendarView({
  selected,
  onSelect,
  onRequest,
}: {
  selected: string;
  onSelect: (d: string) => void;
  onRequest: (d: string) => void;
}) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const dayInfo = useDayInfo();

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // lunes primero
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => iso(new Date(year, month, i + 1))),
  ];

  const dayRes = dayInfo.get(selected) ?? [];

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="res-month-head mb-3">
          <button className="res-arrow" onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Mes anterior">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="font-display text-lg font-semibold italic tracking-wide text-primary">
            {MONTHS[month]}{" "}
            <span className="not-italic text-muted-foreground font-normal text-base">{year}</span>
          </h3>
          <button className="res-arrow" onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Mes siguiente">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/80 mb-1.5">
          {DOW.map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((d, i) => {
            if (!d) return <div key={i} />;
            const list = dayInfo.get(d) ?? [];
            const approved = list.some((r) => r.status === "aprobada");
            const pending = list.some((r) => r.status === "pendiente");
            const isSel = d === selected;
            const isToday = d === iso(today);
            return (
              <button
                key={i}
                onClick={() => onSelect(d)}
                className={`res-day ${
                  approved ? "res-day-reserved" : pending ? "res-day-pending" : ""
                } ${isSel ? "res-day-selected" : ""} ${isToday ? "res-day-today" : ""}`}
              >
                {Number(d.slice(-2))}
                {approved && pending && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-info ring-2 ring-card" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-border/60 text-[10px] uppercase tracking-wider text-muted-foreground">
          <Legend className="bg-destructive" label="Reservado" />
          <Legend className="bg-info" label="Pendiente" />
          <Legend className="border border-input/70 bg-transparent" label="Libre" />
          <Legend className="border-2 border-primary/70 bg-transparent" label="Hoy" />
        </div>
      </Card>

      <Card className="p-4 sm:p-5">
        <h3 className="font-display text-base font-semibold italic mb-2.5">{prettyDate(selected)}</h3>
        {dayRes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Día libre, sin reservas.</p>
        ) : (
          <ul className="space-y-2">
            {dayRes.map((r) => (
              <li
                key={r.id}
                className={`flex items-start gap-2.5 text-sm rounded-lg border-l-2 py-1.5 pl-3 pr-2 ${
                  r.status === "aprobada" ? "border-destructive/70 bg-destructive/5" : "border-info/60 bg-info/5"
                }`}
              >
                {r.status === "aprobada" ? (
                  <CalendarCheck className="w-4 h-4 mt-0.5 text-destructive" />
                ) : (
                  <Clock className="w-4 h-4 mt-0.5 text-info" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm">
                    {SLOT_LABEL[r.slot]} ·{" "}
                    <span className={r.status === "aprobada" ? "text-destructive" : "text-info"}>
                      {r.status === "aprobada" ? "Aprobada" : "Pendiente de aprobación"}
                    </span>
                  </p>
                  <p className="text-muted-foreground text-sm">
                    {r.name} {r.surname} — {r.reason}
                  </p>
                  <CancelRequest r={r} />
                </div>
              </li>
            ))}
          </ul>
        )}
        <button className="btn-primary mt-4 w-full justify-center text-sm py-2" onClick={() => onRequest(selected)}>
          Solicitar este día
        </button>
      </Card>
    </div>
  );
}

function CancelRequest({ r }: { r: Reservation }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const who = `${r.name} ${r.surname}`.trim();

  if (r.cancelRequest) {
    const motivo = r.cancelRequest.reason ? `\n📝 Motivo: ${r.cancelRequest.reason}` : "";
    return (
      <div className="mt-2 space-y-2">
        <p className="text-sm font-medium text-info">
          Cancelación pendiente
          {r.cancelRequest.reason && (
            <span className="font-normal text-muted-foreground"> — {r.cancelRequest.reason}</span>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          La reserva sigue en pie hasta que el administrador acepte la cancelación.
        </p>
        <a
          className="btn-primary w-full justify-center text-sm py-2"
          style={{ background: "#25D366", color: "#fff" }}
          href={waLink(
            WA_RESERVAS,
            `Hola, quiero cancelar una reserva en Barro CB:\n📅 ${prettyDate(r.date)} (${SLOT_LABEL[r.slot]})\n👤 ${who}\n🎉 ${r.reason}${motivo}\n\nAcepta o rechaza la cancelación aquí: https://club-concoctions.lovable.app\n(Reservas → Administrador)\n\nGracias.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          Avisar al administrador por WhatsApp
        </a>
      </div>
    );
  }

  if (!canRequestCancellation(r)) return null;

  if (!open) {
    return (
      <div className="mt-2">
        {r.cancelRejectedAt && (
          <p className="mb-1 text-xs text-muted-foreground">
            El administrador rechazó la cancelación; la reserva se mantiene.
          </p>
        )}
        <button
          className="text-sm font-medium text-destructive underline underline-offset-2"
          onClick={() => setOpen(true)}
        >
          Solicitar cancelación
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-border/70 bg-white/40 p-3">
      <p className="text-sm font-medium">¿Solicitar la cancelación de esta reserva?</p>
      <label htmlFor={`cancel-reason-${r.id}`} className="text-xs text-muted-foreground">
        Motivo (opcional)
      </label>
      <Input
        id={`cancel-reason-${r.id}`}
        placeholder="Ej. No podemos asistir"
        value={reason}
        maxLength={200}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1 justify-center text-sm py-2"
          onClick={() => {
            requestReservationCancel(r.id, reason);
            setOpen(false);
            setReason("");
          }}
        >
          Sí, solicitar
        </button>
        <button className="btn-ghost flex-1 justify-center text-sm py-2" onClick={() => setOpen(false)}>
          No, mantener
        </button>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${className}`} /> {label}
    </span>
  );
}

function RequestForm({
  date,
  setDate,
  onDone,
}: {
  date: string;
  setDate: (d: string) => void;
  onDone: () => void;
}) {
  const reservations = useReservations();
  const [slot, setSlot] = useState<Slot>("noche");
  const [socio, setSocio] = useState<string>("");
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);

  const dayRes = reservations.filter((r) => r.date === date && isActiveReservation(r));
  const blockedBy = dayRes.find((r) => r.status === "aprobada" && slotsOverlap(r.slot, slot));
  const pendingClash = dayRes.find((r) => r.status === "pendiente" && slotsOverlap(r.slot, slot));

  const canSend = canSubmitReservation(socio, reason, !!blockedBy);

  const submit = () => {
    if (!canSend) return;
    addReservation({
      date,
      slot,
      name: socio,
      surname: "",
      reason: reason.trim(),
    });
    setSent(true);
  };

  if (sent) {
    return (
      <Card className="p-6 text-center space-y-3">
        <Clock className="w-10 h-10 mx-auto text-info-foreground" />
        <h3 className="font-display text-xl font-bold">Solicitud enviada</h3>
        <p className="text-sm text-muted-foreground">
          Tu reserva del {prettyDate(date)} ({SLOT_LABEL[slot]}) queda <strong>pendiente de aprobación</strong> por el
          administrador. Podrás ver la resolución en el calendario.
        </p>
        <a
          className="btn-primary w-full justify-center flex items-center gap-2"
          style={{ background: "#25D366", color: "#fff" }}
          href={waLink(
            WA_RESERVAS,
            `Hola, he solicitado una reserva en Barro CB:\n📅 ${prettyDate(date)} (${SLOT_LABEL[slot]})\n👤 ${socio}\n📝 ${reason.trim()}\n\nApruébala o recházala aquí: https://club-concoctions.lovable.app\n(Reservas → Administrador)\n\nGracias.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
        >
          Avisar al administrador por WhatsApp
        </a>
        <button className="btn-ghost w-full justify-center" onClick={onDone}>
          Volver al calendario
        </button>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div>
        <label className="text-sm font-semibold">Fecha</label>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" />
      </div>

      <div>
        <label htmlFor="reservation-slot" className="text-sm font-semibold">Franja horaria</label>
        <select
          id="reservation-slot"
          value={slot}
          onChange={(e) => setSlot(e.target.value as Slot)}
          className="input-base mt-1"
        >
          {SLOTS.map((s) => {
            const blocked = dayRes.some((r) => r.status === "aprobada" && slotsOverlap(r.slot, s));
            return (
              <option key={s} value={s} disabled={blocked}>
                {SLOT_LABEL[s]}{blocked ? " · ocupada" : ""}
              </option>
            );
          })}
        </select>
      </div>

      <div>
        <label htmlFor="reservation-member" className="text-sm font-semibold">Socio</label>
        <select
          id="reservation-member"
          value={socio}
          onChange={(e) => setSocio(e.target.value)}
          className="input-base mt-1"
        >
          <option value="" disabled>— Selecciona un socio —</option>
          {SOCIOS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-semibold">Motivo del evento</label>
        <Input
          placeholder="Ej. Cumpleaños, cena de Nochevieja..."
          value={reason}
          maxLength={120}
          onChange={(e) => setReason(e.target.value)}
          className="mt-1"
        />
      </div>

      {blockedBy && (
        <p className="text-sm text-destructive font-medium">
          Esa franja ya está reservada ({blockedBy.name} — {blockedBy.reason}). Elige otra franja u otro día.
        </p>
      )}
      {!blockedBy && pendingClash && (
        <p className="text-sm text-muted-foreground">
          Aviso: ya hay una solicitud pendiente para esa franja ({pendingClash.name}). El administrador decidirá.
        </p>
      )}

      <button className="btn-primary w-full justify-center" disabled={!canSend} onClick={submit}>
        Enviar solicitud
      </button>
    </Card>
  );
}

function AdminPanel() {
  const reservations = useReservations();
  const [pin, setPin] = useState("");
  const [ok, setOk] = useState(false);

  if (!ok) {
    return (
      <Card className="p-6 space-y-3 text-center">
        <Lock className="w-8 h-8 mx-auto text-muted-foreground" />
        <h3 className="font-semibold">Zona de administrador</h3>
        <p className="text-sm text-muted-foreground">Introduce el PIN para gestionar las solicitudes.</p>
        <Input
          type="password"
          inputMode="numeric"
          placeholder="PIN"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && setOk(pin === ADMIN_PIN)}
          className="text-center"
        />
        <button className="btn-primary w-full justify-center" onClick={() => setOk(pin === ADMIN_PIN)}>
          Entrar
        </button>
        {pin && pin !== ADMIN_PIN && <p className="text-sm text-destructive">PIN incorrecto</p>}
      </Card>
    );
  }

  const pending = reservations.filter((r) => r.status === "pendiente");
  const cancellations = reservations.filter((r) => isActiveReservation(r) && r.cancelRequest);
  const resolved = [...reservations]
    .filter((r) => r.status !== "pendiente")
    .sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0));

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h3 className="font-semibold mb-3">Solicitudes pendientes ({pending.length})</h3>
        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay solicitudes pendientes.</p>
        ) : (
          <ul className="space-y-3">
            {pending.map((r) => (
              <li key={r.id} className="rounded-xl border border-border/70 bg-white/30 p-3">
                <p className="font-semibold">
                  {r.name} {r.surname}
                </p>
                <p className="text-sm text-muted-foreground">
                  {prettyDate(r.date)} · {SLOT_LABEL[r.slot]}
                </p>
                <p className="text-sm mt-1">{r.reason}</p>
                <div className="flex gap-2 mt-3">
                  <button
                    className="btn-primary flex-1 justify-center"
                    onClick={() => setReservationStatus(r.id, "aprobada")}
                  >
                    <Check className="w-4 h-4" /> Aprobar
                  </button>
                  <button
                    className="btn-ghost flex-1 justify-center text-destructive"
                    onClick={() => setReservationStatus(r.id, "rechazada")}
                  >
                    <X className="w-4 h-4" /> Rechazar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-3">Cancelaciones pendientes ({cancellations.length})</h3>
        {cancellations.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay cancelaciones pendientes.</p>
        ) : (
          <ul className="space-y-3">
            {cancellations.map((r) => (
              <li key={r.id} className="rounded-xl border border-border/70 bg-white/30 p-3">
                <p className="font-semibold">
                  {r.name} {r.surname}
                </p>
                <p className="text-sm text-muted-foreground">
                  {prettyDate(r.date)} · {SLOT_LABEL[r.slot]}
                </p>
                <p className="text-sm mt-1">{r.reason}</p>
                <p className="text-sm mt-1 text-muted-foreground">
                  Motivo de la cancelación: {r.cancelRequest?.reason || "sin indicar"}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    className="btn-primary flex-1 justify-center"
                    onClick={() => resolveReservationCancel(r.id, true)}
                  >
                    <Check className="w-4 h-4" /> Aceptar cancelación
                  </button>
                  <button
                    className="btn-ghost flex-1 justify-center text-destructive"
                    onClick={() => resolveReservationCancel(r.id, false)}
                  >
                    <X className="w-4 h-4" /> Mantener reserva
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-3">Histórico de reservas</h3>
        {resolved.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay reservas resueltas.</p>
        ) : (
          <ul className="space-y-2">
            {resolved.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm rounded-lg border-b border-border/50 py-2">
                <span
                  className={`chip ${
                    r.status === "aprobada" ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {r.status === "aprobada" ? "Aprobada" : r.status === "cancelada" ? "Cancelada" : "Rechazada"}
                </span>
                <span className="flex-1 min-w-0 truncate">
                  {prettyDate(r.date)} · {r.name} {r.surname} — {r.reason}
                </span>
                <button
                  className="btn-ghost !p-2 text-destructive"
                  onClick={() => deleteReservation(r.id)}
                  aria-label="Eliminar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
