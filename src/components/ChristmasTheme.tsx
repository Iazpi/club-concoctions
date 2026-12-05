import { useEffect, useId, useState } from "react";

type Flake = { left: number; size: number; dur: number; delay: number; drift: number; op: number };

export function Snowfall() {
  const [flakes, setFlakes] = useState<Flake[]>([]);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = reduce ? 0 : window.innerWidth < 640 ? 35 : 60;
    setFlakes(
      Array.from({ length: n }, () => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        dur: 9 + Math.random() * 12,
        delay: -Math.random() * 20,
        drift: (Math.random() - 0.5) * 80,
        op: 0.45 + Math.random() * 0.5,
      })),
    );
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.op,
            animationDuration: `${f.dur}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

/** Hoja de acebo con bordes espinosos (eje a lo largo de X, 0→40). */
const HOLLY_LEAF =
  "M0 0 C3 -4 6 -7 9 -6 L10 -10 C12 -8 14 -8 16 -9 L17 -12 C19 -10 22 -10 24 -10 L25 -13 C27 -10 30 -9 33 -8 L35 -10 C37 -6 39 -3 40 0 C39 3 37 6 35 10 L33 8 C30 9 27 10 25 13 L24 10 C22 10 19 10 17 12 L16 9 C14 8 12 8 10 10 L9 6 C6 7 3 4 0 0Z";

function HollyLeaf({ transform, grad }: { transform: string; grad: string }) {
  return (
    <g transform={transform}>
      <path d={HOLLY_LEAF} fill={`url(#${grad})`} stroke="oklch(0.25 0.05 158)" strokeWidth="0.5" strokeLinejoin="round" />
      <path d="M1 0 Q20 -1 39 0" fill="none" stroke="oklch(0.72 0.07 140)" strokeWidth="0.7" opacity="0.7" />
      {[10, 17, 25, 33].map((x) => (
        <g key={x} stroke="oklch(0.7 0.07 140)" strokeWidth="0.4" opacity="0.45" fill="none">
          <path d={`M${x - 3} -0.3 Q${x} -3 ${x + 1} -6`} />
          <path d={`M${x - 3} 0.3 Q${x} 3 ${x + 1} 6`} />
        </g>
      ))}
      <path d="M4 -2 C12 -7 24 -8 34 -5" fill="none" stroke="white" strokeWidth="1" opacity="0.18" strokeLinecap="round" />
    </g>
  );
}

function Berry({ cx, cy, grad }: { cx: number; cy: number; grad: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="4" fill={`url(#${grad})`} />
      <circle cx={cx - 1.3} cy={cy - 1.4} r="1.1" fill="white" opacity="0.75" />
      <circle cx={cx + 1.2} cy={cy + 1.8} r="0.5" fill="oklch(0.25 0.06 20)" opacity="0.8" />
    </g>
  );
}

function Holly({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const g1 = `hl1${id}`, g2 = `hl2${id}`, br = `hb${id}`;
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="0" y1="-12" x2="0" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="oklch(0.5 0.1 150)" />
          <stop offset="0.5" stopColor="oklch(0.4 0.09 155)" />
          <stop offset="1" stopColor="oklch(0.28 0.06 160)" />
        </linearGradient>
        <linearGradient id={g2} x1="0" y1="-12" x2="0" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="oklch(0.44 0.09 152)" />
          <stop offset="1" stopColor="oklch(0.24 0.05 162)" />
        </linearGradient>
        <radialGradient id={br} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="oklch(0.7 0.2 28)" />
          <stop offset="0.55" stopColor="oklch(0.5 0.19 25)" />
          <stop offset="1" stopColor="oklch(0.3 0.12 20)" />
        </radialGradient>
      </defs>
      <HollyLeaf transform="translate(32 20) rotate(200) scale(0.72)" grad={g2} />
      <HollyLeaf transform="translate(30 22) rotate(-25) scale(0.78)" grad={g1} />
      <HollyLeaf transform="translate(32 20) rotate(150) scale(0.7)" grad={g1} />
      <Berry cx={29} cy={18} grad={br} />
      <Berry cx={35.5} cy={19.5} grad={br} />
      <Berry cx={32} cy={13} grad={br} />
    </svg>
  );
}

