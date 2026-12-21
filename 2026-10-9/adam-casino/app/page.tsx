import Link from "next/link";
import AccountStatus from "./components/AccountStatus";

const games = [
  {
  name: "Lodge Estates",
  description: "Buy, trade and flip deeds around the lake — six limited properties with a guaranteed house buy-back.",
  icon: "🏠",
  accent: "from-emerald-300 to-teal-600",
  href: "/estates",
},
{
  name: "Daily Gauntlet",
  description: "One brutally hard variant a day, one shot a day, win or lose — clear it and the house pays big.",
  icon: "🔥",
  accent: "from-fuchsia-300 to-purple-600",
  href: "/daily",
},
{
  name: "Blackjack", description: "Beat the dealer and get as close to 21 as you can — solo, or as a whole table playing the host.", icon: "21", accent: "from-sky-300 to-blue-600", href: "/blackjack" },
  { name: "Roulette", description: "Place your bets, spin the wheel, and trust your luck.", icon: "0", accent: "from-blue-300 to-indigo-600", href: "/roulette" },
  { name: "UNO", description: "Match colors, stack cards, and be first to shout UNO.", icon: "UNO", accent: "from-indigo-300 to-violet-600", href: "/uno" },
  { name: "Minesweeper", description: "Reveal safe tiles, avoid the mines, and clear the board.", icon: "💣", accent: "from-emerald-300 to-teal-600", href: "/minesweeper" },
  { name: "Plinko", description: "Drop your chip and watch it bounce toward the big prize.", icon: "●", accent: "from-violet-300 to-purple-600", href: "/plinko" },
  { name: "Slots", description: "Spin the reels and line up three moose for the jackpot.", icon: "🎰", accent: "from-amber-300 to-orange-600", href: "/slots" },
  { name: "2p Machine", description: "The classic coin pusher — drop 2p coins and shove the pile over the edge.", icon: "🪙", accent: "from-lime-300 to-emerald-600", href: "/coin-pusher" },
  { name: "Crash", description: "Ride the multiplier higher, then cash out before it crashes.", icon: "↗", accent: "from-orange-300 to-red-600", href: "/crash" },
  { name: "Craps", description: "Roll the dice, make your point, and beat the seven-out.", icon: "🎲", accent: "from-rose-300 to-red-600", href: "/craps" },
  { name: "Battleships", description: "Hunt the hidden fleet before your ammunition runs out.", icon: "⚓", accent: "from-cyan-300 to-blue-600", href: "/battleships" },
  { name: "Connect 4", description: "Drop discs and line up four — solo against the dealer or head-to-head.", icon: "🔴", accent: "from-rose-300 to-amber-500", href: "/connect4" },
  { name: "Texas Hold 'em", description: "Eight seats, one 520-card shoe. Blinds, bet, call, fold — or face the Bank.", icon: "♠", accent: "from-emerald-300 to-green-600", href: "/poker" },
  { name: "8-Ball Pool", description: "Pocket your group, clear the table, and sink the 8 ball against the dealer or a friend.", icon: "🎱", accent: "from-emerald-300 to-lime-600", href: "/pool" },
  { name: "Code Breaker", description: "Crack the vault's 4-digit hex code in five tries — the later you crack it, the shorter the odds, and a lockout pays nothing.", icon: "🔐", accent: "from-purple-300 to-indigo-600", href: "/codebreaker" },
  { name: "Moose Pachinko", description: "Buy a volley of 10-cent steel balls, fire them through the pin lattice, and let the antlers pay.", icon: "🌰", accent: "from-yellow-300 to-amber-600", href: "/pachinko" },
  { name: "Lodge Lottery", description: "Fruit-machine scratch cards — three panels, one prize, and one ticket in a thousand you won't forget.", icon: "🎟️", accent: "from-pink-300 to-rose-600", href: "/scratchcards" },
  { name: "Scam or Not", description: "An inbox full of too-good-to-be-true offers. Take the deal and pray — or walk away and still pay a fee.", icon: "📬", accent: "from-amber-300 to-orange-600", href: "/scam" },  { name: "Alces Arcade", description: "Skill-style cabinets — whack the moles, sink the hoops, print tickets.", icon: "🕹️", accent: "from-orange-300 to-amber-600", href: "/arcade" },
  { name: "Zip", description: "LinkedIn's daily puzzle, casino edition — draw one path through every numbered cell in order and cover the whole grid. Solve it and print the multiple; each hint steps the odds down.", icon: "🧩", accent: "from-sky-300 to-cyan-600", href: "/zip" },
];

