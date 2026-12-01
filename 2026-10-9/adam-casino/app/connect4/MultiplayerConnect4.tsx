"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, getStoredBankingCredentials, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import { C4_COLS, C4_ROWS, c4CellIndex, maximumConnect4Payout } from "../../lib/connect4";
import { C4Styles, Confetti } from "./Connect4Fx";

const CHIPS = [5, 25, 50, 100];
const MAX_STAKE = 100;

type PlayerInfo = { id: string; name: string; badge: { id: string; icon: string } | null; title: { id: string; label: string; icon: string } | null };
type Cell = "red" | "yellow" | null;
type LastDrop = { byYou: boolean; byName: string; col: number; row: number; n: number };
type Watch = { name: string; badge: PlayerInfo["badge"]; title: PlayerInfo["title"]; board: Cell[]; opponentName: string };

type View = {
  code: string;
  role: "player" | "spectator";
  playerName: string;
  hostId: string;
  players: PlayerInfo[];
  spectators: PlayerInfo[];
  opponent: PlayerInfo | null;
  board: Cell[];
  lastDrop: LastDrop | null;
  turnName: string | null;
  turnBadge: PlayerInfo["badge"];
  turnTitle: PlayerInfo["title"];
  youAreRed: boolean;
  readyCount: number;
  isReady: boolean;
  isYourTurn: boolean;
  winner: string | null;
  youWon: boolean;
  hasSettled: boolean;
  round: number;
  stake: number | null;
  settledCount: number;
  message: string;
  updatedAt: number;
  opponentDisconnected: boolean;
  opponentForfeitInMs: number | null;
  forfeited: boolean;
  youForfeited: boolean;
  watch: Watch[];
};

type Move = { type: "ready"; stake: number } | { type: "drop"; col: number } | { type: "settle" };
type Saved = { code: string; token: string };
type Log = { id: number; side: "you" | "them" | "watch"; text: string; win: boolean };

const SAVES_KEY = "c4-saves";

function loadSaves(): Saved[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(localStorage.getItem(SAVES_KEY) ?? "[]") as Saved[];
    return Array.isArray(saved) ? saved.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function writeSaves(next: Saved[]) {
  try {
    localStorage.setItem(SAVES_KEY, JSON.stringify(next.slice(0, 5)));
  } catch {
    /* private browsing */
  }
}

function addSave(next: Saved): Saved[] {
  const rest = loadSaves().filter((saved) => saved.code !== next.code);
  return [next, ...rest].slice(0, 5);
}

function clock(ms: number) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/**
 * One board slot. Only the freshly dropped chip gets the `c4m-fall` animation (via `extra`),
 * so older chips never replay it when the board re-renders.
 */
function coinShell(color: Cell, extra: string, last: boolean, win: boolean, content: ReactNode = null, style?: CSSProperties) {
  const base = color === "red"
    ? "bg-[radial-gradient(circle_at_35%_30%,#fda4af,#e11d48_60%,#881337)] border-rose-200/60"
    : "bg-[radial-gradient(circle_at_35%_30%,#fde68a,#d97706_60%,#92400e)] border-amber-200/60";
  const empty = "border-white/10 bg-white/[0.04]";
  return (
    <span
      aria-hidden
      style={style}
      className={`relative flex items-center justify-center rounded-full border ${color ? base : empty} ${extra} ${last ? "ring-2 ring-white/70" : ""} ${win ? "ring-4 ring-amber-300 c4fx-win" : ""}`}
    >
      {content}
    </span>
  );
}

function Grid({ renderCell, aimCol, onLeave, onPlay, onAim }: { renderCell: (cell: number) => ReactNode; aimCol?: number | null; onLeave?: () => void; onPlay?: (col: number) => void; onAim?: (col: number) => void }) {
  return (
    <div
      className="grid grid-cols-7 gap-1.5 rounded-[2rem] bg-[linear-gradient(180deg,#2b5fb7,#1d3f8a)] p-2 shadow-[inset_0_4px_14px_rgba(0,0,0,0.5)] sm:gap-2 sm:p-3"
      onMouseLeave={onLeave}
      onMouseMove={(event) => {
        if (!onAim) return;
        const rect = event.currentTarget.getBoundingClientRect();
        onAim(Math.min(C4_COLS - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * C4_COLS))));
      }}
      onClick={() => { if (onPlay && aimCol !== null && aimCol !== undefined) onPlay(aimCol); }}
    >
      {Array.from({ length: C4_ROWS }, (_, row) => (
        <FragmentWrap key={`r-${row}`}>
          {Array.from({ length: C4_COLS }, (_, col) => renderCell(c4CellIndex(row, col)))}
        </FragmentWrap>
      ))}
      {[...Array(C4_COLS)].map((_, col) => (
        <span key={`aim-${col}`} aria-hidden className={`pointer-events-none flex items-center justify-center ${aimCol === col ? "" : "invisible"}`}>
          <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]" />
        </span>
      ))}
    </div>
  );
}

