import Link from "next/link";

type ChangeTag = "New game" | "Multiplayer" | "Cosmetics" | "Rebalance" | "Site" | "Fix";

const tagStyles: Record<ChangeTag, string> = {
  "New game": "bg-sky-400/15 text-sky-300 border-sky-300/30",
  Multiplayer: "bg-emerald-400/15 text-emerald-300 border-emerald-300/30",
  Cosmetics: "bg-fuchsia-400/15 text-fuchsia-300 border-fuchsia-300/30",
  Rebalance: "bg-amber-400/15 text-amber-300 border-amber-300/30",
  Site: "bg-white/10 text-sky-100 border-white/20",
  Fix: "bg-rose-400/15 text-rose-300 border-rose-300/30",
};

type Entry = {
  date: string;
  tag: ChangeTag;
  title: string;
  items: string[];
};

const entries: Entry[] = [
  {
    date: "2026-12-21",
    tag: "New game",
    title: "Lodge Estates — six deeds, one lake, no rent",
    items: [
      "Buy one of six limited properties from the lodge (Cabin 12 through the Grand Alces Hotel, 150–2,500 moose bucks), list it at your own price, or trade it to other players.",
      "The house guarantees a 75% buy-back on every deed, forever — the most money any deed can ever drain from circulation is a quarter of its sticker price, so the market can't kill the economy.",
      "Player-to-player trades are zero-sum: the seller keeps 95% of the asking price, the house takes a 5% commission, and no deed earns rent — nothing to farm, only status and leverage.",
      "House-owed credits (from sales, buy-backs and refunds) sit on a claim ledger you collect yourself with one click — no deed or payout can ever be lost to the bank's rules.",
    ],
  },
  {
    date: "2026-12-21",
    tag: "New game",
    title: "The Daily Gauntlet — one brutal shot a day",
    items: [
      "Every UTC day deals one brutally hard variant — Minefield Black (minesweeper), Twenty-One Noir (blackjack three-card 21), the Single Zero Gauntlet (five-win roulette chain) or Lodge Recall (memory inside 26 moves).",
      "One attempt per player per day, win or lose — the attempt burns, the deterministic deal is yours alone, and an unfinished run picks up where it left off.",
      "Stake 1–50 moose bucks up front; payouts reward the brutality: 43× for 24 gems, 10× for exactly 21, 32× for a five-spin chain, 13× for a perfect recall.",
    ],
  },
  {
    date: "2026-12-21",
    tag: "Rebalance",
    title: "Zip tightens up, and the site gets a changelog",
    items: [
      "The Zip clock now runs at roughly 0.7s per cell (0:42 / 1:35 / 2:40) — hesitation starves the run, and timed-out zips forfeit the stake.",
      "Zip payout ladders drop to 2× / 3× / 5× clean: a perfect solve pays like a chance game now, not above one.",
      "Hints cost half the remaining ticket each — one hint on Classic is already underwater.",
      "This changelog goes live: every new table, cabinet and feature will be written up here as it lands.",
    ],
  },
  {
    date: "2026-12-17",
    tag: "New game",
    title: "Zip — the daily puzzle, casino edition",
    items: [
      "Draw one path from the 1 through every numbered cell in order and cover the whole grid, weaving around full wall strips with a single gate crossing.",
      "Three deal families (banded rows, panel columns, weave gates) keep every board reading differently.",
      "Hint ladder, near-miss tokens, dead-end rewind and three grids: Compact 8×8, Classic 12×12, Sprawl 16×16.",
    ],
  },
  {
    date: "2026-12-15",
    tag: "Multiplayer",
    title: "Blackjack opens its full multiplayer table",
    items: [
      "Every seat is a player with a house AI dealer running the shoe.",
      "Round results hold for review, tables vote to go again, and lobbies handle exits cleanly.",
      "Login flow fixes and battle pass XP now awards correctly across all games.",
    ],
  },
  {
    date: "2026-12-14",
    tag: "Cosmetics",
    title: "Lodge Loot Boxes arrive in the gift shop",
    items: [
      "One cosmetic per box, odds inverse to its ladder price — the rarer the skin, the longer the odds.",
      "Boxes value pass cosmetics by how far up the Alces Pass they climb.",
    ],
  },
  {
    date: "2026-12-11",
    tag: "New game",
    title: "The big drop: five cabinets and one con",
    items: [
      "Code Breaker — crack the vault's 4-digit hex code in five tries; later cracks shorten the odds, a lockout pays nothing.",
      "Moose Pachinko — ten-cent steel balls through the pin lattice, antlers pay.",
      "Lodge Lottery — three-panel scratch cards, one ticket in a thousand you won't forget.",
      "Scam or Not — an inbox of too-good-to-be-true offers; take the deal and pray, or walk away and still pay the fee.",
      "Car Match (Jam Garage) — tap-lot traffic puzzles with twelve-deep tunnels and ghost-car fixes.",
    ],
  },
  {
    date: "2026-12-01",
    tag: "New game",
    title: "Poker takes the floor, plus three more tables",
    items: [
      "Texas Hold 'em — eight seats, one 520-card shoe of ten decks reshuffled every 364 draws. Blinds, bet, call, fold — or face the Bank heads-up.",
      "Connect 4 — stronger dealer AI and the arcade submenu system.",
      "8-Ball Pool — pocket your group, clear the table, sink the 8 ball solo or head-to-head.",
      "Cosmetics Corner hub page ties the shop, locker and Alces Pass together.",
    ],
  },
  {
    date: "2026-11-23",
    tag: "New game",
    title: "The Alces Arcade opens its doors",
    items: [
      "Whack-a-Mole and Hoops join as skill-style cabinets that print tickets.",
      "All arcade games register with banking for real stakes.",
    ],
  },
  {
    date: "2026-11-19",
    tag: "Cosmetics",
    title: "Cosmetics and the Alces Pass",
    items: [
      "Badges, titles and table skins for the lodge — buy them in the gift shop, equip them in your locker.",
      "The Alces Pass (battle pass) climbs with XP from every game, with free and premium tracks.",
      "UNO No Mercy rules completed.",
    ],
  },
  {
    date: "2026-11-15",
    tag: "Multiplayer",
    title: "UNO and Battleships go head-to-head",
    items: [
      "Full multiplayer lobbies for UNO and Battleships with permission-fixed rooms.",
      "Battleships gets a UI overhaul.",
    ],
  },
  {
    date: "2026-11-13",
    tag: "New game",
    title: "Craps and Battleships join the floor",
    items: [
      "Roll the dice, make your point, and beat the seven-out.",
      "Hunt the hidden fleet before your ammunition runs out.",
      "Casino-wide UNO ruleset updates.",
    ],
  },
  {
    date: "2026-10-14",
    tag: "New game",
    title: "The 2p Machine becomes the Coin Pusher",
    items: [
      "Drop 2p coins and shove the pile over the edge — low-stakes slots play retired in its favour.",
      "Multi-stake chip betting lands on roulette, and the casino stops taking bets it cannot pay.",
    ],
  },
  {
    date: "2026-10-09",
    tag: "Site",
    title: "Alces Casino opens",
    items: [
      "The first tables: Blackjack, Roulette, UNO, Minesweeper, Plinko, Slots and Crash.",
      "Banking transfers go live — stake, settle and cash out through the lodge account.",
    ],
  },
];

