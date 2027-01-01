import { withCancelRequest, withCancelResolved } from "@/lib/reservation-cancel";
import { useSyncExternalStore } from "react";
import { splitExpense, type ExpenseMode } from "@/lib/other-expenses";
import { withCleaningExemption } from "@/lib/cleaning";
import { getSharedState, saveSharedState } from "@/lib/shared-state.functions";

export const PIN_KEY = "barro-club-pin";
export const getClubPin = () => "open";
import { PRODUCTS, setActiveProducts, getProduct, price, normalizeProduct, type Category, type Product } from "@/lib/catalog";


export interface Attendee {
  id: string;
  name: string;
  socio: boolean;
  paid?: boolean;
  cleaningExempt?: boolean;
}

export interface Consumption {
  expenseName?: string; // gasto fuera de tarifa pagado por la sociedad
  id: string;
  attendeeId: string;
  productId: string;
  unitPrice: number; // price at moment of adding
  qty: number;
  ts: number;
  shared?: boolean; // true when the cost is split among several attendees
  groupId?: string; // links all parts of the same shared item
}


export interface Event {
  id: string;
  name: string;
  date: string; // yyyy-mm-dd
  attendees: Attendee[];
  consumptions: Consumption[];
  splitCleaning: boolean;
  closed: boolean;
  applyServiceFee?: boolean;
}

export type Slot = "manana" | "tarde" | "noche" | "completo";
export type ReservationStatus = "pendiente" | "aprobada" | "rechazada" | "cancelada";

export interface Reservation {
  id: string;
  date: string; // yyyy-mm-dd
  slot: Slot;
  name: string;
  surname: string;
  reason: string;
  status: ReservationStatus;
  createdAt: number;
  resolvedAt?: number;
  adminNote?: string;
  /** Petición de cancelación a la espera del administrador. */
  cancelRequest?: { reason: string; requestedAt: number };
  cancelRejectedAt?: number;
  cancelReason?: string;
}

export type ShoppingCategory =
  | "Bebidas"
  | "Cocina"
  | "Limpieza"
  | "Baño"
  | "Desechables"
  | "Otros";

export type ShoppingListKind = "bodega" | "menaje";

export interface ShoppingItem {
  id: string;
  list?: ShoppingListKind; // bodeguero (catálogo proveedor) o menaje/otros
  providerCode?: string;
  providerPrice?: number;
  name: string;
  qty?: string; // texto libre: "2 packs", "1 caja"…
  category: ShoppingCategory;
  urgent?: boolean;
  note?: string;
  addedBy: string;
  createdAt: number;
  bought: boolean;
  boughtBy?: string;
  boughtAt?: number;
  cost?: number;
}

export interface State {
  events: Event[];
  activeEventId: string | null;
  products?: Product[];
  reservations?: Reservation[];
  shopping?: ShoppingItem[];
  stockItems?: StockItem[];
  stockMoves?: StockMove[];
}

export type StockFamily = "Alcohol" | "Refresco" | "Menaje" | "Otros";
export const STOCK_FAMILIES: StockFamily[] = ["Alcohol", "Refresco", "Menaje", "Otros"];

export interface StockItem {
  id: string;
  name: string;
  family?: StockFamily;
  qty: number;
  createdAt: number;
}

export type StockMoveType = "entrada" | "subida" | "ajuste";

export interface StockMove {
  id: string;
  itemId: string;
  itemName: string;
  type: StockMoveType;
  qty: number; // cantidad movida (para ajuste: stock resultante)
  before: number;
  after: number;
  who: string;
  ts: number;
}



const LOCAL_KEY = "barro-app-v1";

const defaultState: State = { events: [], activeEventId: null };

let state: State = loadLocal();
setActiveProducts(state.products ?? PRODUCTS);
const listeners = new Set<() => void>();


// Serialize remote writes to avoid clobbering
let writeChain: Promise<void> = Promise.resolve();
// Track our own last-written version so we can ignore our own realtime echoes
let lastPushedAt = 0;