function CandyCane({ className, direction = "right" }: { className?: string; direction?: "left" | "right" }) {
  return (
    <svg viewBox="0 0 20 40" className={className} aria-hidden="true">
      <defs>
        <pattern id="cane-stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--xmas-cream)" />
          <rect width="3" height="6" fill="var(--xmas-red)" />
        </pattern>
      </defs>
      <g transform={direction === "left" ? "translate(20 0) scale(-1 1)" : undefined}>
        <path d="M6 38V12a5 5 0 0 1 10 0" fill="none" stroke="var(--xmas-red-dark)" strokeWidth="5.6" strokeLinecap="round" opacity="0.35" />
        <path d="M6 38V12a5 5 0 0 1 10 0" fill="none" stroke="url(#cane-stripes)" strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function SantaHat({ className, outline }: { className?: string; outline?: boolean }) {
  const id = useId().replace(/:/g, "");
  const red = `sr${id}`, fur = `sf${id}`, pom = `sp${id}`;
  // Contorno marrón para que el pelo blanco no se pierda sobre fondos claros.
  const line = outline ? "oklch(0.4 0.09 55)" : undefined;
  const sw = outline ? 1.6 : 0;
  return (
    <svg viewBox="0 0 48 38" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="oklch(0.6 0.18 27)" />
          <stop offset="0.55" stopColor="oklch(0.47 0.17 25)" />
          <stop offset="1" stopColor="oklch(0.32 0.12 22)" />
        </linearGradient>
        <linearGradient id={fur} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" />
          <stop offset="1" stopColor="oklch(0.86 0.015 80)" />
        </linearGradient>
        <radialGradient id={pom} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="white" />
          <stop offset="1" stopColor="oklch(0.84 0.015 80)" />
        </radialGradient>
      </defs>
      {/* cuerpo con pliegue que cae hacia la derecha */}
      <path d="M6 28 C7 16 14 6 25 5 C33 4 39 9 41 18 C38 15 34 14 31 16 C33 19 33 24 32 28 Z" fill={`url(#${red})`} stroke={line} strokeWidth={sw} strokeLinejoin="round" />
      <path d="M25 5 C33 4 39 9 41 18 C38 15 34 14 31 16 C30 11 28 8 25 5Z" fill="oklch(0.3 0.1 22)" opacity="0.45" />
      <path d="M12 24 C14 15 19 9 25 7" fill="none" stroke="white" strokeWidth="1.4" opacity="0.18" strokeLinecap="round" />
      <path d="M20 27 C21 20 24 14 28 11" fill="none" stroke="oklch(0.28 0.1 22)" strokeWidth="1" opacity="0.35" strokeLinecap="round" />
      {/* ribete de pelo con borde irregular */}
      <path
        d="M3 27 C3 24 5 23 7 24 C8 22 11 22 12 24 C14 22 17 22 18 24 C20 22 23 22 24 24 C26 22 29 22 30 24 C32 22 35 23 35 26 C37 27 37 31 35 32 C35 35 32 35 30 34 C28 36 25 36 24 34 C22 36 19 36 18 34 C16 36 13 36 12 34 C10 36 7 35 6 33 C3 34 2 30 3 27Z"
        fill={`url(#${fur})`}
        stroke={line}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <g fill="oklch(0.8 0.015 80)" opacity="0.6">
        <circle cx="9" cy="31" r="0.7" /><circle cx="15" cy="29" r="0.6" /><circle cx="21" cy="31.5" r="0.7" />
        <circle cx="27" cy="29" r="0.6" /><circle cx="32" cy="31" r="0.7" />
      </g>
      {/* pompón esponjoso */}
      <path d="M41 13 C43 12 46 13 46 16 C48 17 48 21 46 22 C46 25 42 26 41 24 C38 25 36 22 37 20 C35 18 37 14 39 15 C39 13 40 13 41 13Z" fill={`url(#${pom})`} stroke={line} strokeWidth={sw} strokeLinejoin="round" />
      <circle cx="40" cy="16.5" r="1.2" fill="white" opacity="0.9" />
    </svg>
  );
}

/** Adornos alrededor de un icono del lanzador; varía según la posición. */
export function ChristmasDecor({ variant }: { variant: number }) {
  const v = variant % 3;
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {v === 0 && (
        <>
          <SantaHat className="absolute -top-4 -right-3 w-11 rotate-[18deg] drop-shadow-sm" />
          <Holly className="absolute -bottom-1 -left-4 w-9 -rotate-12 drop-shadow-sm" />
        </>
      )}
      {v === 1 && (
        <>
          <Holly className="absolute -top-3 -left-4 w-10 -rotate-[20deg] drop-shadow-sm" />
          <CandyCane direction="left" className="absolute -bottom-2 -right-2 w-5 rotate-[15deg] drop-shadow-sm" />
        </>
      )}
      {v === 2 && (
        <>
          <CandyCane direction="right" className="absolute -top-3 -left-2 w-5 -rotate-[20deg] drop-shadow-sm" />
          <Holly className="absolute -bottom-2 -right-4 w-9 rotate-12 drop-shadow-sm" />
        </>
      )}
    </span>
  );
}
