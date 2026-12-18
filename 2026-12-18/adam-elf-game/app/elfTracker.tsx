"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  applySeatFromUrl,
  BUILD,
  dollars,
  feedLine,
  KIND_TITLES,
  PHASE_LABEL,
  saveSeat,
  secondsLeft,
  trendIcon,
  useBeat,
  useAnySeatCode,
  useBoardTheme,
  useElfStream,
  useMove,
  useSeat,
  postElf,
  resolveTheme,
  type ElfRoomView,
  type Theme,
} from "./elfClient";

// One tracker component, two worlds: hosts get the whistle and the controls; spectators get the
// exact same board with every control removed — a different portal and a different seat, so one
// can never dim the other.

function TimerChip({ view, serverNow }: { view: ElfRoomView; serverNow: () => number }) {
  useBeat(250);
  const left = secondsLeft(view.phaseEndsAt, serverNow);
  const stuck = view.phaseEndsAt > 8640000000000000; // results stage: no clock
  return (
    <span className="chip text-[--color-gold]">
      {stuck ? "Season closed" : `${left}s · ${PHASE_LABEL[view.phase] ?? view.phase}`}
    </span>
  );
}

function StatTile({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="panel-raised px-4 py-3">
      <div className="text-[0.7rem] font-bold uppercase tracking-widest text-[--color-muted]">{label}</div>
      <div className={`mt-1 text-2xl font-black tabular-nums ${accent ?? "text-[--color-snow]"}`}>{value}</div>
    </div>
  );
}

function LeaderboardRow({ row, theme, highlight }: { row: ElfRoomView["players"][number]; theme: Theme; highlight?: boolean }) {
  return (
    <div className={`grid grid-cols-[2.2rem_1.3rem_1fr_auto] items-center gap-2 rounded-lg border px-3 py-2 sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem] ${highlight ? "border-[--color-gold]" : "border-[--color-line]"}`}>
      <span className="text-sm font-black tabular-nums text-[--color-muted]">#{row.rank}</span>
      <span className={`text-center text-xs ${row.trend > 0 ? "text-[--color-beryl]" : row.trend < 0 ? "text-[--color-danger]" : "text-[--color-muted]"}`}>{trendIcon(row.trend)}</span>
      <span className="truncate text-sm font-semibold">
        {row.name}
        {row.isJoe ? <span className="chip ml-2 text-[0.6rem] text-[--color-frost]">AFK</span> : null}
      </span>
      <span className="text-right text-sm font-bold tabular-nums text-[--color-gold]">{dollars(row.cash)}</span>
      <span className="hidden text-right text-xs tabular-nums text-[--color-beryl] sm:block">{row.earnedToday ? `+${row.earnedToday}` : "—"}</span>
      <span className="hidden text-right text-xs tabular-nums sm:block">{theme.workerIcon} {row.elves}</span>
      <span className="hidden text-right text-xs tabular-nums text-[--color-danger] sm:block">{row.lostElves ? `💀 ${row.lostElves}` : "—"}</span>
    </div>
  );
}