function loadLocal(): State {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return defaultState;
    return JSON.parse(raw) as State;
  } catch {
    return defaultState;
  }
}

function saveLocal() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function emit(pushRemote = true) {
  setActiveProducts(state.products ?? PRODUCTS);
  saveLocal();
  listeners.forEach((l) => l());
  if (pushRemote) schedulePush();
}


function schedulePush() {
  const snapshot = state;
  const startedAt = Date.now();
  lastPushedAt = startedAt;
  writeChain = writeChain
    .then(async () => {
      // Only push the most recent snapshot; skip if a newer push has been queued
      if (startedAt !== lastPushedAt) return;
      const pin = getClubPin();
      if (!pin) return;
      await saveSharedState({ data: { pin, state: snapshot as any } });
    })
    .catch((e) => console.error("[store] push chain error", e));
}

export function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function getState() {
  return state;
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => sel(state),
    () => sel(defaultState),
  );
}

// ---- Cloud sync bootstrap (PIN-protected, polled) ----
let started = false;
export function startSync() {
  if (typeof window === "undefined" || started) return;
  const pin = getClubPin();
  if (!pin) return;
  started = true;
  const pull = async (first: boolean) => {
    try {
      const { json } = await getSharedState({ data: { pin } });
      const remote = json ? JSON.parse(json) : null;
      if (remote) {
        if (Date.now() - lastPushedAt < 3000) return;
        if (JSON.stringify(remote) === JSON.stringify(state)) return;
        state = remote as unknown as State;
        emit(false);
      } else if (first) {
        schedulePush();
      }
    } catch (e) {
      console.error("[store] fetch error", e);
    }
  };
  void pull(true);
  setInterval(() => void pull(false), 4000);
}

const uid = () => Math.random().toString(36).slice(2, 10);

// ---- Actions ----
export function createEvent(
  name: string,
  date: string,
  applyServiceFee = false,
  splitCleaning = false,
) {
  const ev: Event = {
    id: uid(),
    name,
    date,
    attendees: [],
    consumptions: [],
    splitCleaning,
    closed: false,
    applyServiceFee,
  };
  state = { ...state, events: [ev, ...state.events], activeEventId: ev.id };
  emit();
  return ev.id;
}

export function setActiveEvent(id: string | null) {
  state = { ...state, activeEventId: id };
  emit();
}

export function deleteEvent(id: string) {
  state = {
    ...state,
    events: state.events.filter((e) => e.id !== id),
    activeEventId: state.activeEventId === id ? null : state.activeEventId,
  };
  emit();
}

function updateEvent(id: string, fn: (e: Event) => Event) {
  state = { ...state, events: state.events.map((e) => (e.id === id ? fn(e) : e)) };
  emit();
}

export function addAttendee(eventId: string, name: string, socio: boolean) {
  const attendeeId = uid();
  const product = getProduct("comensal");
  const applyFee = getState().events.find((e) => e.id === eventId)?.applyServiceFee;
  updateEvent(eventId, (e) => ({
    ...e,
    attendees: [...e.attendees, { id: attendeeId, name, socio }],
    consumptions:
      applyFee && product
        ? [
            ...e.consumptions,
            {
              id: uid(),
              attendeeId,
              productId: product.id,
              unitPrice: price(product, socio),
              qty: 1,
              ts: Date.now(),
            },
          ]
        : e.consumptions,
  }));
}

export function updateAttendee(eventId: string, attId: string, patch: Partial<Attendee>) {
  updateEvent(eventId, (e) => ({
    ...e,
    attendees: e.attendees.map((a) => (a.id === attId ? { ...a, ...patch } : a)),
  }));
}

export function removeAttendee(eventId: string, attId: string) {
  updateEvent(eventId, (e) => ({
    ...e,
    attendees: e.attendees.filter((a) => a.id !== attId),
    consumptions: e.consumptions.filter((c) => c.attendeeId !== attId),
  }));
}

