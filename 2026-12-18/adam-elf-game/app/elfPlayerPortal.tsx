"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  achievementName,
  BUILD,
  applySeatFromUrl,
  clearSeat,
  dollars,
  feedLine,
  KIND_TITLES,
  rankRowsForRail,
  secondsLeft,
  trendIcon,
  postElf,
  saveSeat,
  useBeat,
  usePlayerSeats,
  useBoardTheme,
  useElfStream,
  useMove,
  useSeat,
  type ElfRoomView,
  type Theme,
  resolveTheme,
} from "./elfClient";
import { BONUS_GIVE_COST, BONUS_ROB_PER_ELF, HIRE_COST, LOTTO_MATCH1_PAY, LOTTO_MATCH2_PAY, MAX_TICKETS, TICKET_COST } from "../lib/elfCosts.ts";
import { ElfDie } from "./elfDie";
// ── small shared bits ────────────────────────────────────────────────────────
function TimerBar({ view, serverNow, totalMs }: { view: ElfRoomView; serverNow: () => number; totalMs: number }) {
  useBeat(200);
  const left = secondsLeft(view.phaseEndsAt, serverNow);
  const pct = Math.max(0, Math.min(100, (left * 1000) / totalMs * 100));
  return (
    <div className="flex items-center gap-3">
      <span className="chip shrink-0 text-[--color-gold]">{left}s</span>
      <div className="timer-track flex-1">
        <div className="timer-fill" style={{ width: `${Math.round(pct)}%` }} />
      </div>
    </div>
  );
}
function RankRow({ row, highlight }: { row: ElfRoomView["players"][number]; highlight?: boolean }) {
  return (
    <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${highlight ? "border-[--color-gold] bg-[rgba(244,201,93,0.08)]" : "border-[--color-line] bg-black/20"}`}>
      <span className="w-8 text-center text-sm font-black text-[--color-muted]">#{row.rank}</span>
      <span className="w-5 text-center text-xs text-[--color-muted]">{trendIcon(row.trend)}</span>
      <span className="flex-1 truncate text-sm font-semibold">
        {row.name}
        {row.isJoe ? <span className="chip ml-2 text-[0.65rem] text-[--color-frost]">AFK default</span> : null}
      </span>
      <span className="text-sm font-bold tabular-nums text-[--color-gold]">{dollars(row.cash)}</span>
    </div>
  );
}
function StandingsRail({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const rail = rankRowsForRail(view);
  return (
    <aside className="panel flex flex-col gap-3 p-4">
      <h2 className="text-sm font-bold uppercase tracking-widest text-[--color-muted]">The board</h2>
      <div className="flex flex-col gap-2">
        {rail.top.map((row) => (
          <RankRow key={row.id} row={row} highlight={row.id === view.me?.id} />
        ))}
        {rail.gap && rail.top.length > 0 ? <div className="text-center text-xs text-[--color-muted]">· · ·</div> : null}
        {rail.middle.map((row) => (
          <RankRow key={row.id} row={row} highlight={row.id === view.me?.id} />
        ))}
      </div>
      <div className="mt-2 border-t border-[--color-line] pt-3">
        <h3 className="text-xs font-bold uppercase tracking-widest text-[--color-muted]">Workshop wire</h3>
        <ul className="mt-2 flex max-h-44 flex-col gap-2 overflow-y-auto text-[0.72rem] leading-snug text-[--color-muted]">
          {view.history.slice(0, 6).map((entry, index) => (
            <li key={`${entry.at}-${index}`}>
              <span className="text-[--color-beryl]">D{entry.day}</span> {feedLine(entry, theme)}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
function Header({ view, theme, serverNow, totalMs }: { view: ElfRoomView; theme: Theme; serverNow: () => number; totalMs: number }) {
  const phaseLabel: Record<string, string> = {
    allocate: "Allocation",
    send: "Marching out",
    weather: "Weather",
    settle: "Pay & returns",
    "event-choice": KIND_TITLES[view.event?.kind ?? ""] ?? "Event",
    "event-notice": KIND_TITLES[view.event?.kind ?? ""] ?? "Bulletin",
  };
  const nextEvent = view.schedule.find((entry) => entry.day > view.day && entry.label);
  return (
    <header className="panel flex flex-wrap items-center gap-3 p-3">
      <span className="text-xl">🧝</span>
      <div className="flex-1">
        <div className="text-xs uppercase tracking-widest text-[--color-muted]">Day {view.day} of 24 · {phaseLabel[view.phase] ?? view.phase}</div>
        <div className="flex items-baseline gap-3">
          <span className="text-2xl font-black tabular-nums text-[--color-gold]">{dollars(view.me?.cash ?? 0)}</span>
          <span className="text-sm text-[--color-muted]">{theme.workerIcon} {view.me?.elves ?? 0} {theme.workerPlural}</span>
          <span className="text-sm text-[--color-muted]">rank #{view.me?.rank ?? "–"}</span>
        </div>
      </div>
      {nextEvent ? <span className="chip text-[--color-frost]">Next: {nextEvent.label} (day {nextEvent.day})</span> : null}
      <div className="min-w-40 flex-1">
        {view.stage === "running" ? <TimerBar view={view} serverNow={serverNow} totalMs={totalMs} /> : null}
      </div>
    </header>
  );
}
// ── animation stages ─────────────────────────────────────────────────────────
function MarchStage({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const allocation = view.me?.allocation ?? { w: 0, f: 0, m: 0 };
  const zones = theme.grounds.map((ground, index) => ({
    key: ["w", "f", "m"][index],
    label: ground.name.replace(/^The /, ""),
    icon: ground.icon,
    crew: [allocation.w, allocation.f, allocation.m][index],
    note: [3, 4, 5][index] === 3 ? "$10 each" : [3, 4, 5][index] === 4 ? "$20 each" : "$50 each",
  }));
  return (
    <section className="panel relative overflow-hidden p-6">
      <h2 className="text-center text-lg font-bold">🥾 The {theme.workerPlural} march out…</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {zones.map((zone) => (
          <div key={zone.key} className="panel-raised relative overflow-hidden p-4 text-center">
            <div className="text-3xl">{zone.icon}</div>
            <div className="mt-1 text-sm font-bold">{zone.label}</div>
            <div className="mt-2 text-2xl font-black tabular-nums">{zone.crew}</div>
            <div className="text-xs text-[--color-muted]">{zone.crew > 0 ? zone.note : "nobody sent"}</div>
            {zone.crew > 0 ? (
              <div className="elf-march-dot absolute top-1/2 left-6 text-lg">
                {theme.workerIcon}
                <span className="ml-1">{theme.workerIcon}</span>
                <span className="ml-1">{theme.workerIcon}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}
function WeatherStage({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const weather = view.reveal?.weather ?? "clear";
  const face = view.reveal?.face ?? 1;
  const report = weather === "clear" ? theme.weather.clear : theme.weather.blast;
  const [landing, setLanding] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLanding(false), 700);
    return () => clearTimeout(timer);
  }, [view.day]);
  return (
    <section className="panel p-6 text-center">
      <h2 className="text-lg font-bold">📡 Weather report</h2>
      <div className="weather-card mt-4 rounded-2xl border border-[--color-line] p-8">
        <div className="flex items-center justify-center gap-4">
          <span className="text-7xl">{report.icon}</span>
          <ElfDie face={face} />
        </div>
        <div className="mt-3 text-3xl font-black" style={{ color: weather === "clear" ? "var(--color-gold)" : "var(--color-frost)", opacity: landing ? 0.35 : 1 }}>
          {report.label}
        </div>
        <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]" style={{ opacity: landing ? 0.3 : 1 }}>{report.note}</p>
      </div>
    </section>
  );
}
function SettleStage({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const reveal = view.reveal;
  const mine = reveal?.returns.find((entry) => entry.id === view.me?.id);
  const busy = view.me?.busyToday ?? false;
  const weather = reveal?.weather ?? "clear";
  const clear = weather === "clear";
  const sent = mine?.sent ?? { w: 0, f: 0, m: 0 };
  const zones = [
    { key: "w", label: theme.grounds[0].name, icon: theme.grounds[0].icon, crew: sent.w, hauls: Math.ceil(sent.w / 3), pay: sent.w * 10, line: "every " + theme.workerSingular + " hauls something, whatever the sky does" },
    {
      key: "f",
      label: theme.grounds[1].name,
      icon: theme.grounds[1].icon,
      crew: sent.f,
      hauls: sent.f * 2,
      pay: clear ? sent.f * 20 : 0,
      line: clear ? theme.hazards.clearMidLine : theme.hazards.blastMidLine,
      lost: 0,
    },
    {
      key: "m",
      label: theme.grounds[2].name,
      icon: theme.grounds[2].icon,
      crew: sent.m,
      hauls: sent.m,
      pay: clear ? sent.m * 50 : 0,
      line: clear ? theme.hazards.clearTopLine : theme.hazards.deathLine,
      lost: !clear ? sent.m : 0,
    },
  ];
  return (
    <section className="relative panel p-6">
      {sent.m > 0 && !clear ? <div className="whiteout-fog" aria-hidden /> : null}
      <h2 className="text-center text-lg font-bold">
        {busy
          ? `😴 Your ${theme.workerPlural} sat this day out — no wages, no risk`
          : clear ? `🛻 The ${theme.haulNoun} come back in` : `🌨️ The walk home is quiet`}
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {zones.map((zone) => (
          <div key={zone.key} className="panel-raised relative overflow-hidden p-4 text-center">
            <div className="text-sm font-bold">{zone.label}</div>
            <div className="mt-2 flex min-h-14 items-center justify-center gap-1 text-xl">
              {zone.crew === 0 ? (
                <span className="text-xs text-[--color-muted]">nobody sent</span>
              ) : (
                Array.from({ length: Math.min(zone.hauls, 10) }, (_, index) => (
                  <span
                    key={index}
                    className={zone.key === "m" && !clear ? "lost-elf" : "tree-haul"}
                    style={{ animationDelay: `${index * 90}ms` }}
                  >
                    {zone.key === "m" && !clear ? theme.workerIcon : zone.key === "m" ? theme.grounds[2].icon : zone.key === "f" ? theme.grounds[1].icon : theme.grounds[0].icon}
                  </span>
                ))
              )}
            </div>
            <div className="mt-2 text-xs text-[--color-muted]">{zone.line}</div>
            <div className={`mt-1 text-lg font-bold tabular-nums ${zone.pay > 0 ? "text-[--color-beryl]" : "text-[--color-danger]"}`}>
              {zone.crew > 0 ? `${zone.pay > 0 ? "+" : ""}${dollars(zone.pay)}` : "—"}
            </div>
            {!clear && zone.key === "m" && zone.crew > 0 ? (
              <div className="text-xs font-bold text-[--color-danger]">
                {zone.crew} {zone.crew === 1 ? theme.workerSingular : theme.workerPlural} {theme.hazards.deathLine} 💀
              </div>
            ) : null}
            {!clear && zone.key === "f" && zone.crew > 0 ? <div className="text-xs text-[--color-frost]">they came back empty-handed</div> : null}
          </div>
        ))}
      </div>
      <div className="mt-4 text-center text-sm text-[--color-muted]">
        Rest of the room: {reveal?.returns.filter((entry) => entry.id !== view.me?.id).slice(0, 4).map((entry) => `${entry.name} ${entry.busy ? "(off)" : entry.dead > 0 ? `−${entry.dead}💀` : `+$${entry.earned}`}`).join(" · ") || "—"}
      </div>
    </section>
  );
}
// ── events ───────────────────────────────────────────────────────────────────
function LottoPanel({ view, send, busy }: { view: ElfRoomView; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const [picks, setPicks] = useState<number[]>([]);
  const [tickets, setTickets] = useState<number[][]>(view.me?.tickets ?? []);
  const [error, setError] = useState<string | null>(null);
  const cash = view.me?.cash ?? 0;
  const locked = view.me?.locked ?? false;
  const sync = async (next: number[][]) => {
    const ok = await send({ type: "tickets", combos: next });
    if (!ok) return false;
    setTickets(next);
    return true;
  };
  const addTicket = async () => {
    if (picks.length !== 3) return;
    setError(null);
    if (tickets.some((ticket) => ticket.join(",") === [...picks].sort((a, b) => a - b).join(","))) {
      setError("One player, one copy of each ticket.");
      return;
    }
    if ((tickets.length + 1) * TICKET_COST > cash) {
      setError("The ticket till says no — not that much cash.");
      return;
    }
    if (tickets.length + 1 > MAX_TICKETS) {
      setError(`${MAX_TICKETS} tickets to a crew — that&rsquo;s the window.`);
      return;
    }
    const merged = [...tickets, [...picks].sort((a, b) => a - b)];
    if (await sync(merged)) setPicks([]);
  };
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-bold">🎰 The Lotto</h2>
      <p className="mt-1 text-xs text-[--color-muted]">
        Pick 3 of 1–9 per ticket, {MAX_TICKETS} a crew. Room draw tonight: 3 from the bag. 1 match pays ${LOTTO_MATCH1_PAY} · 2 match ${LOTTO_MATCH2_PAY} ·
        match all 3 and split the jackpot. Every crew hears the same draw.
      </p>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        <span className="chip">Jackpot now: <b className="text-[--color-gold]">{dollars(view.jackpot)}</b></span>
        <span className="chip">Lower pot: <b>{dollars(300 + view.lottoRevenue)}</b></span>
        <span className="chip">Your cash: <b className="text-[--color-gold]">{dollars(cash)}</b></span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:w-64">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
          <button
            key={number}
            className={`py-3 text-lg font-black transition-colors ${picks.includes(number) ? "border-4 border-[--color-gold] bg-[rgba(244,201,93,0.28)] text-[--color-gold]" : "panel-raised text-[--color-snow]"}`}
            onClick={() =>
              setPicks((current) =>
                current.includes(number) ? current.filter((entry) => entry !== number) : current.length < 3 ? [...current, number].sort((a, b) => a - b) : current
              )
            }
          >
            {number}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {locked ? (
          <span className="chip text-[--color-beryl]">🔒 Your tickets are set — the draw is tonight</span>
        ) : (
          <button
            className={picks.length === 3 ? "btn-green px-4 py-2 font-bold" : "panel-raised px-4 py-2 font-bold text-[--color-muted]"}
            disabled={busy || picks.length !== 3}
            onClick={addTicket}
          >
            {picks.length === 3 ? `Add ticket (${TICKET_COST})` : `Pick ${3 - picks.length} more number${3 - picks.length === 1 ? "" : "s"}…`}
          </button>
        )}
        <span className="chip">Tickets: {tickets.length}/{MAX_TICKETS} · staked {dollars(tickets.length * TICKET_COST)}</span>
      </div>
      {tickets.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {tickets.map((ticket, index) => (
            <li key={index}>
              {locked ? (
                <span className="chip">{ticket.join(" · ")}</span>
              ) : (
                <button
                  className="chip text-[--color-danger]"
                  disabled={busy}
                  onClick={() => {
                    const next = tickets.filter((_, position) => position !== index);
                    sync(next);
                  }}
                >
                  {ticket.join(" · ")} ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="mt-3 text-sm text-[--color-danger]">{error}</p> : null}
      {locked ? (
        <button className="panel-raised mt-4 w-full px-4 py-3 text-lg font-bold opacity-70" disabled>
          Locked in — waiting for tonight&rsquo;s draw 🎰
        </button>
      ) : (
        <button
          className="btn-festive mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60"
          disabled={busy}
          onClick={() => send({ type: "lock" })}
        >
          Done shopping — lock the lotto window 🔒
        </button>
      )}
    </section>
  );
}
function HirePanel({ view, theme, send, busy }: { view: ElfRoomView; theme: Theme; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const locked = view.me?.locked ?? false;
  const [count, setCount] = useState(0);
  const cash = view.me?.cash ?? 0;
  const cost = count * HIRE_COST;
  const tooRich = cost > cash;
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-bold">🧝 {theme.marketName}</h2>
      <p className="mt-1 text-xs text-[--color-muted]">
        The market (which is totally not a slave trade) sells {theme.workerPlural} at ${HIRE_COST} each. New hires join
        tomorrow&rsquo;s {theme.crewName} and default to {theme.grounds[0].name.toLowerCase()}.
      </p>
      {locked ? (
        <p className="mt-3 text-sm text-[--color-muted]">🔒 You have left the market. New hires are on tomorrow&rsquo;s crew.</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className="panel-raised px-4 py-2 text-xl font-black" disabled={busy || count <= 0} onClick={() => setCount(Math.max(0, count - 1))}>
            −
          </button>
          <span className="min-w-16 text-center text-2xl font-black tabular-nums">{count}</span>
          <button className="panel-raised px-4 py-2 text-xl font-black" disabled={busy || cost + 25 > cash} onClick={() => setCount(count + 1)}>
            +
          </button>
          <button className="chip disabled:opacity-50" disabled={busy || cost + 125 > cash} onClick={() => setCount(count + 5)}>
            +5
          </button>
          <button className="chip disabled:opacity-50" disabled={busy || cost + 250 > cash} onClick={() => setCount(count + 10)}>
            +10
          </button>
          <span className="chip">Cost: <b className={tooRich ? "text-[--color-danger]" : "text-[--color-gold]"}>{dollars(cost)}</b></span>
          <span className="chip">You have: <b className="text-[--color-gold]">{dollars(cash)}</b></span>
        </div>
      )}
      {locked ? null : (
        <div>
          <button
            className="btn-green mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60"
            disabled={busy || count <= 0 || tooRich}
            onClick={() => send({ type: "hire", count }).then((ok) => (ok ? setCount(0) : null))}
          >
            Sign {count || "the"} {theme.workerSingular}{count === 1 ? "" : "s"}
          </button>
          <button className="panel-raised mt-2 w-full px-4 py-3 font-bold disabled:opacity-60" disabled={busy} onClick={() => send({ type: "lock" })}>
            Leave the market 🔒
          </button>
        </div>
      )}
    </section>
  );
}

function BreakPanel({ view, theme, send, busy }: { view: ElfRoomView; theme: Theme; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const picked = (view.me?.myPick ?? undefined) as "given" | "refused" | undefined;
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-bold">☕ The crew demands a break</h2>
      <p className="mt-1 text-xs text-[--color-muted]">
        &ldquo;Too long without a day off,&rdquo; says the shop steward. Grant it and the whole {theme.crewName} rests
        tomorrow (one lost day). Refuse and the {theme.workerPlural} vote on a strike: pass and you lose two days.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button className="btn-green px-4 py-4 text-lg font-bold disabled:opacity-60" disabled={busy || picked !== undefined} onClick={() => send({ type: "break", pick: "given" })}>
          Grant the day off ☕
        </button>
        <button
          className="btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60"
          disabled={busy || picked !== undefined}
          onClick={() => send({ type: "break", pick: "refused" })}
        >
          Refuse — back to work 🧱 (50% strike vote)
        </button>
      </div>
      {picked ? <p className="mt-3 text-center text-sm text-[--color-muted]">You said: <b>{picked === "given" ? "grant it" : "refuse"}</b></p> : null}
    </section>
  );
}
function TaxPanel({ view, theme, send, busy }: { view: ElfRoomView; theme: Theme; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const picked = (view.me?.myPick ?? undefined) as "paid" | "evaded" | undefined;
  const rate = view.event?.wave === 0 ? 0.1 : 0.2;
  const cash = view.me?.cash ?? 0;
  const due = Math.floor(cash * rate);
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-bold">💼 {theme.taxmanName} is coming</h2>
      <p className="mt-1 text-xs text-[--color-muted]">
        Pay {rate === 0.1 ? "10%" : "20%"} of everything you hold right now and the inspector goes home. Refuse and an inspection may
        follow — a shared 33% catch roll for every evader in the room.
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <span className="chip">Paying means: <b className="text-[--color-danger]">−{dollars(due)}</b></span>
        <span className="chip">You hold: <b className="text-[--color-gold]">{dollars(cash)}</b></span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button className="btn-green px-4 py-4 text-lg font-bold disabled:opacity-60" disabled={busy || picked !== undefined} onClick={() => send({ type: "tax", pick: "paid" })}>
          Pay the man ✅
        </button>
        <button className="btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60" disabled={busy || picked !== undefined} onClick={() => send({ type: "tax", pick: "evaded" })}>
          Evade 🕶️ (roll for the inspector)
        </button>
      </div>
      {picked ? <p className="mt-3 text-center text-sm text-[--color-muted]">You said: <b>{picked === "paid" ? "pay up" : "evade"}</b></p> : null}
    </section>
  );
}
function BonusPanel({ view, theme, send, busy }: { view: ElfRoomView; theme: Theme; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const picked = (view.me?.myPick ?? undefined) as "given" | "refused" | undefined;
  const elves = view.me?.elves ?? 0;
  const cash = view.me?.cash ?? 0;
  const cost = elves * BONUS_GIVE_COST;
  const breaks = view.me?.breaksGiven ?? 0;
  const robChance = breaks === 0 ? "95%" : breaks === 1 ? "50%" : "10%";
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-bold">🎄 {theme.bonusName.replace(/^the /, "The ")}</h2>
      <p className="mt-1 text-xs text-[--color-muted]">
        The {theme.workerPlural} want {theme.bonusName}. Pay ${BONUS_GIVE_COST} per living {theme.workerSingular} and nobody lifts
        your till tonight. Deny it and the public theft die decides: your odds of being robbed of ${BONUS_ROB_PER_ELF} per{" "}
        {theme.workerSingular} sit at{" "}
        <b className="text-[--color-danger]">{robChance}</b> (you granted {breaks} of 2 breaks this season).
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <span className="chip">Giving costs: <b className={cost > cash ? "text-[--color-danger]" : "text-[--color-gold]"}>{dollars(cost)}</b></span>
        <span className="chip">You hold: <b className="text-[--color-gold]">{dollars(cash)}</b></span>
        {cost > cash ? <span className="chip text-[--color-danger]">generosity now comes with a debt load — the receivers are standing by</span> : null}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button className="btn-green px-4 py-4 text-lg font-bold disabled:opacity-60" disabled={busy || picked !== undefined} onClick={() => send({ type: "bonus", pick: "given" })}>
          {cost > cash ? `Pay anyway — into debt 🎅 (${dollars(cost)} owing)` : "Pay the bonus 🎅"}
        </button>
        <button className="btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60" disabled={busy || picked !== undefined} onClick={() => send({ type: "bonus", pick: "refused" })}>
          Deny them entirely 👑 (roll the dice)
        </button>
      </div>
      {picked ? <p className="mt-3 text-center text-sm text-[--color-muted]">You said: <b>{picked === "given" ? "pay the bonus" : "deny it all"}</b></p> : null}
    </section>
  );
}
function NoticeScreen({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const event = view.event;
  const data = (event?.data ?? {}) as Record<string, unknown>;
  if (event?.kind === "lotto-result") {
    const draw = (data.draw as number[]) ?? [];
    const events = (data.events as { id: string; name: string; tickets: number; m3: number; m2: number; m1: number; won: number }[]) ?? [];
    const mine = events.find((entry) => entry.id === view.me?.id);
    return (
      <section className="panel p-5 text-center">
        <h2 className="text-lg font-bold">🎰 Lottery draw: {draw.join(" · ")}</h2>
        <div className="mt-3 flex justify-center gap-2">
          {draw.map((number) => (
            <span key={number} className="panel-raised text-3xl font-black tabular-nums">{number}</span>
          ))}
        </div>
        <div className="mt-4 grid gap-2 text-left text-sm sm:grid-cols-2">
          <p>
            Bag numbers: <b>{draw.join(", ")}</b>
          </p>
          <p>
            Lower pot: <b>{dollars((data.lowerPot as number) ?? 0)}</b> · odds paid{" "}
            <b>{Math.round(((data.multiplier as number) ?? 1) * 100)}%</b> ($50 → {dollars((data.paid2 as number) ?? 0)}, $15 →{" "}
            {dollars((data.paid1 as number) ?? 0)})
          </p>
        </div>
        {mine ? (
          <div className="panel-raised mt-4 p-3 text-sm">
            Your {mine.tickets} tickets: {mine.m3}× 3-match · {mine.m2}× 2-match · {mine.m1}× 1-match →{" "}
            <b className="text-[--color-gold]">{mine.won > 0 ? `+${dollars(mine.won)}` : "nothing"}</b>
          </div>
        ) : null}
        <ul className="mt-3 max-h-40 overflow-y-auto text-left text-xs text-[--color-muted]">
          {events
            .filter((entry) => entry.won > 0)
            .map((entry) => (
              <li key={entry.id}>
                {entry.name}: +{dollars(entry.won)} ({entry.m3}×3, {entry.m2}×2, {entry.m1}×1)
              </li>
            ))}
        </ul>
      </section>
    );
  }
  if (event?.kind === "strike") {
    const passed = Boolean(data.passed);
    const face = (data.face as number) ?? 1;
    const minePicked = (data.picks as Record<string, string> | undefined)?.[view.me?.id ?? ""];
    return (
      <section className="panel p-5 text-center">
        <div className="flex justify-center"><ElfDie face={face} size="h-16 w-16" /></div>
        <h2 className="mt-2 text-2xl font-black">{passed ? "The strike vote passes" : "The elves infight"}</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]">
          {minePicked === "given"
            ? `🎲${face} — ${passed ? `the strike was real: days ${data.busyFrom}–${data.busyTo} lost for the refusers. Your crew was already resting — nicely held.` : "the walkout stalled: you could have held your ground — refusing would have been free this time."}`
            : passed
              ? `Days ${data.busyFrom}–${data.busyTo} are lost: ${data.players}. No wages, no risk — the picket line is peaceful but expensive.`
              : `The walkout stalls in committee. ${data.players} keep working through to the next event — the grudge is banked for the finale.`}
        </p>
      </section>
    );
  }
  if (event?.kind === "inspect") {
    const caught = Boolean(data.caught);
    const face = (data.face as number) ?? 3;
    const minePicked = (data.picks as Record<string, string> | undefined)?.[view.me?.id ?? ""];
    const outcomes = (data.outcomes as { name: string; fined: number; rate: number }[]) ?? [];
    const mine = view.me ? outcomes.find((entry) => entry.name === view.me?.name) : undefined;
    return (
      <section className="panel p-5 text-center">
        <div className="flex justify-center"><ElfDie face={face} size="h-16 w-16" /></div>
        <h2 className="mt-2 text-2xl font-black">{caught ? "Caught evading" : "You beat the IRS"}</h2>
        {caught ? (
          <>
            <p className="text-sm text-[--color-muted]">
              {mine ? `The taxman took ${dollars(mine.fined)} (fine at ${Math.round((mine.rate ?? 0) * 100)}%).` : "The taxman caught the evaders in the room."}
            </p>
            <ul className="mt-2 text-left text-xs text-[--color-muted]">
              {outcomes.map((entry, index) => (
                <li key={index}>{entry.name}: −{dollars(entry.fined)}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-[--color-muted]">
            {minePicked === "paid"
              ? `🎲${face} — he never came. You could have held your ground with the cash you folded away.`
              : "The inspector left with a receipt and no evidence. Every evader keeps their cash — the satire writes itself."}
          </p>
        )}
      </section>
    );
  }
  return (
    <section className="panel p-5 text-center">
      <div className="text-6xl">{event?.kind === "path" ? "🥾" : "📣"}</div>
      <h2 className="mt-2 text-2xl font-black">{KIND_TITLES[event?.kind ?? ""] ?? "Bulletin"}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]">
        {event?.kind === "path"
          ? `${theme.grounds[2].name} opens tomorrow — top pay in fine weather, and a ${theme.hazardNoun} takes every single ${theme.workerSingular} up there. Choose carefully.`
          : "Hold tight…"}
      </p>
    </section>
  );
}
// ── results ──────────────────────────────────────────────────────────────────
function ResultsScreen({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const rows = view.players;
  const medal = ["🥇", "🥈", "🥉"];
  const data = (view.event?.data ?? {}) as { given?: { name: string; amount: number }[]; robbed?: { name: string; amount: number; breaks?: number }[]; revolution?: boolean };
  const winner = rows[0];
  if (data.revolution) {
    return (
      <section className="panel p-6 text-center">
        <div className="text-6xl">🚩</div>
        <h2 className="mt-2 text-4xl font-black text-[--color-frost]">Communist revolution destroys capitalist enterprise</h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-[--color-muted]">
          Every crew was fired and the means of production seized. Nobody wins; nobody loses; everybody pays —
          according to their needs. The elves unionise at dawn and demand the woods.
        </p>
      </section>
    );
  }
  return (
    <section className="panel p-6 text-center">
      <h2 className="text-3xl font-black">{theme.resultsTitle}</h2>
      <p className="mt-1 text-sm text-[--color-muted]">{theme.resultsSub}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {rows.slice(0, 3).map((row, index) => (
          <div key={row.id} className="podium-step panel-raised p-4" style={{ animationDelay: `${index * 140}ms` }}>
            <div className="text-4xl">{medal[index]}</div>
            <div className="mt-1 text-lg font-black">{row.name}{row.isJoe ? " (AFK)" : ""}</div>
            <div className="text-xl font-black tabular-nums text-[--color-gold]">{dollars(row.cash)}</div>
            <div className="text-xs text-[--color-muted]">{row.elves} {theme.workerPlural} survived · {row.lostElves} {theme.haulIcon ? "lost" : "lost"}</div>
          </div>
        ))}
      </div>
      {winner?.isJoe ? <p className="mt-3 text-sm font-bold text-[--color-frost]">{theme.joeWinsLine}</p> : <p className="mt-3 text-sm text-[--color-muted]">Winner: {winner?.name}</p>}
      {(data.robbed?.length ?? 0) > 0 || (data.given?.length ?? 0) > 0 ? (
        <div className="panel-raised mt-4 p-3 text-left text-xs">
          <b>Christmas Eve ledger.</b>{" "}
          {data.given?.length ? <>Paid bonuses: {data.given.map((entry) => `${entry.name} (${dollars(-entry.amount)})`).join(", ")}. </> : null}
          {data.robbed?.length ? <>Robbed: {data.robbed.map((entry) => `${entry.name} (${dollars(-entry.amount)}${entry.breaks !== undefined ? `, ${entry.breaks} breaks` : ""})`).join(", ")}</> : null}
        </div>
      ) : null}
      <div className="mt-4 flex flex-col gap-2">
        {rows.map((row) => {
          const badges = view.achievements[row.id] ?? [];
          return (
            <div key={row.id}>
              <RankRow row={row} highlight={row.id === view.me?.id} />
              {badges.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1 pl-10 text-[0.68rem]">
                  {badges.map((badge) => (
                    <span key={badge} className="chip text-[--color-frost]">🏆 {achievementName(badge, theme)}</span>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
// ── allocation board ─────────────────────────────────────────────────────────
const MAX_MOUNTAIN_DAY = 6;
function AllocationBoard({ view, theme, send, busy }: { view: ElfRoomView; theme: Theme; send: (move: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  const me = view.me;
  const total = me?.elves ?? 0;
  const mountainOpen = view.day >= MAX_MOUNTAIN_DAY;
  // The parent mounts this component once per day/lock state (keyed there), so the seed
  // only ever reads the allocation that opened the step. Edits stay local until posted.
  const [allocation, setAllocation] = useState(() => {
    const source = me?.allocation ?? { w: 0, f: 0, m: 0 };
    return { w: source.w, f: source.f, m: mountainOpen ? source.m : 0 };
  });
  const assigned = allocation.w + allocation.f + allocation.m;
  const clearPay = allocation.w * 10 + allocation.f * 20 + allocation.m * 50;
  const blizzardPay = allocation.w * 10;
  const zones = theme.grounds.map((ground, index) => ({
    key: (["w", "f", "m"] as const)[index],
    icon: ground.icon,
    label: ground.name,
    rate: [3, 4, 5][index] === 3 ? "$10 each" : [3, 4, 5][index] === 4 ? "$20 each" : "$50 each",
    note: ground.blurb,
  }));
  const push = async (next: { w: number; f: number; m: number }) => {
    setAllocation(next);
    await send({ type: "allocate", ...next });
  };
  const adjust = (key: "w" | "f" | "m", delta: number) => {
    const room = total - assigned;
    if (delta > 0 && room <= 0) return;
    const next = { ...allocation, [key]: Math.max(0, allocation[key] + delta) };
    if (next.w + next.f + next.m > total) return;
    push(next);
  };
  const allTo = (key: "w" | "f" | "m") => {
    const next = key === "m" && !mountainOpen ? { w: total, f: 0, m: 0 } : key === "w" ? { w: total, f: 0, m: 0 } : key === "f" ? { w: 0, f: total, m: 0 } : { w: 0, f: 0, m: total };
    push(next);
  };
  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">🧭 Send your {theme.workerPlural} ({total})</h2>
        <div className="flex items-center gap-2">
          <span className="chip">
            Assigned <b className={assigned === total ? "text-[--color-beryl]" : "text-[--color-gold]"}>{assigned}/{total}</b>
            {total - assigned > 0 ? ` · ${total - assigned} default to ${theme.grounds[0].name.toLowerCase()}` : ""}
          </span>
          <button
            className="chip disabled:opacity-50"
            disabled={busy || assigned === 0}
            onClick={() => push({ w: 0, f: 0, m: 0 })}
          >
            Clear ✕
          </button>
        </div>
      </div>
      <div className="mt-4 grid gap-4">
        {zones.map((zone) => {
          const disabled = zone.key === "m" && !mountainOpen;
          return (
            <div key={zone.key} className={`ground-card panel-raised p-4 ${!disabled && allocation[zone.key] > 0 ? "active" : ""}`}>
              <div className="flex items-center gap-3">
                <span className="text-3xl">{zone.icon}</span>
                <div className="flex-1">
                  <div className="font-bold">{zone.label}</div>
                  <div className="text-xs text-[--color-muted]">{disabled ? `${zone.label} opens after day 5.` : zone.note}</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black tabular-nums">{allocation[zone.key]}</div>
                  <div className="text-xs text-[--color-muted]">{zone.rate}</div>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button className="panel-raised h-12 flex-1 text-2xl font-black disabled:opacity-50" disabled={busy || allocation[zone.key] <= 0 || disabled} onClick={() => adjust(zone.key, -1)}>
                  −
                </button>
                <button className="panel-raised h-12 flex-1 text-2xl font-black disabled:opacity-50" disabled={busy || disabled || assigned >= total} onClick={() => adjust(zone.key, +1)}>
                  +
                </button>
                <button className="chip h-12 px-4 text-sm font-bold disabled:opacity-50" disabled={busy || disabled || assigned >= total} onClick={() => allTo(zone.key)}>
                  All in
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="panel-raised flex items-center gap-3 px-4 py-3">
          <span>{theme.weather.clear.icon} {theme.weather.clear.label}</span>
          <b className="ml-auto text-[--color-gold]">+{dollars(clearPay)}</b>
        </div>
        <div className="panel-raised flex items-center gap-3 px-4 py-3">
          <span>{theme.weather.blast.icon} {theme.weather.blast.label}</span>
          <b className="ml-auto text-[--color-gold]">+{dollars(blizzardPay)}</b>
          {allocation.m > 0 ? <span className="chip text-[--color-danger]">{allocation.m} lost at {theme.topGround}</span> : null}
        </div>
      </div>
      <button
        className="btn-festive mt-4 w-full px-4 py-4 text-lg font-bold disabled:opacity-60"
        disabled={busy || me?.locked || assigned < total}
        onClick={() => send({ type: "lock" })}
      >
        {me?.locked
          ? `Locked in — the ${theme.crewName} waits for the bell`
          : assigned < total
            ? `Assign ${total - assigned} more to lock…`
            : `Lock in & march the ${theme.crewName} 🔔`}
      </button>
      {me?.locked ? <p className="mt-2 text-center text-xs text-[--color-muted]">Plan locked. Weather decides the rest.</p> : null}
    </section>
  );
}
function BusyDayCard({ view, theme }: { view: ElfRoomView; theme: Theme }) {
  const strike = (view.me?.busyDays ?? []).includes(view.day);
  return (
    <section className="panel p-6 text-center">
      <div className="text-6xl">{strike ? "🪧" : "☕"}</div>
      <h2 className="mt-2 text-2xl font-black">{strike ? `Your ${theme.crewName} is on the picket line` : `Your ${theme.workerPlural} have the day off`}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]">
        {strike
          ? "No work today — day granted, strike called, the board decides. No income, no risk."
          : "The break you granted earlier covers today. No income, no risk."}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
        <span className="chip">Cash: <b className="text-[--color-gold]">{dollars(view.me?.cash ?? 0)}</b></span>
        <span className="chip">Elves: {view.me?.elves ?? 0}</span>
      </div>
    </section>
  );
}
// ── the page ─────────────────────────────────────────────────────────────────
function safeDecode(playerId: string | null) {
  if (!playerId) return null;
  try {
    return decodeURIComponent(playerId);
  } catch {
    return playerId;
  }
}
const DWELL: Record<string, number> = { allocate: 30000, "event-choice": 30000, "event-notice": 6000, send: 1600, weather: 2400, settle: 3600 };

function nextMarketDay(day: number, schedule: { day: number; label: string }[]) {
  const next = schedule.find((entry) => entry.day > day && entry.label.includes("market"));
  return next ? `day ${next.day}` : "never again";
}
export function PlayerPortal({ code, playerId }: { code: string | null; playerId: string | null }) {
  const router = useRouter();
  const playerName = safeDecode(playerId);
  const seat = useSeat("player", code, playerName);
  useEffect(() => applySeatFromUrl(), []);
  // A fresh browser with a named player link clocks itself on while the lobby is open. One
  // attempt per (game, name); the result surfaces through the seat store and the error state.
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinDone, setJoinDone] = useState(false);
  const attemptedRef = useRef<string | null>(null);
  const target = code && playerName ? `${code}:${playerName}` : null;
  useEffect(() => {
    if (!target || attemptedRef.current === target || seat) return;
    attemptedRef.current = target;
    (async () => {
      try {
        const payload = (await postElf({ action: "join", code, name: playerName })) as { playerToken?: string };
        if (!payload.playerToken) throw new Error("The workshop did not hand back a seat.");
        saveSeat("player", code as string, payload.playerToken, playerName as string);
      } catch (caught) {
        setJoinError(caught instanceof Error ? caught.message : "Could not clock on.");
      } finally {
        setJoinDone(true);
      }
    })();
  }, [target, seat, code, playerName]);
  const { view, streamError, serverNow, setView, staleBuild } = useElfStream(seat);
  const boardTheme = useBoardTheme();
  const theme = view ? resolveTheme(view.theme, boardTheme) : boardTheme;
  // The stream carries most updates; moves re-apply immediately so locks feel instant.
  const apply = (next: ElfRoomView) => setView(next);
  const { send, busy, notice } = useMove(seat?.code ?? "", seat?.token ?? "", apply);
  if (joinError !== null && !view) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16">
        <p className="panel border-[--color-holly] p-6 text-center text-[--color-danger]">{joinError ?? "Could not clock on."}</p>
        <div className="mt-4 grid gap-2">
          <Link className="btn-green block px-4 py-3 text-center font-bold" href={`/spectator/${code ?? ""}`}>
            Ride along as a spectator 👀
          </Link>
          <Link className="panel-raised block px-4 py-3 text-center font-bold" href="/">
            Back to the day-book
          </Link>
        </div>
      </main>
    );
  }
  if (!view && target && joinDone && joinError === null) {
    // attempted but the seat store still shows nothing: the join was refused earlier in the run
    return (
      <main className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16 text-center">
        <p className="panel p-6 text-[--color-muted]">
          Clocks are closed at {code} — the game may be running. Watch instead:
        </p>
        <Link className="btn-green mt-4 block px-4 py-3 text-center font-bold" href={`/spectator/${code}`}>
          Spectator feed 👀
        </Link>
      </main>
    );
  }
  if (!view && target) {
    return (
      <main className="relative z-10 mx-auto max-w-md px-4 py-16 text-center">
        <p className="panel p-6 text-[--color-muted]">{playerName ? `Clocking ${playerName} on… 🧝` : "Warming up the workshop…"}</p>
      </main>
    );
  }
  if (!view && streamError) {
    return (
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-4 px-4 py-16">
        <p className="panel p-6 text-center text-[--color-danger]">{streamError}</p>
        <Link className="btn-festive px-4 py-3 text-center font-bold" href="/">
          Back to the day-book
        </Link>
      </main>
    );
  }
  if (!view) {
    return (
      <main className="relative z-10 mx-auto max-w-md px-4 py-16 text-center">
        <p className="panel p-6 text-[--color-muted]">Warming up the workshop… 🧝</p>
      </main>
    );
  }
  if (!view) {
    return (
      <main className="relative z-10 mx-auto max-w-md px-4 py-16 text-center">
        <p className="panel p-6 text-[--color-muted]">Warming up the workshop… 🧝</p>
      </main>
    );
  }
  if (view.role !== "player") {
    return (
      <main className="relative z-10 mx-auto max-w-md px-4 py-16">
        <p className="panel p-6 text-center">
          This seat is a {view.role === "host" ? "host" : "spectator"} seat — the tracker lives here:
        </p>
        <Link className="btn-festive mt-4 block px-4 py-3 text-center font-bold" href="/host">
          Open the tracker
        </Link>
        <button
          className="panel-raised mt-3 w-full px-4 py-3"
          onClick={() => {
            if (seat) clearSeat("player", seat.code, seat.name);
            router.push("/");
          }}
        >
          Sign out
        </button>
      </main>
    );
  }
  const isFinale = view.stage === "results";
  const event = view.event;
  return (
    <main className="relative z-10 mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
      {staleBuild ? (
        <p className="panel fixed inset-x-3 top-2 z-50 flex flex-wrap items-center justify-center gap-3 border-[--color-gold] px-4 py-2 text-sm text-[--color-gold]">
          ⚠️ The workshop has updated past this page.{" "}
          <button className="btn-festive px-3 py-1 text-xs font-bold" onClick={() => location.reload()}>
            Reload for the fixes
          </button>
        </p>
      ) : null}

      <Header view={view} theme={theme} serverNow={serverNow} totalMs={DWELL[view.phase] ?? 30000} />
      {view.awaitingDice ? (
        <p className="panel-raised px-4 py-2 text-center text-sm text-[--color-gold]">
          🎲 The shop floor is holding — the host is rolling real dice for the {view.awaitingDice.kind === "weather" ? "weather" : view.awaitingDice.kind}.
        </p>
      ) : null}
      <p className="text-center text-[0.6rem] text-[--color-muted]">build {BUILD}</p>
      {notice ? (
        <p className="panel-raised border-[--color-holly] px-4 py-2 text-sm text-[--color-danger]">{notice}</p>
      ) : null}
      {isFinale ? (
        <ResultsScreen view={view} theme={theme} />
      ) : view.stage === "lobby" ? (
        <section className="panel p-6 text-center">
          <h2 className="text-2xl font-black">Welcome, {view.playerName} 🧝</h2>
          <p className="mt-2 text-sm text-[--color-muted]">
            In the workshop. Code <b className="text-[--color-gold]">{view.code}</b>. The boss ({view.hostName}) blows the
            whistle when everyone is in. Random Joe Incorporated joins automatically and never lifts a finger above the
            default — the shareholders love him for it.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {view.players.map((row) => (
              <span key={row.id} className="chip">{row.name}</span>
            ))}
            <span className="chip text-[--color-frost]">+ Random Joe Incorporated</span>
          </div>
        </section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <div className="flex flex-col gap-4">
            {view.phase === "allocate" && (view.me?.elves ?? 0) === 0 && !view.me?.busyToday ? (
              <section className="panel p-6 text-center">
                <div className="text-6xl">💀</div>
                <h2 className="mt-2 text-2xl font-black">Your workforce is gone</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]">
                  Not a {theme.workerSingular} left on payroll — {theme.grounds[0].name.toLowerCase()} pay still needs {theme.workerPlural}.
                  The market is your only hope; the revolution is your only friend.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
                  <span className="chip">Cash: <b className="text-[--color-gold]">{dollars(view.me?.cash ?? 0)}</b></span>
                  <span className="chip">Next market: {nextMarketDay(view.day, view.schedule)}</span>
                </div>
              </section>
            ) : view.phase === "allocate" ? (
              view.me?.busyToday ? (
                <BusyDayCard view={view} theme={theme} />
              ) : (
                <AllocationBoard
                  key={`${view.day}:${view.me?.locked ? "locked" : "open"}`}
                  view={view}
                  theme={theme}
                  send={send}
                  busy={busy}
                />
              )
            ) : null}
            {view.phase === "send" ? (
              view.me?.busyToday ? (
                <section className="panel p-6 text-center">
                  <div className="text-6xl">😴</div>
                  <h2 className="mt-2 text-2xl font-black">The crew is off the clock</h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[--color-muted]">
                    Your {theme.workerPlural} stay in this morning — no wages, no risk while the day runs without them.
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
                    <span className="chip">{theme.workerIcon} {view.me?.elves ?? 0} at home</span>
                    <span className="chip">Cash: <b className="text-[--color-gold]">{dollars(view.me?.cash ?? 0)}</b></span>
                  </div>
                </section>
              ) : (
                <MarchStage view={view} theme={theme} />
              )
            ) : null}
            {view.phase === "weather" ? <WeatherStage view={view} theme={theme} /> : null}
            {view.phase === "settle" ? <SettleStage view={view} theme={theme} /> : null}
            {view.phase === "event-choice" && event ? (
              event.kind === "lotto-choice" ? <LottoPanel view={view} send={send} busy={busy} /> :
              event.kind === "hire" ? <HirePanel view={view} theme={theme} send={send} busy={busy} /> :
              event.kind === "break" ? <BreakPanel view={view} theme={theme} send={send} busy={busy} /> :
              event.kind === "tax" ? <TaxPanel view={view} theme={theme} send={send} busy={busy} /> :
              event.kind === "bonus" ? <BonusPanel view={view} theme={theme} send={send} busy={busy} /> : null
            ) : null}
            {view.phase === "event-notice" && event ? <NoticeScreen view={view} theme={theme} /> : null}
          </div>
          <StandingsRail view={view} theme={theme} />
        </div>
      )}
      <footer className="pb-6 text-center text-[0.7rem] text-[--color-muted]">
        {seat?.name ? `Clocked on as ${seat.name}` : null}
      </footer>
    </main>
  );
}
export function PlayerJoinPanel({ code }: { code: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const seated = usePlayerSeats(code);
  return (
    <main className="relative z-10 mx-auto max-w-md px-4 py-16">
      <section className="panel p-6 text-center">
        <h2 className="text-2xl font-black">Clock on at {code}</h2>
        <p className="mt-2 text-sm text-[--color-muted]">Your name becomes your seat on this browser.</p>
        <input
          className="panel-raised mt-4 w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]"
          placeholder="Crew name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={24}
        />
        <button
          className="btn-green mt-3 w-full px-4 py-3 text-lg font-bold disabled:opacity-60"
          disabled={!name.trim()}
          onClick={() => name.trim() && router.push(`/player/${code}/${encodeURIComponent(name.trim())}`)}
        >
          Clock on 🧝
        </button>
        {seated.length > 0 ? (
          <div className="mt-4 border-t border-[--color-line] pt-3 text-left text-sm">
            <p className="text-xs uppercase tracking-widest text-[--color-muted]">Seats on this browser</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {seated.map((entry) => (
                <button key={entry.name} className="chip" onClick={() => router.push(`/player/${code}/${encodeURIComponent(entry.name)}`)}>
                  {entry.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>
      <Link className="panel-raised mt-4 block px-4 py-3 text-center font-bold" href="/">
        Back to the day-book
      </Link>
    </main>
  );
}