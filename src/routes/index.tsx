import { startSync, PIN_KEY } from "@/lib/store";
import { verifyClubPin } from "@/lib/shared-state.functions";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useStore, setActiveEvent } from "@/lib/store";
import { EventList } from "@/components/EventList";
import { EventView } from "@/components/EventView";
import { History } from "@/components/History";
import { Tariff } from "@/components/Tariff";
import { MvpMonth } from "@/components/MvpMonth";
import { Reservations } from "@/components/Reservations";
import { Shopping } from "@/components/Shopping";
import { Tpv } from "@/components/Tpv";
import { StockBodega } from "@/components/StockBodega";
import { CopperIcon } from "@/components/CopperIcon";
import { Snowfall, ChristmasDecor, SantaHat } from "@/components/ChristmasTheme";
import { getSeason } from "@/lib/season";
import { ArrowLeft, History as HistoryIcon, ListOrdered, Trophy, RefreshCw, CalendarCheck, ShoppingCart, CreditCard, Warehouse, Gamepad2 } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Barro CB · Gestión de consumiciones" },
      {
        name: "description",
        content:
          "App para llevar la cuenta de asistentes y consumiciones en los eventos de Barro CB.",
      },
      { property: "og:title", content: "Barro CB · Gestión de consumiciones" },
      {
        property: "og:description",
        content: "App para llevar la cuenta de asistentes y consumiciones en los eventos de Barro CB.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Tab = "eventos" | "historico" | "mvp" | "tarifa" | "reservas" | "compra" | "tpv" | "stock" | "entretenimiento";

function ToastingGlasses({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g transform="rotate(10 8.2 11.5)">
        <path d="M4.4 3.8h7.2l-.6 4.1a3.1 3.1 0 0 1-3.1 2.7 3.1 3.1 0 0 1-3-2.7Z" />
        <path d="M5 7.2c1.7-.1 3.8.8 5.8.1" />
        <path d="M7.9 10.6v7.3" />
        <path d="M5.3 17.9h5.2" />
      </g>
      <g transform="rotate(-10 15.8 11.5)">
        <path d="M12.4 3.8h7.2l-.5 4.1a3.1 3.1 0 0 1-3.1 2.7 3.1 3.1 0 0 1-3.1-2.7Z" />
        <path d="M13.2 7.3c2 .7 4.1-.2 5.8-.1" />
        <path d="M16.1 10.6v7.3" />
        <path d="M13.5 17.9h5.2" />
      </g>
    </svg>
  );
}

const APPS: { id: Tab; label: string; icon: React.ReactNode; subtitle: string }[] = [
  {
    id: "eventos",
    label: "EVENTOS",
    subtitle: "Comidas y actos",
    icon: <ToastingGlasses className="w-16 h-16 sm:w-20 sm:h-20" />,
  },
  {
    id: "historico",
    label: "HISTÓRICO",
    subtitle: "Consumo mensual",
    icon: <HistoryIcon className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "mvp",
    label: "MVP DEL MES",
    subtitle: "Clasificación",
    icon: <Trophy className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "reservas",
    label: "RESERVAS",
    subtitle: "Local para eventos privados",
    icon: <CalendarCheck className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "compra",
    label: "LISTA DE LA COMPRA",
    subtitle: "Qué falta en el local",
    icon: <ShoppingCart className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "stock",
    label: "STOCK BODEGA",
    subtitle: "Lo que hay abajo",
    icon: <Warehouse className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "tpv",
    label: "TPV",
    subtitle: "Punto de venta rápido",
    icon: <CreditCard className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "tarifa",
    label: "TARIFA",
    subtitle: "Lista de precios",
    icon: <ListOrdered className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
  {
    id: "entretenimiento",
    label: "ENTRETENIMIENTO",
    subtitle: "Juegos y ocio",
    icon: <Gamepad2 className="w-16 h-16 sm:w-20 sm:h-20" strokeWidth={1.5} />,
  },
];

function Index() {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  useEffect(() => {
    startSync();
    setUnlocked(true);
  }, []);
  if (unlocked === null) return null;
  if (!unlocked) return <PinGate onOk={() => { startSync(); setUnlocked(true); }} />;
  return <AppHome />;
}

function PinGate({ onOk }: { onOk: () => void }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    setErr("");
    const r = await verifyClubPin({ data: { pin: pin.trim() } }).catch(() => ({ ok: false }));
    setBusy(false);
    if (r.ok) {
      localStorage.setItem(PIN_KEY, pin.trim());
      onOk();
    } else setErr("PIN incorrecto");
  };
  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="bg-card/90 backdrop-blur-md rounded-2xl border border-border p-6 w-full max-w-xs space-y-3 text-center">
        <h1 className="text-2xl font-bold font-display">Barro CB</h1>
        <p className="text-sm text-muted-foreground">Introduce el PIN del club</p>
        <input
          type="password"
          inputMode="numeric"
          className="input-base text-center"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoFocus
        />
        {err && <p className="text-sm text-destructive">{err}</p>}
        <button className="btn-primary w-full justify-center" disabled={busy || !pin.trim()} onClick={submit}>
          Entrar
        </button>
      </div>
    </div>
  );
}