const FragmentWrap = Fragment;

export default function MultiplayerConnect4() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [view, setView] = useState<View | null>(null);
  const [message, setMessage] = useState("");
  const [stake, setStake] = useState(25);
  const [busy, setBusy] = useState(false);
  const [balance, setBalance] = useBankingBalance();
  const [saved, setSaved] = useState<Saved[]>(loadSaves);
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState<number>(Date.now());
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [log, setLog] = useState<Log[]>([]);

  const settledRef = useRef<string | null>(null);
  const seenRef = useRef("");
  const idRef = useRef(0);

  const [activeSave, setActiveSave] = useState<Saved | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      return sessionStorage.getItem("c4-active") === "1" ? JSON.parse(window.localStorage.getItem("c4-active-save") ?? "null") as Saved | null : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!code || !token) return;
    const source = new EventSource(`/api/connect4/room?events=1&code=${encodeURIComponent(code)}&playerToken=${encodeURIComponent(token)}`);
    source.onopen = () => setOnline(true);
    source.onmessage = (event) => {
      setOnline(true);
      setView(JSON.parse(event.data) as View);
    };
    source.onerror = () => {
      setOnline(false);
      if (source.readyState === EventSource.CLOSED) {
        window.sessionStorage.removeItem("c4-active");
        setActiveSave(null);
        setView(null);
        setCode("");
        setToken("");
        setMessage("That table is no longer available.");
      }
    };
    return () => source.close();
  }, [code, token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the saved-room list and resume the last active table once on mount
    setSaved(loadSaves());
    setCode(activeSave?.code ?? "");
    setToken(activeSave?.token ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot hydration from storage
  }, []);

  const cosmeticPassRef = useRef<string | null>(null);
  const titlePassRef = useRef<string | null>(null);
  useEffect(() => {
    const credentials = getStoredBankingCredentials();
    if (!credentials) return;
    fetch(`/api/cosmetics/pass?username=${encodeURIComponent(credentials.username)}`, { cache: "no-store" })
      .then((response) => response.json() as Promise<{ pass?: string | null; passes?: Record<string, string | null> }>)
      .then((body) => {
        cosmeticPassRef.current = body.pass ?? body.passes?.badge ?? null;
        titlePassRef.current = body.passes?.title ?? null;
      })
      .catch(() => cosmeticPassRef.current = null);
  }, []);

  const forfeitEndsAt = view?.opponentDisconnected && view.opponentForfeitInMs !== null ? Date.now() + view.opponentForfeitInMs : null;
  useEffect(() => {
    if (forfeitEndsAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tick only while a forfeit countdown is visible
  }, [forfeitEndsAt !== null]);
  const forfeitLeft = forfeitEndsAt !== null ? Math.max(0, forfeitEndsAt - now) : null;

  const effectiveStake = view?.stake !== null && view?.stake !== undefined ? view.stake : stake;

  const isPlayer = view?.role === "player";
  const matchOn = !!view && view.readyCount === 2 && !view.winner;
  const myTurn = isPlayer && matchOn && !!view?.isYourTurn;
  const canReady = !!view && view.role === "player" && !view.isReady;

  const hoverShown = myTurn ? hoverCol : null;

  // Build the drop log whenever a new chip lands.
  useEffect(() => {
    if (!view) return;
    const drop = view.lastDrop;
    const roundKey = `${view.code}:${view.round}`;
    const key = `${roundKey}:${drop ? drop.n : "none"}`;
    if (seenRef.current === key) return;
    const previousRound = seenRef.current.split(":").slice(0, 2).join(":");
    seenRef.current = key;
    if (previousRound !== roundKey) setLog([]);
    if (!drop) return;
    let text: string;
    let side: Log["side"];
    if (view.role === "spectator") {
      side = "watch";
      text = `${drop.byName} dropped into column ${drop.col + 1}.`;
    } else if (drop.byYou) {
      side = "you";
      text = `You dropped into column ${drop.col + 1}.`;
    } else {
      side = "them";
      text = `${drop.byName} dropped into column ${drop.col + 1}.`;
    }
    idRef.current += 1;
    setLog((prev) => [{ id: idRef.current, text, side, win: false }, ...prev].slice(0, 6));
  }, [view]);

  // The server decides who won (youWon) and whether this player already settled, so
  // refreshes and duplicate names can't cause a wrong or double settlement.
  useEffect(() => {
    if (!view?.winner || view.role !== "player" || view.hasSettled || view.stake === null) return;
    const key = `${view.code}:${view.round}`;
    if (settledRef.current === key) return;
    settledRef.current = key;
    const won = view.youWon;
    const roundStake = view.stake;
    bankingReturn(roundStake)
      .then(() => (won ? bankingPayout(roundStake) : bankingLoss(roundStake)))
      .then(() => syncBankingBalance(setBalance))
      .then(() => send({ type: "settle" } as Move))
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Settlement failed."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, setBalance]);

  // Highlight the winning four for whoever won (players only; forfeits have no line).
  const winCells = useMemo(() => {
    if (!view?.winner || !view.board) return null;
    if (view.role === "spectator") return null;
    const youAreRed = view.youAreRed;
    const color: Cell = (view.youWon ? youAreRed : !youAreRed) ? "red" : "yellow";
    for (let row = 0; row < C4_ROWS; row++) {
      for (let col = 0; col < C4_COLS; col++) {
        if (view.board[c4CellIndex(row, col)] !== color) continue;
        for (const [dRow, dCol] of [[0, 1], [1, 0], [1, 1], [-1, 1]] as const) {
          const endRow = row + dRow * 3;
          const endCol = col + dCol * 3;
          if (endRow < 0 || endRow >= C4_ROWS || endCol < 0 || endCol >= C4_COLS) continue;
          const cells = [0, 1, 2, 3].map((step) => c4CellIndex(row + dRow * step, col + dCol * step));
          if (cells.every((cell) => view.board[cell] === color)) return cells;
        }
      }
    }
    return null;
  }, [view]);

  async function request(body: { action: "create" | "join" | "spectate" | "move"; code?: string; playerToken?: string; name?: string; move?: Move; cosmeticPass?: string; titlePass?: string }) {
    const response = await fetch("/api/connect4/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = (await response.json()) as { error?: string; playerId?: string; playerToken?: string; room?: View };
    if (!response.ok) throw new Error(result.error || "Request failed.");
    if (result.playerToken) setToken(result.playerToken);
    if (result.room) {
      setCode(result.room.code);
      setView(result.room);
      if (result.playerToken) {
        const next = addSave({ code: result.room.code, token: result.playerToken });
        writeSaves(next);
        setSaved(next);
        window.sessionStorage.setItem("c4-active", "1");
        window.localStorage.setItem("c4-active-save", JSON.stringify({ code: result.room.code, token: result.playerToken }));
        setActiveSave({ code: result.room.code, token: result.playerToken });
      }
    }
  }

  async function send(move: Move) {
    if (!view) return;
    try {
      await request({ action: "move", code: view.code, playerToken: token, move });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That action failed.");
    }
  }

  async function create() {
    try { await request({ action: "create", name, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined }); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not create table."); }
  }
  async function join() {
    try { await request({ action: "join", code, playerToken: token, name, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined }); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not join table."); }
  }
  async function spectate() {
    try { await request({ action: "spectate", code, name, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined }); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not spectate table."); }
  }

  function reconnect(savedItem: Saved) {
    setMessage("");
    try { window.sessionStorage.setItem("c4-active", "1"); } catch { /* ignore */ }
    window.localStorage.setItem("c4-active-save", JSON.stringify(savedItem));
    setActiveSave(savedItem);
  }

  function forget(savedItem: Saved) {
    const next = loadSaves().filter((saved) => saved.code !== savedItem.code);
    writeSaves(next);
    setSaved(next);
    if (activeSave?.code === savedItem.code) {
      window.sessionStorage.removeItem("c4-active");
      window.localStorage.removeItem("c4-active-save");
      setActiveSave(null);
    }
  }

  /* ----- Ready-up ----- */

  async function ready() {
    if (!view || busy || !canReady) return;
    const roundStake = Math.round(stake * 100) / 100;
    if (!Number.isFinite(roundStake) || roundStake < 1 || roundStake > MAX_STAKE) {
      setMessage("Stake must be between 1 and 100 moose bucks.");
      return;
    }
    if (view.stake !== null && view.stake !== roundStake) {
      setMessage(`Match the table stake of ${view.stake.toFixed(2)}.`);
      return;
    }
    if (roundStake > balance) {
      setMessage("You don't have enough moose bucks for that stake.");
      return;
    }
    setBusy(true);
    let staked = false;
    try {
      await request({ action: "move", code: view.code, playerToken: token, move: { type: "ready", stake: roundStake } });
      await bankingStake(roundStake, "connect4", maximumConnect4Payout(roundStake));
      staked = true;
      await syncBankingBalance(setBalance);
      staked = false;
      setMessage("");
    } catch (error) {
      if (staked) {
        try { await bankingReturn(roundStake); await syncBankingBalance(setBalance); } catch { /* the original error below is more useful */ }
        try { await send({ type: "settle" }); } catch { /* server may reject settle before a winner; harmless */ }
      }
      setMessage(error instanceof Error ? error.message : "Could not place stake.");
    } finally {
      setBusy(false);
    }
  }

  /* ----- Dropping ----- */

  async function drop(col: number) {
    if (!view || !myTurn || busy) return;
    setMessage("");
    try {
      await request({ action: "move", code: view.code, playerToken: token, move: { type: "drop", col } });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That drop failed.");
    }
  }

  function leave() {
    const midMatch = isPlayer && matchOn;
    if (midMatch && !window.confirm("Leave the table? If you're not back within 3 minutes you forfeit and your opponent wins the stake.")) return;
    setView(null);
    setCode("");
    setToken("");
    setLog([]);
    setHoverCol(null);
    seenRef.current = "";
    if (midMatch) {
      // Keep the save so you can rejoin, but don't auto-resume on refresh mid-forfeit window.
      try { window.sessionStorage.removeItem("c4-active"); } catch { /* ignore */ }
      setActiveSave(null);
      setMessage("You left the table. Rejoin within 3 minutes or you forfeit.");
    } else {
      window.sessionStorage.removeItem("c4-active");
      window.localStorage.removeItem("c4-active-save");
      setActiveSave(null);
      setMessage("");
    }
  }

  const styles = (
    <>
      <C4Styles />
      <style>{`
        @keyframes c4m-pop { 0% { transform: scale(0.6); opacity: 0; } 70% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        .c4m-pop { animation: c4m-pop 300ms ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .c4m-pop { animation: none; }
        }
      `}</style>
    </>
  );

  if (!view)
    return (
      <section className="rounded-3xl border border-amber-300/20 bg-[#151b2e]/90 p-5 shadow-2xl sm:p-8">
        {styles}
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300">Self-hosted multiplayer</p>
        <h2 className="mt-2 font-serif text-2xl font-bold">Take a seat across from a friend</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="rounded-lg bg-slate-950/60 px-3 py-2 text-sm" />
          <button onClick={() => void create()} disabled={!name.trim()} className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-[#3b2104] disabled:opacity-40">Create table</button>
          <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="TABLE CODE" maxLength={6} className="rounded-lg bg-slate-950/60 px-3 py-2 font-mono text-sm uppercase" />
          <button onClick={() => void join()} disabled={!name.trim() || !code} className="rounded-lg border border-amber-300/50 px-4 py-2 text-sm disabled:opacity-40">Join</button>
          <button onClick={() => void spectate()} disabled={!name.trim() || !code} className="rounded-lg border border-amber-300/50 px-4 py-2 text-sm disabled:opacity-40">Spectate</button>
        </div>
        {message && <p className="mt-3 text-sm text-rose-200">{message}</p>}
        {saved.length > 0 && (
          <div className="mt-4 space-y-2">
            {saved.map((savedItem) => (
              <div key={savedItem.code} className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
                <span>Saved table: <span className="font-mono tracking-widest">{savedItem.code}</span></span>
                <button onClick={() => reconnect(savedItem)} className="rounded-lg bg-amber-300 px-3 py-1.5 font-bold text-[#3b2104]">Rejoin</button>
                <button onClick={() => forget(savedItem)} className="text-xs text-amber-100/70 hover:text-white">Forget</button>
              </div>
            ))}
          </div>
        )}
      </section>
    );

  const isSpectator = view.role === "spectator";
  const waitingForOpponent = !isSpectator && view.isReady && view.readyCount < 2;
  const theirTurn = isPlayer && matchOn && !view.isYourTurn;
  const opponentName = view.opponent?.name ?? "Opponent";
  const stakeText = view.stake !== null ? view.stake.toFixed(2) : "";
  const dropRow = (col: number) => {
    for (let row = C4_ROWS - 1; row >= 0; row--) {
      if (view.board[c4CellIndex(row, col)] === null) return row;
    }
    return -1;
  };
  const dropCount = view.board.filter((cell) => cell !== null).length;

  /* ----- Turn banner ----- */
  type Status = { key: string; icon: string; title: string; sub: string; style: string };
  let status: Status;
  if (view.winner) {
    status = isSpectator
      ? { key: "over", icon: "🏆", title: `${view.winner} wins!`, sub: view.forfeited ? "Won by forfeit: the other player left." : "Four in a row takes the pot.", style: "border-amber-300/50 bg-amber-300/15 text-amber-100" }
      : view.youWon
        ? { key: "won", icon: "🏆", title: view.forfeited ? "Victory by forfeit" : "Victory!", sub: view.forfeited ? `${opponentName} left the table. You take the pot — ${stakeText} profit on top of your stake back.` : `Four across. You take the pot — ${stakeText} profit on top of your stake back.`, style: "border-emerald-300/60 bg-emerald-400/15 text-emerald-100" }
        : { key: "lost", icon: "💥", title: view.youForfeited ? "Forfeited" : "Defeat", sub: view.youForfeited ? `You were away too long. Your ${stakeText} moose buck stake is gone.` : `${opponentName} connected four. Your ${stakeText} moose buck stake is gone.`, style: "border-rose-300/60 bg-rose-500/15 text-rose-100" };
  } else if (!isSpectator && !view.isReady) {
    status = { key: "ready", icon: "🎟", title: "Ready up", sub: view.players.length < 2 ? "Waiting for an opponent to take the other seat." : "Set your stake and ready up — the house coin flip picks who drops first.", style: "border-white/20 bg-white/10 text-amber-50" };
  } else if (waitingForOpponent) {
    status = { key: "waiting", icon: "⏳", title: "Seat locked in", sub: `Waiting for ${opponentName} to match the ${stakeText} stake and ready up.`, style: "border-amber-300/40 bg-amber-300/10 text-amber-100" };
  } else if (isSpectator) {
    status = view.readyCount === 2
      ? { key: `spec-${view.turnName}`, icon: "👁", title: `${view.turnBadge ? `${view.turnBadge.icon} ` : ""}${view.turnTitle ? `${view.turnTitle.icon} ${view.turnTitle.label} ` : ""}${view.turnName ?? "A player"} is aiming`, sub: "You're watching this match live.", style: "border-sky-300/30 bg-sky-300/10 text-sky-100" }
      : { key: "spec-wait", icon: "👁", title: "Waiting for the match", sub: "Both players are still readying up.", style: "border-white/20 bg-white/10 text-amber-50" };
  } else if (myTurn) {
    status = { key: "my-turn", icon: "🎯", title: "Your turn — drop!", sub: `Click any column. You're ${view.youAreRed ? "red" : "yellow"}.`, style: "border-emerald-300/60 bg-emerald-400/15 text-emerald-100" };
  } else {
    const opponentBadge = view.opponent?.badge ?? null;
    const opponentTitle = view.opponent?.title ?? null;
    status = { key: "their-turn", icon: "🛡", title: `${opponentBadge ? `${opponentBadge.icon} ` : ""}${opponentTitle ? `${opponentTitle.icon} ${opponentTitle.label} ` : ""}${opponentName} is aiming…`, sub: "Their chip is falling.", style: "border-rose-300/60 bg-rose-500/15 text-rose-50" };
  }

  /* ----- Cell renderers ----- */

  function renderMyCell(cell: number) {
    const color = view!.board[cell];
    const row = Math.floor(cell / C4_COLS);
    const col = cell % C4_COLS;
    const isLast = !!view!.lastDrop && row === view!.lastDrop.row && col === view!.lastDrop.col;
    const isLastMine = isLast && !!view!.lastDrop?.byYou;
    const inWin = winCells?.includes(cell) ?? false;
    const hover = myTurn && hoverShown === col;
    const nextRow = dropRow(col);
    const fresh = isLast && !!color; // the newest chip, yours or theirs, falls in
    return coinShell(
      color,
      `aspect-square ${fresh ? "c4m-fall" : ""} ${hover && nextRow === row ? "border-amber-200/80" : ""}`,
      isLastMine,
      inWin,
      null,
      fresh ? ({ "--fall": row + 1 } as CSSProperties) : undefined,
    );
  }

  function renderWatchCell(_board: Watch, index: number) {
    return (cell: number) => {
      const color = view!.watch[index].board[cell];
      return coinShell(color, "pointer-events-none aspect-square", false, false);
    };
  }

  const boardFrame = (active: boolean) =>
    `rounded-2xl border p-3 transition-all duration-300 sm:p-4 ${active ? "border-emerald-300/70 bg-emerald-400/[0.07]" : "border-white/10 bg-slate-950/30"} ${matchOn && !active ? "opacity-80" : ""}`;

  return (
    <section className="rounded-3xl border border-amber-300/20 bg-[#151b2e]/90 p-5 shadow-2xl sm:p-8">
      {styles}
      {view.winner && view.youWon && <Confetti />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-wider text-amber-200/65">
          Table <span className="font-mono tracking-widest text-amber-100">{view.code}</span> · {view.players.length}/2 players · {view.spectators.length} watching
          {view.players.some((player) => player.badge || player.title) && (
            <>
              ·{" "}
              {view.players
                .flatMap((player) => {
                  const chips: ReactNode[] = [];
                  if (player.badge) chips.push(<span key={`badge-${player.id}`} title={`${player.name} is wearing a ${player.badge.id} badge`}>{player.badge.icon}</span>);
                  if (player.title) chips.push(<span key={`title-${player.id}`} title={`${player.name} earned the "${player.title.label}" title`}>{player.title.icon} {player.title.label}</span>);
                  return chips.length ? [<span key={player.id}>{player.name} {chips}</span>] : [];
                })
                .reduce((prev, curr, index) => (index === 0 ? [curr] : [...prev, " · ", curr]), [] as ReactNode[])}
            </>
          )}
          {view.stake !== null && <> · Stake {stakeText}</>}
        </p>
        <button onClick={leave} className="rounded-lg border border-red-300/40 px-3 py-2 text-sm text-red-200 hover:bg-red-300/10">Leave table</button>
      </div>

      {/* Turn banner: remounts (and re-animates) whenever the status changes */}
      <div key={status.key} role="status" aria-live="polite" className={`c4m-pop mt-4 flex items-center gap-4 rounded-2xl border px-5 py-4 ${status.style}`}>
        <span className="text-3xl" aria-hidden>{status.icon}</span>
        <div className="min-w-0">
          <p className="text-xl font-bold leading-tight sm:text-2xl">{status.title}</p>
          <p className="mt-0.5 text-sm opacity-80">{status.sub}</p>
        </div>
      </div>

      {!online && (
        <div role="alert" className="mt-3 rounded-xl border border-rose-300/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
          Connection lost, reconnecting…{isPlayer && matchOn ? " If you're gone for more than 3 minutes you forfeit." : ""}
        </div>
      )}
      {isPlayer && matchOn && view.opponentDisconnected && forfeitLeft !== null && (
        <div role="alert" className="mt-3 rounded-xl border border-amber-300/40 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          ⚠ {opponentName} has disconnected. If they aren&apos;t back in <strong>{clock(forfeitLeft)}</strong>, you win by forfeit and take the stake.
        </div>
      )}

      <p className="mt-3 text-sm text-amber-100/70">{view.message}</p>
      {message && <p className="mt-2 text-sm text-rose-200">{message}</p>}

      {/* Board */}
      {isSpectator ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {view.watch.map((board, index) => {
            const active = matchOn && view.turnName === board.name;
            return (
              <div key={board.name + index} className={boardFrame(active)}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="font-bold">
                    {board.badge && <span className="mr-1" aria-hidden>{board.badge.icon}</span>}
                    {board.title && <span className="mr-1 text-xs font-normal text-amber-100/70" title={`Title: ${board.title.label}`}>{board.title.icon} {board.title.label}</span>}
                    {board.name}
                    <span className="text-xs font-normal text-amber-100/55"> · {view.youAreRed ? "playing red" : "playing yellow"}</span>
                  </h3>
                  <span className="text-xs text-amber-100/55">{board.board.filter((c) => c !== null).length} chips on the board</span>
                </div>
                <Grid renderCell={renderWatchCell(board, index)} />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Your seat */}
          <div className={`${boardFrame(myTurn)} ${view.winner && !view.youWon ? "c4-shake" : ""}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-bold">
                Your board
                {myTurn && <span className="c4m-pop rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#092f2b]">Your turn</span>}
              </h3>
              <span className="text-xs text-amber-100/55">You are {view.youAreRed ? "🔴 red" : "🟡 yellow"} · {dropCount} chips down</span>
            </div>
            <div className="relative">
              <Grid
                renderCell={renderMyCell}
                aimCol={hoverShown}
                onLeave={() => setHoverCol(null)}
                onAim={myTurn ? (col) => { if (hoverCol !== col) setHoverCol(col); } : undefined}
                onPlay={myTurn ? (col) => void drop(col) : undefined}
              />
              {!matchOn && !view.winner && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-[#071426]/55 px-6 text-center text-sm font-semibold text-amber-100/80">
                  {waitingForOpponent ? "Board hidden until both players have readied up." : "The board opens once both players are ready."}
                </div>
              )}
            </div>
            <p className="mt-2 min-h-5 text-xs text-emerald-100/70">
              {myTurn
                ? hoverShown !== null ? `Dropping into column ${hoverShown + 1}` : "Move over the board to aim."
                : theirTurn ? `${opponentName} is choosing a column…` : ""}
            </p>
          </div>

          {/* Table info */}
          <div className={boardFrame(theirTurn)}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="font-bold">Table</h3>
              <span className="text-xs text-amber-100/55">{matchOn ? `Round ${view.round}` : "Ready-up phase"}</span>
            </div>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                <span className="flex items-center gap-2">
                  {view.players[0]?.badge && <span aria-hidden>{view.players[0].badge.icon}</span>}
                  {view.players[0]?.title && <span className="text-xs text-amber-100/70" title={`Title: ${view.players[0].title.label}`}>{view.players[0].title.icon} {view.players[0].title.label}</span>}
                  <span className="font-semibold">{view.players[0]?.name ?? "—"}{!isSpectator && view.players[0]?.id === view.hostId ? " (host)" : ""}</span>
                </span>
                <span className="text-xs text-amber-100/65">🔴 red · {(view.readyCount >= 1) ? "Ready ✓" : "Readying…"}</span>
              </li>
              <li className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                <span className="flex items-center gap-2">
                  {view.players[1]?.badge && <span aria-hidden>{view.players[1].badge.icon}</span>}
                  {view.players[1]?.title && <span className="text-xs text-amber-100/70" title={`Title: ${view.players[1].title.label}`}>{view.players[1].title.icon} {view.players[1].title.label}</span>}
                  <span className="font-semibold">{view.players[1]?.name ?? "waiting…"}{!isSpectator && view.players[1]?.id === view.hostId ? " (host)" : ""}</span>
                </span>
                <span className="text-xs text-amber-100/65">🟡 yellow</span>
              </li>
            </ul>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-amber-100/60">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" />Red disc</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" />Yellow disc</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full ring-2 ring-amber-300" />Winning line</span>
            </div>
            <p className="mt-3 border-t border-white/10 pt-2 text-xs text-amber-100/55">
              Winners take 65% of a 2× pot: a {stakeText ? `${stakeText} ` : ""}stake pays {stakeText ? fmtStake(1.3 * Number(stakeText)) : ""} total when you connect four.
            </p>
          </div>
        </div>
      )}

      {/* Drop log */}
      {log.length > 0 && (
        <ul className="mt-5 space-y-1.5" aria-label="Drop log">
          {log.map((entry, i) => (
            <li key={entry.id} className={`flex items-center gap-2 text-xs ${i === 0 ? "text-amber-50" : "text-amber-100/50"}`}>
              <span className={`h-2 w-2 shrink-0 rounded-full ${entry.side === "you" ? "bg-rose-400" : entry.side === "them" ? "bg-amber-400" : "bg-slate-300"}`} />
              <span>{entry.text}</span>
            </li>
          ))}
        </ul>
      )}

      {canReady && (
        <>
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs uppercase text-amber-100/65">Stake</label>
              <input
                type="number"
                min="1"
                max={MAX_STAKE}
                value={effectiveStake}
                onChange={(event) => setStake(Number(event.target.value) || 0)}
                disabled={view.stake !== null}
                className="mt-1 block w-28 rounded bg-slate-950/60 px-3 py-2 disabled:opacity-60"
              />
              {view.stake !== null && <span className="ml-2 text-xs">Table: {view.stake.toFixed(2)}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CHIPS.map((chip) => (
                <button
                  key={chip}
                  onClick={() => setStake(chip)}
                  disabled={view.stake !== null}
                  className="rounded border border-amber-300/40 px-2.5 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-300/10 disabled:opacity-40"
                >
                  {chip}
                </button>
              ))}
            </div>
            <button
              onClick={() => void ready()}
              disabled={busy || view.players.length < 2}
              className="rounded bg-amber-300 px-4 py-2 text-sm font-bold text-[#3b2104] disabled:opacity-40"
            >
              {busy ? "Placing stake…" : "Place stake & ready"}
            </button>
          </div>
          {view.players.length < 2 && <p className="mt-2 text-xs text-amber-100/65">Waiting for an opponent to join before you can ready up.</p>}
        </>
      )}

      {!isSpectator && <p className="mt-4 text-xs text-amber-100/65">Your balance: {balance.toFixed(2)} moose bucks</p>}
    </section>
  );
}

function fmtStake(n: number) {
  return n.toFixed(2);
}