export function addConsumption(
  eventId: string,
  attendeeId: string,
  productId: string,
  unitPrice: number,
  qty = 1,
  shared = false,
  groupId?: string,
) {
  updateEvent(eventId, (e) => ({
    ...e,
    consumptions: [
      ...e.consumptions,
      { id: uid(), attendeeId, productId, unitPrice, qty, ts: Date.now(), shared, groupId },
    ],
  }));
}

// Adds a shared item splitting the total price among the given attendees
export function addSharedConsumption(
  eventId: string,
  attendeeIds: string[],
  productId: string,
  totalPrice: number,
) {
  const gid = uid();
  const isSplit = attendeeIds.length > 1;
  const per = totalPrice / attendeeIds.length;
  updateEvent(eventId, (e) => ({
    ...e,
    consumptions: [
      ...e.consumptions,
      ...attendeeIds.map((attendeeId) => ({
        id: uid(),
        attendeeId,
        productId,
        unitPrice: per,
        qty: 1,
        ts: Date.now(),
        shared: isSplit,
        groupId: isSplit ? gid : undefined,
      })),
    ],
  }));
}

// Gastos pagados por la sociedad: una parte exacta en céntimos por asistente.
export function addOtherExpense(eventId: string, name: string, attendeeIds: string[], amount: number, mode: ExpenseMode) {
  const event = state.events.find((e) => e.id === eventId);
  if (!event || event.closed || !name.trim()) return;
  const ids = [...new Set(attendeeIds)].filter((id) => event.attendees.some((a) => a.id === id));
  const shares = splitExpense(amount, ids.length, mode);
  if (!shares.length) return;
  const groupId = uid();
  const ts = Date.now();
  updateEvent(eventId, (e) => ({
    ...e,
    consumptions: [...e.consumptions, ...ids.map((attendeeId, index) => ({
      id: uid(), attendeeId, productId: `expense-${groupId}`, expenseName: name.trim(),
      unitPrice: shares[index]!, qty: 1, ts, shared: ids.length > 1, groupId,
    }))],
  }));
}

// Removes every part of a shared item (all attendees involved)
export function removeSharedGroup(eventId: string, consId: string) {
  updateEvent(eventId, (e) => {
    const target = e.consumptions.find((c) => c.id === consId);
    if (!target) return e;
    if (target.groupId) {
      return { ...e, consumptions: e.consumptions.filter((c) => c.groupId !== target.groupId) };
    }
    // Legacy data without groupId: match same product, price and near timestamp
    return {
      ...e,
      consumptions: e.consumptions.filter(
        (c) =>
          !(
            c.productId === target.productId &&
            Math.abs(c.unitPrice - target.unitPrice) < 0.005 &&
            Math.abs(c.ts - target.ts) < 5000
          ),
      ),
    };
  });
}


export function updateConsumptionQty(eventId: string, consId: string, qty: number) {
  updateEvent(eventId, (e) => ({
    ...e,
    consumptions:
      qty <= 0
        ? e.consumptions.filter((c) => c.id !== consId)
        : e.consumptions.map((c) => (c.id === consId ? { ...c, qty } : c)),
  }));
}

export function removeConsumption(eventId: string, consId: string) {
  updateEvent(eventId, (e) => ({
    ...e,
    consumptions: e.consumptions.filter((c) => c.id !== consId),
  }));
}

export function setSplitCleaning(eventId: string, v: boolean) {
  updateEvent(eventId, (e) => ({ ...e, splitCleaning: v }));
}

export function setAttendeeCleaningExempt(eventId: string, attendeeId: string, exempt: boolean) {
  updateEvent(eventId, (e) => withCleaningExemption(e, attendeeId, exempt));
}

export function setEventClosed(eventId: string, v: boolean) {
  updateEvent(eventId, (e) => ({ ...e, closed: v }));
}

export function renameEvent(eventId: string, name: string, date: string) {
  updateEvent(eventId, (e) => ({ ...e, name, date }));
}

