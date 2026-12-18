"use client";

import { useEffect, useState } from "react";

// One public die, dropped in from the casino's craps table: it tumbles, half-way through it
// shows the real result, then lands. The face arrives with the room view — nothing here rolls
// its own outcome.
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const ROLL_MS = 900;
const SWAP_AT_MS = 580;

const FACES = [1, 2, 3, 4, 5, 6, 5, 3, 6, 2, 4, 1, 6, 3, 5, 1, 2, 4, 6, 3];

export function ElfDie({ face, size = "h-20 w-20" }: { face: number; size?: string }) {
  const [shown, setShown] = useState(1);
  const [motion, setMotion] = useState<"tumble-a" | "tumble-b" | "land" | "idle">("tumble-a");

  useEffect(() => {
    const flip = setInterval(() => {
      setShown(FACES[Math.floor(Math.random() * FACES.length)]);
    }, 75);
    const swap = setTimeout(() => {
      clearInterval(flip);
      setShown(face);
      setMotion("land");
    }, SWAP_AT_MS);
    return () => {
      clearInterval(flip);
      clearTimeout(swap);
    };
  }, [face]);

  const pips = PIPS[shown] ?? PIPS[1];
  return (
    <div className={`relative ${size}`}>
      <div
        aria-hidden
        className={`craps-shadow absolute -bottom-2 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-black/50 blur-md ${
          motion === "tumble-a" || motion === "tumble-b" ? "craps-shadow-roll" : ""
        }`}
      />
      <div
        role="img"
        aria-label={`Die showing ${face}`}
        className={`elf-die grid h-full w-full grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border border-[--color-gold] bg-gradient-to-br from-white to-slate-300 p-2 shadow-[0_10px_20px_rgba(0,0,0,0.4)] ${
          motion === "tumble-a" ? "craps-tumble-a" : motion === "tumble-b" ? "craps-tumble-b" : motion === "land" ? "craps-land" : ""
        }`}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="flex items-center justify-center">
            {pips.includes(i) && <span className="block h-[76%] w-[76%] rounded-full bg-[--color-holly-deep] shadow-[inset_0_2px_3px_rgba(0,0,0,0.4)]" />}
          </span>
        ))}
      </div>
    </div>
  );
}

/** The die plus its inline keyframes, stolen honourably from the house's craps table. */
export function ElfDieStyles() {
  return (
    <style>{`
      @keyframes craps-tumble-a {
        0%   { transform: translate(-90px, -70px) rotate(0deg) scale(0.75); }
        35%  { transform: translate(-30px, 12px) rotate(320deg) scale(1.08); }
        60%  { transform: translate(10px, -26px) rotate(540deg) scale(1.03); }
        100% { transform: translate(0, 0) rotate(700deg) scale(1); }
      }
      @keyframes craps-tumble-b {
        0%   { transform: translate(90px, -80px) rotate(0deg) scale(0.75); }
        35%  { transform: translate(40px, 16px) rotate(-300deg) scale(1.08); }
        60%  { transform: translate(-16px, -30px) rotate(-560deg) scale(1.03); }
        100% { transform: translate(0, 0) rotate(-700deg) scale(1); }
      }
      @keyframes craps-land {
        0%   { transform: translateY(-8px) scale(1.07); }
        55%  { transform: translateY(2px) scale(0.98); }
        100% { transform: translateY(0) scale(1); }
      }
      @keyframes craps-shadow-roll {
        0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.5; }
        35%, 60% { transform: translateX(-50%) scale(0.45); opacity: 0.14; }
      }
      .elf-die-ticker { animation: craps-tumble-a ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-a { animation: craps-tumble-a ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-b { animation: craps-tumble-b ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-land { animation: craps-land 280ms ease-out both; }
      .craps-shadow-roll { animation: craps-shadow-roll ${ROLL_MS}ms ease-in-out both; }
      @media (prefers-reduced-motion: reduce) {
        .elf-die-ticker, .craps-tumble-a, .craps-tumble-b, .craps-land, .craps-shadow-roll { animation: none !important; }
      }
    `}</style>
  );
}