function SnakeGame({ onClose }: { onClose: () => void }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 390, height: 670 });

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  // The embedded game caps its board at 420px and needs 300px for its
  // heading and controls. Compensate the frame width when scaling so we
  // don't shrink both the game and its available horizontal space.
  const scale = Math.min(1, Math.max(1, size.height) / 720);
  const width = Math.min(size.width / scale, 492);

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-background pb-[env(safe-area-inset-bottom)]">
      <header className="shrink-0 border-b border-border bg-card">
        <div className="flex h-11 items-center gap-2 px-2">
          <button className="btn-ghost !p-2" aria-label="Volver al menú principal de Barro CB" onClick={onClose}>
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-sm">Barro Snake CB</h1>
        </div>
      </header>
      <div ref={areaRef} className="relative min-h-0 flex-1 overflow-hidden">
        <iframe
          src="https://society-snake-social.lovable.app"
          title="Barro Snake CB · Elegir socio y jugar"
          className="absolute top-0 border-0 origin-top-left"
          style={{ width, height: size.height / scale, left: (size.width - width * scale) / 2, transform: `scale(${scale})` }}
          allow="fullscreen"
        />
      </div>
    </div>
  );
}

function AppHome() {
  const [tab, setTab] = useState<Tab | null>(null);
  const [snakeOpen, setSnakeOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const event = useStore((s) =>
    openId ? s.events.find((e) => e.id === openId) ?? null : null,
  );

  const current = APPS.find((a) => a.id === tab);

  const goBack = () => {
    if (event) {
      setOpenId(null);
      setActiveEvent(null);
    } else {
      setTab(null);
    }
  };

  const season = useSeason();

  if (snakeOpen) {
    return (
      <SnakeGame onClose={() => { setSnakeOpen(false); setTab(null); }} />
    );
  }

  return (
    <div className="min-h-screen">
      {season === "navidad" && <Snowfall />}
      <header className="border-b border-border bg-card/95 backdrop-blur-md sticky top-0 z-40">
        <div className={`max-w-3xl mx-auto px-4 flex items-center gap-3 ${!event && !current && season === "navidad" ? "pt-8 pb-3" : "py-3"}`}>
          {event || tab ? (
            <button className="btn-ghost !p-2" onClick={goBack} aria-label="Volver">
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground grid place-items-center font-display font-bold">
              B
            </div>
          )}
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <h1 className={`font-bold ${event || current ? "text-lg truncate" : "text-2xl whitespace-nowrap"}`}>
              {event ? (
                event.name
              ) : current ? (
                current.label
              ) : (
                <>
                  Barro{" "}
                  <span className="relative inline-block">
                    C
                    <span className="relative inline-block">
                      B
                      {season === "navidad" && (
                        <SantaHat
                          outline
                          className="absolute bottom-[0.86em] left-1/2 -translate-x-[45%] w-[1.6em] -rotate-[8deg]"
                        />
                      )}
                    </span>
                  </span>
                </>
              )}
            </h1>
            {(event || current) && (
              <p className="text-xs text-muted-foreground">
                {event ? "Cuenta del evento" : current!.subtitle}
              </p>
            )}
          </div>

          <button
            className="btn-ghost !p-2 text-info hover:bg-white/40"
            onClick={() => window.location.reload()}
            title="Recargar aplicación"
            aria-label="Recargar aplicación"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-4 pb-16">
        {event ? (
          <EventView event={event} />
        ) : tab === "eventos" ? (
          <EventList onOpen={(id) => setOpenId(id)} />
        ) : tab === "historico" ? (
          <History />
        ) : tab === "mvp" ? (
          <MvpMonth />
        ) : tab === "tarifa" ? (
          <Tariff />
        ) : tab === "reservas" ? (
          <Reservations />
        ) : tab === "compra" ? (
          <Shopping />
        ) : tab === "stock" ? (
          <StockBodega />
        ) : tab === "tpv" ? (
          <Tpv onClose={() => setTab(null)} />
        ) : tab === "entretenimiento" ? (
          <section aria-label="Juegos" className="py-8 sm:py-12 flex justify-center">
            <button
              onClick={() => setSnakeOpen(true)}
              className="group flex flex-col items-center gap-4 rounded-xl px-8 py-6 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
              aria-label="Jugar a Barro Snake CB"
            >
              <span className="text-8xl leading-none transition-transform group-hover:scale-110 group-active:scale-95" aria-hidden="true">
                🐍
              </span>
              <span className="font-semibold text-lg">Barro Snake CB</span>
            </button>
          </section>
        ) : (
          <Launcher onOpen={setTab} />
        )}
      </main>
    </div>
  );
}

function useSeason() {
  const [season, setSeason] = useState<ReturnType<typeof getSeason>>(null);
  useEffect(() => setSeason(getSeason()), []);
  return season;
}

function Launcher({ onOpen }: { onOpen: (t: Tab) => void }) {
  const season = useSeason();
  return (
    <div className="py-8 sm:py-12 min-h-[calc(100dvh-4rem)] flex items-center justify-center">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-10 sm:gap-x-10 sm:gap-y-14 w-full max-w-2xl mx-auto px-4">
        {APPS.map((a, i) => (
          <button
            key={a.id}
            onClick={() => onOpen(a.id)}
            className="group flex flex-col items-center gap-3 focus:outline-none text-primary"
          >
            <span className="relative inline-flex transition-transform group-hover:scale-110 group-active:scale-95">
              <CopperIcon icon={a.icon} />
              {season === "navidad" && <ChristmasDecor variant={i} />}
            </span>
            <span className="text-xs sm:text-sm font-semibold tracking-wide text-center text-foreground">
              {a.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