export function setApplyServiceFee(eventId: string, v: boolean) {
  updateEvent(eventId, (e) => ({ ...e, applyServiceFee: v }));
}

// ---- Productos (tarifa editable, compartida en la nube) ----
export function useProducts(): Product[] {
  const products = useStore((s) => s.products ?? PRODUCTS);
  return products.map(normalizeProduct);
}

function setProducts(list: Product[]) {
  state = { ...state, products: list };
  emit();
}

export function updateProduct(id: string, patch: Partial<Product>) {
  const list = (state.products ?? PRODUCTS).map((p) =>
    p.id === id ? { ...p, ...patch } : p,
  );
  setProducts(list);
}

export function addProduct(category: Category) {
  const list = state.products ?? PRODUCTS;
  const nuevo: Product = {
    id: `custom-${uid()}`,
    name: "Nuevo ítem",
    category,
    socio: 0,
    noSocio: 0,
  };
  // Insert right after the last item of the same category
  const idx = list.map((p) => p.category).lastIndexOf(category);
  const next = [...list];
  next.splice(idx >= 0 ? idx + 1 : next.length, 0, nuevo);
  setProducts(next);
  return nuevo.id;
}

export function deleteProduct(id: string) {
  setProducts((state.products ?? PRODUCTS).filter((p) => p.id !== id));
}

export function resetProducts() {
  setProducts(PRODUCTS);
}

// ---- Reservas ----
const EMPTY_RESERVATIONS: Reservation[] = [];

export function useReservations(): Reservation[] {
  return useStore((s) => s.reservations ?? EMPTY_RESERVATIONS);
}

export function getReservations(): Reservation[] {
  return state.reservations ?? [];
}

export const SLOT_LABEL: Record<Slot, string> = {
  manana: "Mañana (8:00 - 13:00)",
  tarde: "Tarde (13:00 - 18:00)",
  noche: "Noche (18:00 - 00:00)",
  completo: "Día completo (8:00 - 00:00)",
};

export function slotsOverlap(a: Slot, b: Slot) {
  return a === "completo" || b === "completo" || a === b;
}

export function addReservation(r: Omit<Reservation, "id" | "status" | "createdAt">) {
  const res: Reservation = {
    ...r,
    id: uid(),
    status: "pendiente",
    createdAt: Date.now(),
  };
  state = { ...state, reservations: [...(state.reservations ?? []), res] };
  emit();
  return res.id;
}

function withStatus(r: Reservation, status: ReservationStatus): Reservation {
  // Al rechazar una solicitud ya no queda nada que cancelar.
  const { cancelRequest: _req, ...rest } = r;
  const next = status === "rechazada" ? rest : r;
  return { ...next, status, resolvedAt: Date.now() };
}

export function setReservationStatus(id: string, status: ReservationStatus) {
  state = {
    ...state,
    reservations: (state.reservations ?? []).map((r) =>
      r.id === id ? withStatus(r, status) : r,
    ),
  };
  emit();
}

export function requestReservationCancel(id: string, reason: string) {
  state = {
    ...state,
    reservations: (state.reservations ?? []).map((r) =>
      r.id === id ? withCancelRequest(r, reason, Date.now()) : r,
    ),
  };
  emit();
}

export function resolveReservationCancel(id: string, accept: boolean) {
  state = {
    ...state,
    reservations: (state.reservations ?? []).map((r) =>
      r.id === id ? withCancelResolved(r, accept, Date.now()) : r,
    ),
  };
  emit();
}

export function deleteReservation(id: string) {
  state = { ...state, reservations: (state.reservations ?? []).filter((r) => r.id !== id) };
  emit();
}

// ---- Lista de la compra ----
export const SHOPPING_CATEGORIES: ShoppingCategory[] = [
  "Bebidas",
  "Cocina",
  "Limpieza",
  "Baño",
  "Desechables",
  "Otros",
];

const EMPTY_SHOPPING: ShoppingItem[] = [];

