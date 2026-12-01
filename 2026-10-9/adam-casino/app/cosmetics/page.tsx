"use client";

import Link from "next/link";

const corners = [
  {
    name: "The Gift Shop",
    icon: "🎁",
    accent: "from-fuchsia-300 to-pink-600",
    description: "Spend your winnings on badges for the lodge — show them off in UNO, Battleships, craps, roulette and blackjack.",
    href: "/shop",
  },
  {
    name: "The Alces Pass",
    icon: "⚓",
    accent: "from-amber-300 to-amber-600",
    description: "Earn season XP from every bet. A free track for everyone — or unlock the premium track and claim the full Lord Nelson set at level 40. Pass cosmetics are exclusive and never sold in the shop.",
    href: "/battlepass",
  },
  {
    name: "Your Locker",
    icon: "🗄️",
    accent: "from-emerald-300 to-teal-600",
    description: "Everything you own in one place — equip badges, titles and game skins from the gift shop and the Alces Pass.",
    href: "/locker",
  },
];

export default function Cosmetics() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(217,70,239,0.2),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(37,99,235,0.16),_transparent_35%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-400 text-2xl text-[#071426]">🫎</span>
          <span className="font-serif text-xl font-bold">Alces Casino</span>
        </Link>
        <Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">← Back to the floor</Link>
      </nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-20 pt-10 lg:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-fuchsia-300">Side room</p>
        <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Cosmetics Corner</h1>
        <p className="mt-3 max-w-2xl text-sm text-sky-100/65">Everything in the lodge that isn&apos;t a bet. Win badges and skins, earn season rewards on the pass, and dress your table from your locker.</p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {corners.map((corner) => (
            <Link
              key={corner.href}
              href={corner.href}
              className="group rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-2xl shadow-lg ${corner.accent}`}>{corner.icon}</div>
              <h2 className="mt-4 font-serif text-2xl font-bold group-hover:text-fuchsia-200">{corner.name}</h2>
              <p className="mt-2 text-sm leading-6 text-sky-100/65">{corner.description}</p>
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-fuchsia-300/80">Enter →</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
