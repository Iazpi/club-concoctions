import { useEffect, useState } from "react";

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

const HOLLY_LEAF = "M0 0c3-3 5 1 8-1c1 3 4 3 5 1c2 2 5 1 7 2c-2 1-5 0-7 2c-1-2-4-2-5 1c-3-2-5 2-8-1z";

function Holly({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 28" className={className} aria-hidden="true">
      <path d={HOLLY_LEAF} transform="translate(2 12) rotate(-18)" fill="var(--xmas-green)" />
      <path d={HOLLY_LEAF} transform="translate(42 13) scale(-1 1) rotate(-18)" fill="var(--xmas-green-dark)" />
      <circle cx="20" cy="10" r="3.4" fill="var(--xmas-red)" />
      <circle cx="25.5" cy="11.5" r="3.4" fill="var(--xmas-red-dark)" />
      <circle cx="22.5" cy="6" r="3.4" fill="var(--xmas-red)" />
      <circle cx="21.3" cy="5" r="0.9" fill="white" opacity="0.6" />
    </svg>
  );
}

function CandyCane({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 40" className={className} aria-hidden="true">
      <defs>
        <pattern id="cane-stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--xmas-cream)" />
          <rect width="3" height="6" fill="var(--xmas-red)" />
        </pattern>
      </defs>
      <path d="M6 38V12a5 5 0 0 1 10 0" fill="none" stroke="var(--xmas-red-dark)" strokeWidth="5.6" strokeLinecap="round" opacity="0.35" />
      <path d="M6 38V12a5 5 0 0 1 10 0" fill="none" stroke="url(#cane-stripes)" strokeWidth="4.6" strokeLinecap="round" />
    </svg>
  );
}

function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 30" className={className} aria-hidden="true">
      <path d="M6 22C8 10 16 3 26 5c5 1 8 6 9 12-3-3-6-4-8-3 2 2 2 5 1 8z" fill="var(--xmas-red)" />
      <path d="M26 5c5 1 8 6 9 12-3-3-6-4-8-3" fill="var(--xmas-red-dark)" />
      <rect x="3" y="20" width="28" height="7" rx="3.5" fill="var(--xmas-cream)" />
      <circle cx="35" cy="18" r="3.8" fill="var(--xmas-cream)" />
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
          <SantaHat className="absolute -top-4 -right-3 w-10 rotate-[18deg] drop-shadow-sm" />
          <Holly className="absolute -bottom-1 -left-4 w-9 -rotate-12 drop-shadow-sm" />
        </>
      )}
      {v === 1 && (
        <>
          <Holly className="absolute -top-3 -left-4 w-10 -rotate-[20deg] drop-shadow-sm" />
          <CandyCane className="absolute -bottom-1 -right-3 w-4 rotate-[15deg] drop-shadow-sm" />
        </>
      )}
      {v === 2 && (
        <>
          <CandyCane className="absolute -top-2 -left-2 w-4 -rotate-[20deg] drop-shadow-sm" />
          <Holly className="absolute -bottom-2 -right-4 w-9 rotate-12 drop-shadow-sm" />
        </>
      )}
    </span>
  );
}