const cosmeticsHub = { name: "Cosmetics Corner", description: "Badges, titles and table skins for the lodge — buy them in the gift shop, earn them on the Alces Pass, and equip everything in your locker.", icon: "🎀", accent: "from-fuchsia-300 to-pink-600", href: "/cosmetics" };

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,_rgba(37,99,235,0.4),_transparent_32%),radial-gradient(circle_at_0%_70%,_rgba(14,116,144,0.22),_transparent_36%)]" />
      <div className="pointer-events-none absolute -right-32 top-28 h-80 w-80 rounded-full border border-sky-300/10 sm:h-96 sm:w-96" />
      <div className="pointer-events-none absolute -right-20 top-40 h-64 w-64 rounded-full border border-sky-300/10 sm:h-80 sm:w-80" />
      <nav className="relative mx-auto flex w-full max-w-7xl items-center justify-between border-b border-white/10 px-6 py-5 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="Alces Casino home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400 text-2xl text-[#071426] shadow-[0_0_24px_rgba(56,189,248,0.3)]">🫎</span>
          <span className="font-serif text-xl font-bold tracking-wide">Alces Casino</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/changelog" className="rounded-full border border-sky-300/30 px-4 py-2 text-sm font-semibold text-sky-300 transition hover:border-sky-300/60 hover:bg-sky-400/10">Changelog</Link>
          <AccountStatus />
        </div>
      </nav>
      <section className="relative mx-auto max-w-7xl px-6 pb-16 pt-12 lg:px-10 lg:pt-16">
        <div className="grid items-end gap-10 lg:grid-cols-[1fr_360px]">
          <div className="max-w-2xl">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-sky-300">Welcome to the herd</p>
            <h1 className="font-serif text-5xl font-bold leading-[1.02] tracking-tight text-white sm:text-7xl">Find your edge<span className="block text-sky-300">at the table.</span></h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-sky-100/65 sm:text-lg">A winter lodge of classic casino games, quick rounds, and big moments. Pick a table and make your move.</p>
          </div>
        </div>
        <div id="games" className="mt-20 scroll-mt-8">
          <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300/70">The lodge</p><h2 className="mt-2 font-serif text-3xl font-bold">Choose your game</h2></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              <Link key={game.name} href={game.href} className="group relative flex min-h-60 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06] p-6 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-sky-300/50 hover:bg-white/[0.1] hover:shadow-sky-950/40">
                <div><span aria-hidden="true" className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${game.accent} ${game.name === "UNO" ? "text-base tracking-tight" : "text-3xl"} font-serif font-bold text-white shadow-lg transition duration-300 group-hover:scale-105`}>{game.icon}</span></div>
                <div><h3 className="font-serif text-2xl font-bold">{game.name}</h3><p className="mt-2 text-sm leading-5 text-sky-100/65">{game.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-sky-300 transition group-hover:gap-3">Play now <span aria-hidden="true">→</span></span></div>
              </Link>
            ))}
            <Link href={cosmeticsHub.href} className="group relative flex min-h-60 flex-col justify-between overflow-hidden rounded-2xl border border-fuchsia-300/25 bg-fuchsia-400/[0.08] p-6 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-fuchsia-300/60 hover:bg-fuchsia-400/[0.14] hover:shadow-fuchsia-950/40">
              <div><span aria-hidden="true" className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${cosmeticsHub.accent} text-3xl font-serif font-bold text-white shadow-lg transition duration-300 group-hover:scale-105`}>{cosmeticsHub.icon}</span></div>
              <div><h3 className="font-serif text-2xl font-bold">{cosmeticsHub.name}</h3><p className="mt-2 text-sm leading-5 text-sky-100/65">{cosmeticsHub.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-fuchsia-300 transition group-hover:gap-3">Browse cosmetics <span aria-hidden="true">→</span></span></div>
            </Link>
          </div>
        </div>
      </section>
      <footer className="relative mx-auto flex max-w-7xl flex-col gap-3 border-t border-white/10 px-6 py-7 text-xs text-sky-100/55 sm:flex-row sm:items-center sm:justify-between lg:px-10"><span>© 2026 Alces Casino · <Link href="/changelog" className="font-bold text-sky-300 transition hover:text-sky-200">Changelog</Link></span><span>Play responsibly · 18+</span></footer>
    </main>
  );
}