export function ElfTracker({ kind, code }: { kind: "host" | "spectator"; code: string | null }) {
  const recentCode = useAnySeatCode(kind); // must stay hook-order stable; used only when no code is given
  const effectiveCode = code ?? recentCode ?? null;
  const seat = useSeat(kind, effectiveCode);
  const { view, streamError, serverNow, setView, staleBuild } = useElfStream(seat);
  const boardTheme = useBoardTheme();
  const theme = view ? resolveTheme(view.theme, boardTheme) : boardTheme;
  const { send, busy, notice } = useMove(seat?.code ?? "", seat?.token ?? "", (next: ElfRoomView) => setView(next));
  const [copied, setCopied] = useState(false);
  const [confirmedKick, setConfirmedKick] = useState<string | null>(null);

  useEffect(() => applySeatFromUrl(), []);

  const kick = async (target: string) => {
    if (busy) return;
    setConfirmedKick(null);
    await send({ type: "kick", target });
  };

  const stats = useMemo(() => {
    if (!view) return null;
    const active = view.players.reduce((sum: number, row) => sum + row.elves, 0);
    const lost = view.players.reduce((sum: number, row) => sum + row.lostElves, 0);
    return { active, lost };
  }, [view]);

  if (streamError && !view) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-16">
        <p className="panel border-[--color-holly] p-6 text-center text-[--color-danger]">{streamError}</p>
        <Link className="btn-festive mt-4 block px-4 py-3 text-center font-bold" href="/">
          Back to the day-book
        </Link>
      </main>
    );
  }

  if (!view) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-16 text-center">
        <p className="panel p-6 text-[--color-muted]">{seat ? "Booting the tracker…" : `No ${kind} seat${effectiveCode ? ` at ${effectiveCode}` : ""} in this browser.`}</p>
        {!seat ? (
          <div className="panel-raised mt-4 flex flex-col gap-3 p-5 text-sm">
            <p className="text-[--color-muted]">
              {kind === "host"
                ? "Open your own workshop, or if this game belongs to someone else, ride along as a spectator."
                : "Take a spectator seat for this game — name optional."}
            </p>
            {kind === "spectator" && effectiveCode ? <SpectateInline code={effectiveCode} /> : null}
            <Link className="btn-festive block px-4 py-3 text-center font-bold" href="/">
              To the day-book
            </Link>
          </div>
        ) : null}
      </main>
    );
  }

  const isHost = view.role === "host";
  const canStart = isHost && view.stage === "lobby";

  return (
    <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6">
      {staleBuild ? (
        <p className="panel fixed inset-x-3 top-2 z-50 flex flex-wrap items-center justify-center gap-3 border-[--color-gold] px-4 py-2 text-sm text-[--color-gold]">
          ⚠️ The workshop has updated past this page.{" "}
          <button className="btn-festive px-3 py-1 text-xs font-bold" onClick={() => location.reload()}>
            Reload for the fixes
          </button>
        </p>
      ) : null}

      <header className="panel flex flex-wrap items-center gap-3 p-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[--color-muted]">
            {kind === "host" ? "🛰️ Host tracker" : "👀 Spectator feed"} of {view.hostName}
            <span className="chip">{view.spectators.length} spectating · {view.players.length} players</span>
          </div>
          <button
            className="mt-1 text-3xl font-black tracking-[0.3em] text-[--color-gold]"
            onClick={() => {
              navigator.clipboard?.writeText(view.code).then(() => setCopied(true)).catch(() => setCopied(false));
              setTimeout(() => setCopied(false), 1200);
            }}
            title="Copy the workshop code"
          >
            {view.code}
          </button>
          <span className="text-[0.6rem] text-[--color-muted]">build {BUILD}</span>
          {copied ? <span className="chip text-[--color-beryl]">copied ✓</span> : null}
        </div>
        {view.stage === "running" || view.stage === "results" ? <TimerChip view={view} serverNow={serverNow} /> : null}
        {canStart ? (
          <button className="btn-festive px-6 py-3 text-lg font-black disabled:opacity-60" disabled={busy} onClick={() => send({ type: "start" })}>
            Blow the whistle 📣
          </button>
        ) : null}
        {isHost ? (
          <button
            className={`chip px-4 py-2 font-bold ${view.manualDice ? "text-[--color-gold]" : "text-[--color-muted]"}`}
            disabled={busy}
            title="Wait for real dice at the table instead of the house rolls (the lotto keeps its bag)"
            onClick={() => send({ type: "manualDice", on: !view.manualDice })}
          >
            🎲 real dice {view.manualDice ? "on" : "off"}
          </button>
        ) : null}
      </header>

      {notice ? <p className="panel-raised border-[--color-holly] px-4 py-2 text-sm text-[--color-danger]">{notice}</p> : null}

      {view.awaitingDice && isHost ? (
        <section className="panel border-[--color-gold] p-4 text-center">
          <h2 className="text-lg font-black text-[--color-gold]">
            🎲 The table is waiting — roll for {view.awaitingDice.kind === "weather" ? `the weather on day ${view.awaitingDice.day}` : view.awaitingDice.kind === "strike" ? `strike wave ${view.awaitingDice.wave + 1}` : view.awaitingDice.kind === "tax" ? `the taxman inspection, wave ${view.awaitingDice.wave + 1}` : "the Christmas theft"}
          </h2>
          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3, 4, 5, 6].map((face) => (
              <button key={face} className="panel-raised h-14 w-14 text-2xl font-black" disabled={busy} onClick={() => send({ type: "dice", face })}>
                {face}
              </button>
            ))}
          </div>
          <button className="mt-3 text-xs uppercase tracking-widest text-[--color-muted]" disabled={busy} onClick={() => send({ type: "dice", face: 0 })}>
            (let the house roll instead)
          </button>
        </section>
      ) : null}

      {view.stage === "lobby" ? (
        <section className="panel p-6 text-center">
          <h2 className="text-2xl font-black">Workshop {view.code} is open</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[--color-muted]">
            Hand the code around — players clock on with <code>/player/{view.code}</code> and a name; this
            feed is view-only unless you are the host. Random Joe Incorporated joins as player 256 the
            moment the whistle blows.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {view.players.map((row) => (
              <span key={row.id} className="chip">{row.name}</span>
            ))}
            <span className="chip text-[--color-frost]">+ Random Joe Incorporated (on start)</span>
          </div>
          {!isHost && <p className="mt-4 text-xs text-[--color-muted]">Waiting for the host to start the season.</p>}
        </section>
      ) : (
        <>
          {view.stage === "results" && Boolean((view.event?.data as { revolution?: boolean } | null)?.revolution) ? (
            <section className="panel p-6 text-center">
              <div className="text-6xl">🚩</div>
              <h2 className="mt-2 text-3xl font-black text-[--color-frost]">Communist revolution destroys capitalist enterprise</h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[--color-muted]">
                The crew list is empty and the means of production have been seized. The board closes with no winner.
              </p>
            </section>
          ) : view.stage === "results" ? (
            <section className="panel p-6 text-center">
              <div className="text-5xl">🏆</div>
              <h2 className="mt-2 text-3xl font-black">
                {view.players[0]?.isJoe ? "The machine wins" : theme.winnerLine(view.players[0]?.name ?? "", dollars(view.players[0]?.cash ?? 0))}
              </h2>
              <p className="mt-1 text-sm text-[--color-muted]">{theme.resultsSub}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1">
                {view.players.flatMap((row) =>
                  (view.achievements[row.id] ?? []).map((badge) => `${row.name}: ${theme.achievementNames[badge] ?? badge}`)
                ).map((line, index) => (
                  <span key={index} className="chip text-[--color-frost]">🏆 {line}</span>
                ))}
              </div>
            </section>
          ) : null}

          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="Day" value={`${view.day} / 24`} />
            <StatTile label={`${theme.workerCaps} active`} value={stats?.active.toLocaleString() ?? "0"} accent="text-[--color-beryl]" />
            <StatTile label={`${theme.workerCaps} lost overall`} value={stats?.lost.toLocaleString() ?? "0"} accent="text-[--color-danger]" />
            <StatTile label="Phase" value={PHASE_LABEL[view.phase] ?? view.phase} accent="text-[--color-frost]" />
          </section>

          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <section className="panel p-4">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-[--color-muted]">Live board</h2>
              <div className="hidden gap-2 px-3 pb-1 text-[0.65rem] font-bold uppercase tracking-widest text-[--color-muted] sm:grid sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem]">
                <span>#</span>
                <span />
                <span>crew</span>
                <span className="text-right">cash</span>
                <span className="text-right">today</span>
                <span className="text-right">{theme.workerCaps}</span>
                <span className="text-right">lost</span>
              </div>
              <div className="flex flex-col gap-2">
                {view.players.map((row) => (
                  <div key={row.id} className="flex items-start gap-1">
                    <div className="flex-1">
                      <LeaderboardRow row={row} theme={theme} highlight={row.trend !== 0} />
                    </div>
                    {isHost && view.stage !== "results" ? (
                      <button
                        className="mt-1 shrink-0 px-1 text-[0.62rem] font-bold uppercase tracking-wider text-[--color-danger]"
                        title="Fire this crew"
                        onClick={() => kick(row.id)}
                      >
                        kick
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            <aside className="flex flex-col gap-4">
              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]">Board news</h2>
                <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto text-xs leading-snug">
                  {view.history.map((entry, index) => (
                    <li key={`${entry.at}-${index}`} className="panel-raised px-3 py-2">
                      <span className="font-bold text-[--color-beryl]">D{entry.day}</span>{" "}
                      <span className="font-bold">{KIND_TITLES[entry.kind] ?? entry.kind}</span>{" "}
                      <span className="text-[--color-muted]">{feedLine(entry, theme)}</span>
                    </li>
                  ))}
                  {view.history.length === 0 ? <li className="text-[--color-muted]">Quiet so far.</li> : null}
                </ul>
              </section>
              <section className="panel p-4">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]">The 24-day card</h2>
                <ol className="grid grid-cols-6 gap-1 text-center text-[0.62rem]">
                  {view.schedule.map((entry) => {
                    const isToday = entry.day === view.day && view.stage !== "results";
                    const past = entry.day < view.day && view.stage !== "results";
                    return (
                      <li
                        key={entry.day}
                        className={`rounded-md border px-1 py-1 ${isToday ? "border-[--color-gold] font-bold text-[--color-gold]" : past ? "border-none bg-black/30 text-[--color-muted]" : "border-[--color-line]"}`}
                        title={entry.label || "plain day"}
                      >
                        {entry.day}
                        {entry.label ? "*" : ""}
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-[0.65rem] text-[--color-muted]">* event day — lotto, market, break, taxman, strike, or the bonus.</p>
              </section>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}

function SpectateInline({ code }: { code: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spectate = async () => {
    setBusy(true);
    setError(null);
    try {
      const payload = (await postElf({ action: "spectate", code, name: name.trim() || "Spectator" })) as { playerToken?: string };
      if (!payload.playerToken) throw new Error("The tracker did not hand back a seat.");
      saveSeat("spectator", code, payload.playerToken, name.trim() || "Spectator");
      router.push(`/spectator/${code}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That did not go through.");
      setBusy(false);
    }
  };
  return (
    <div className="flex gap-2">
      <input
        className="panel-raised w-full px-3 py-2 outline-none placeholder:text-[--color-muted]"
        placeholder="Spectator name (optional)"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={24}
      />
      <button className="btn-green shrink-0 px-4 py-2 font-bold disabled:opacity-60" disabled={busy} onClick={spectate}>
        Ride along 👀
      </button>
      {error ? <p className="text-xs text-[--color-danger]">{error}</p> : null}
    </div>
  );
}
