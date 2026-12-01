
"use client";

import { useMemo, type CSSProperties } from "react";

/** How long a chip takes to fall + bounce. Keep in sync with the CSS below. */
export const fallMs = (row: number) => 420 + (row + 1) * 70;

const COLORS = ["#fda4af", "#fcd34d", "#6ee7b7", "#7dd3fc", "#f9a8d4", "#ffffff"];

export function Confetti({ count = 44 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        dur: 2.2 + Math.random() * 1.6,
        size: 7 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        drift: (Math.random() - 0.5) * 220,
        spin: 360 + Math.random() * 720,
      })),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="c4fx-confetti"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 0.45,
              background: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--drift": `${p.drift}px`,
              "--spin": `${p.spin}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function C4Styles() {
  return (
    <style>{`
      /* Chip falls from above the board, then bounces twice */
      @keyframes c4fx-fall {
        0%   { opacity: 0; transform: translateY(calc(var(--fall, 1) * -115%)); animation-timing-function: cubic-bezier(.55,0,.95,.55); }
        6%   { opacity: 1; }
        62%  { transform: translateY(0);     animation-timing-function: ease-out; }
        78%  { transform: translateY(-16%);  animation-timing-function: ease-in; }
        90%  { transform: translateY(0);     animation-timing-function: ease-out; }
        95%  { transform: translateY(-4%);   animation-timing-function: ease-in; }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes c4fx-ring  { 0% { transform: scale(.7); opacity: 0; } 55% { transform: scale(1.15); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
      @keyframes c4fx-glow  { 0%,100% { box-shadow: 0 0 0 rgba(252,211,77,0); } 50% { box-shadow: 0 0 18px 6px rgba(252,211,77,.85); } }
      @keyframes c4fx-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(52,211,153,0); } 50% { box-shadow: 0 0 14px 2px rgba(52,211,153,.55); } }
      @keyframes c4fx-last  { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
      @keyframes c4fx-shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
      @keyframes c4fx-confetti {
        0%   { transform: translate(0, -10vh) rotate(0); opacity: 1; }
        100% { transform: translate(var(--drift), 110vh) rotate(var(--spin)); opacity: 1; }
      }

      /* Solo game */
      .c4-coin { animation: c4fx-fall calc(420ms + var(--fall, 1) * 70ms) both; }
      .c4-coin::after { content: ""; position: absolute; inset: 10% 20% 55% 20%; border-radius: 9999px; background: linear-gradient(rgba(255,255,255,.55), transparent); }
      .c4-winring { animation: c4fx-ring 500ms ease-out both, c4fx-glow 1s ease-in-out infinite;
                    animation-delay: calc(var(--i, 0) * 110ms), calc(var(--i, 0) * 110ms + 500ms); }
      .c4-lastring { animation: c4fx-last 1.2s ease-in-out infinite; }
      .c4-pulse { animation: c4fx-pulse 1.6s ease-in-out infinite; }
      .c4-shake { animation: c4fx-shake 520ms ease-in-out both; }

      /* Multiplayer */
      .c4m-fall { animation: c4fx-fall calc(420ms + var(--fall, 1) * 70ms) both; }
      .c4fx-win { animation: c4fx-glow 1s ease-in-out infinite; }

      .c4fx-confetti { position: absolute; top: 0; border-radius: 2px; animation: c4fx-confetti 3s ease-in forwards; }

      @media (prefers-reduced-motion: reduce) {
        .c4-coin, .c4-winring, .c4-lastring, .c4-pulse, .c4-shake,
        .c4m-fall, .c4fx-win, .c4fx-confetti { animation: none !important; }
      }
    `}</style>
  );
}