export const metadata = {
  title: "Changelog · Alces Casino",
  description: "Everything new on the casino floor, newest first.",
};

export default function ChangelogPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,_rgba(37,99,235,0.4),_transparent_32%),radial-gradient(circle_at_0%_70%,_rgba(14,116,144,0.22),_transparent_36%)]" />
      <div className="pointer-events-none absolute -right-32 top-28 h-80 w-80 rounded-full border border-sky-300/10 sm:h-96 sm:w-96" />
      <nav className="relative mx-auto flex w-full max-w-4xl items-center justify-between border-b border-white/10 px-6 py-5 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="Alces Casino home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-400 text-2xl text-[#071426] shadow-[0_0_24px_rgba(56,189,248,0.3)]">🫎</span>
          <span className="font-serif text-xl font-bold tracking-wide">Alces Casino</span>
        </Link>
        <Link href="/" className="rounded-full border border-sky-300/30 px-4 py-1.5 text-sm font-bold text-sky-300 transition hover:border-sky-300/60 hover:bg-sky-400/10">← Back to the casino floor</Link>
      </nav>
      <section className="relative mx-auto max-w-4xl px-6 pb-20 pt-12 lg:px-10">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-sky-300">Site journal</p>
        <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight sm:text-5xl">Changelog</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-sky-100/65 sm:text-base">Every new table, cabinet, skin and rule change to hit the floor, newest first.</p>
        <div className="mt-10 space-y-4">
          {entries.map((entry) => (
            <article key={entry.title} className="rounded-2xl border border-white/10 bg-white/[0.05] p-6 shadow-lg shadow-black/10">
              <div className="flex flex-wrap items-center gap-3">
                <time className="font-mono text-xs text-sky-100/50">{entry.date}</time>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${tagStyles[entry.tag]}`}>{entry.tag}</span>
                <h2 className="font-serif text-xl font-bold leading-6">{entry.title}</h2>
              </div>
              <ul className="mt-4 space-y-2 text-sm leading-6 text-sky-100/70">
                {entry.items.map((item) => (
                  <li key={item} className="flex gap-2.5"><span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-sky-400/70" /><span>{item}</span></li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
      <footer className="relative mx-auto flex max-w-4xl flex-col gap-3 border-t border-white/10 px-6 py-7 text-xs text-sky-100/55 sm:flex-row sm:items-center sm:justify-between lg:px-10"><span>© 2026 Alces Casino</span><Link href="/" className="font-bold text-sky-300 transition hover:text-sky-200">Back to the games →</Link></footer>
    </main>
  );
}