export function useShopping(): ShoppingItem[] {
  return useStore((s) => s.shopping ?? EMPTY_SHOPPING);
}

function setShopping(list: ShoppingItem[]) {
  state = { ...state, shopping: list };
  emit();
}

export function addShoppingItem(
  item: Omit<ShoppingItem, "id" | "createdAt" | "bought">,
) {
  const it: ShoppingItem = { ...item, id: uid(), createdAt: Date.now(), bought: false };
  setShopping([...(state.shopping ?? []), it]);
  return it.id;
}

export function updateShoppingItem(id: string, patch: Partial<ShoppingItem>) {
  setShopping((state.shopping ?? []).map((i) => (i.id === id ? { ...i, ...patch } : i)));
}

export function markShoppingBought(id: string, boughtBy: string, cost?: number) {
  updateShoppingItem(id, { bought: true, boughtBy, boughtAt: Date.now(), cost });
}

export function markShoppingPending(id: string) {
  updateShoppingItem(id, { bought: false, boughtBy: undefined, boughtAt: undefined, cost: undefined });
}

export function deleteShoppingItem(id: string) {
  setShopping((state.shopping ?? []).filter((i) => i.id !== id));
}

export function clearBoughtShopping() {
  setShopping((state.shopping ?? []).filter((i) => !i.bought));
}

// ---- Stock bodega ----
const EMPTY_STOCK_ITEMS: StockItem[] = [];
const EMPTY_STOCK_MOVES: StockMove[] = [];

export function useStockItems(): StockItem[] {
  return useStore((s) => s.stockItems ?? EMPTY_STOCK_ITEMS);
}

export function useStockMoves(): StockMove[] {
  return useStore((s) => s.stockMoves ?? EMPTY_STOCK_MOVES);
}

export function addStockItem(name: string, qty: number, who: string, family: StockFamily = "Otros") {
  const item: StockItem = { id: uid(), name: name.trim(), family, qty: 0, createdAt: Date.now() };
  state = { ...state, stockItems: [...(state.stockItems ?? []), item] };
  emit();
  if (qty > 0) moveStock(item.id, "entrada", qty, who);
  return item.id;
}

export function renameStockItem(id: string, name: string) {
  const v = name.trim();
  if (!v) return;
  state = {
    ...state,
    stockItems: (state.stockItems ?? []).map((i) => (i.id === id ? { ...i, name: v } : i)),
  };
  emit();
}

export function setStockFamily(id: string, family: StockFamily) {
  state = {
    ...state,
    stockItems: (state.stockItems ?? []).map((i) => (i.id === id ? { ...i, family } : i)),
  };
  emit();
}

export function deleteStockItem(id: string) {
  state = { ...state, stockItems: (state.stockItems ?? []).filter((i) => i.id !== id) };
  emit();
}

// entrada: suma; subida: resta (no baja de 0); ajuste: fija el stock real
export function moveStock(itemId: string, type: StockMoveType, qty: number, who: string) {
  const item = (state.stockItems ?? []).find((i) => i.id === itemId);
  if (!item) return;
  const before = item.qty;
  let after = before;
  let moved = qty;
  if (type === "entrada") after = before + qty;
  else if (type === "subida") {
    moved = Math.min(qty, before);
    after = before - moved;
  } else after = Math.max(0, qty);
  if (type !== "ajuste" && moved <= 0) return;
  if (type === "ajuste" && after === before) return;
  const move: StockMove = {
    id: uid(),
    itemId,
    itemName: item.name,
    type,
    qty: type === "ajuste" ? after : moved,
    before,
    after,
    who,
    ts: Date.now(),
  };
  state = {
    ...state,
    stockItems: (state.stockItems ?? []).map((i) => (i.id === itemId ? { ...i, qty: after } : i)),
    stockMoves: [move, ...(state.stockMoves ?? [])].slice(0, 500),
  };
  emit();
}

export function clearStockMoves() {
  state = { ...state, stockMoves: [] };
  emit();
}
