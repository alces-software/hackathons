"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, getStoredBankingCredentials, syncBankingBalance, useBankingBalance } from "../../lib/banking";
import type { PokerRoomView, PokerSeatView } from "../../lib/pokerMultiplayer";
import {
  applyLocalMove,
  bankTakeTurn,
  bankTurnPending,
  createLocalSession,
  localScore,
  localToCall,
  startLocalHand,
  type LocalSession,
} from "../../lib/pokerLocal";
import {
  describeCard,
  pokerBuyIn,
  POKER_BLIND_OPTIONS,
  POKER_DEFAULT_BLIND,
  POKER_RESHUFFLE_AT,
  POKER_SHOE_SIZE,
  rankLabel,
  suitSymbols,
  type PokerCard,
  type PokerMove,
} from "../../lib/pokerCore";

type Badge = { id: string; icon: string };
type Title = { id: string; label: string; icon: string };
type BlindRole = PokerSeatView["role"];

const BLIND_LABELS: Record<Exclude<BlindRole, null>, string> = { dealer: "D", half: "H", full: "B", single: "B" };

function BadgeIcon({ badge }: { badge?: Badge | null }) {
  return badge ? <span aria-label={badge.id}>{badge.icon}</span> : null;
}

function TitleChip({ title }: { title?: Title | null }) {
  if (!title) return null;
  return <span className="ml-0.5 rounded-full bg-emerald-300/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-100" title={`Title: ${title.label}`}>{title.icon} {title.label}</span>;
}

const suitColors: Record<PokerCard["suit"], string> = { spades: "text-slate-900", hearts: "text-rose-600", diamonds: "text-rose-600", clubs: "text-slate-900" };
const defaultHiddenPokerCard = "border-2 border-emerald-300/50 bg-gradient-to-br from-slate-900 to-emerald-900 shadow-xl";

function PokerCardView({ card, hidden = false, size = "big", hiddenStyle }: { card?: PokerCard; hidden?: boolean; size?: "big" | "small"; hiddenStyle?: string | null }) {
  const dimensions = size === "big" ? "flex h-28 w-20 flex-col items-center justify-center rounded-xl sm:h-32 sm:w-24" : "flex h-16 w-12 items-center justify-center rounded-lg";
  if (hidden || !card) {
    return (
      <div className={`${dimensions} ${hiddenStyle ?? defaultHiddenPokerCard}`}>
        <span className="text-xl font-black text-rose-400">♠</span>
      </div>
    );
  }
  return (
    <div aria-label={describeCard(card)} className={`${dimensions} border-4 border-white/80 bg-white shadow-xl`}>
      <span className={`text-2xl font-black ${suitColors[card.suit]}`}>{rankLabel(card.rank)}</span>
      <span className={`text-lg font-bold ${suitColors[card.suit]}`}>{suitSymbols[card.suit]}</span>
    </div>
  );
}

function BoardSlot({ card }: { card?: PokerCard }) {
  if (card) return <PokerCardView card={card} size="small" />;
  return <div className="h-16 w-12 rounded-lg border border-dashed border-white/20" />;
}

function seatRoleBadge(role: BlindRole) {
  if (!role) return null;
  return <span className="rounded-full bg-emerald-300/20 px-1.5 py-0.5 text-[10px] font-black text-emerald-100">{BLIND_LABELS[role]}</span>;
}

export default function Poker() {
  const [tab, setTab] = useState<"multiplayer" | "bank">("multiplayer");
  const [balance, setBalance] = useBankingBalance();

  // Multiplayer
  const [multiplayerName, setMultiplayerName] = useState("");
  const [multiplayerCode, setMultiplayerCode] = useState("");
  const [multiplayerPlayerId, setMultiplayerPlayerId] = useState("");
  const [multiplayerPlayerToken, setMultiplayerPlayerToken] = useState("");
  const [view, setView] = useState<PokerRoomView | null>(null);
  const [multiplayerMessage, setMultiplayerMessage] = useState("");
  const [blind, setBlind] = useState<number>(POKER_DEFAULT_BLIND);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const settledHandRef = useRef(-1);

  // Vs the Bank
  const [localBlind, setLocalBlind] = useState<number>(POKER_DEFAULT_BLIND);
  const [session, setSession] = useState<LocalSession | null>(null);
  const [localMessage, setLocalMessage] = useState("Choose a blind and deal a hand against the Bank.");
  const [aiDelay, setAiDelay] = useState(2000);
  const localSettledHandRef = useRef(-1);

  // Cosmetic passes ride along with every room request, like UNO.
  const cosmeticPassRef = useRef<string | null>(null);
  const titlePassRef = useRef<string | null>(null);
  useEffect(() => {
    const credentials = getStoredBankingCredentials();
    if (!credentials) return;
    fetch(`/api/cosmetics/pass?username=${encodeURIComponent(credentials.username)}`, { cache: "no-store" })
      .then((response) => response.json() as Promise<{ pass?: string | null; passes?: Record<string, string | null>; ids?: Record<string, string | null> }>)
      .then((body) => {
        cosmeticPassRef.current = body.pass ?? body.passes?.badge ?? null;
        titlePassRef.current = body.passes?.title ?? null;
      })
      .catch(() => {
        cosmeticPassRef.current = null;
      });
  }, []);

  useEffect(() => {
    if (!multiplayerCode || !multiplayerPlayerId) return;
    const source = new EventSource(`/api/poker/room?events=1&code=${encodeURIComponent(multiplayerCode)}&playerToken=${encodeURIComponent(multiplayerPlayerToken)}`);
    source.onmessage = (event) => setView(JSON.parse(event.data) as PokerRoomView);
    return () => source.close();
  }, [multiplayerCode, multiplayerPlayerId, multiplayerPlayerToken]);

  async function multiplayerRequest(body: { action: "create" | "join" | "spectate" | "move"; code?: string; playerId?: string; playerToken?: string; name?: string; blind?: number; maxPlayers?: number; move?: PokerMove | { type: "ready"; stake: number } | { type: "configure"; blind: number } | { type: "settle" }; cosmeticPass?: string; titlePass?: string }) {
    const response = await fetch("/api/poker/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json() as { error?: string; playerId?: string; playerToken?: string; room?: PokerRoomView };
    if (!response.ok) throw new Error(result.error || "The multiplayer request failed.");
    if (result.playerId) setMultiplayerPlayerId(result.playerId);
    if (result.playerToken) setMultiplayerPlayerToken(result.playerToken);
    if (result.room) {
      setMultiplayerCode(result.room.code);
      setView(result.room);
      window.sessionStorage.setItem("alces-poker-room", result.room.code);
      window.sessionStorage.setItem("alces-poker-player", result.playerId ?? multiplayerPlayerId);
      window.sessionStorage.setItem("alces-poker-player-token", result.playerToken ?? multiplayerPlayerToken);
    }
  }

  async function reconnectMultiplayerRoom() {
    const savedCode = window.sessionStorage.getItem("alces-poker-room");
    const savedPlayerId = window.sessionStorage.getItem("alces-poker-player");
    const savedPlayerToken = window.sessionStorage.getItem("alces-poker-player-token");
    if (!savedCode || !savedPlayerId || !savedPlayerToken) {
      setMultiplayerMessage("There is no saved poker table on this browser.");
      return;
    }
    const response = await fetch(`/api/poker/room?code=${encodeURIComponent(savedCode)}&playerToken=${encodeURIComponent(savedPlayerToken)}`, { cache: "no-store" });
    const result = await response.json() as PokerRoomView | { error?: string };
    if (!response.ok || !("players" in result)) {
      setMultiplayerMessage((result as { error?: string }).error || "That saved table is no longer available.");
      window.sessionStorage.removeItem("alces-poker-room");
      window.sessionStorage.removeItem("alces-poker-player");
      window.sessionStorage.removeItem("alces-poker-player-token");
      return;
    }
    setMultiplayerCode(savedCode);
    setMultiplayerPlayerId(savedPlayerId);
    setMultiplayerPlayerToken(savedPlayerToken);
    setView(result);
    setMultiplayerMessage("Reconnected to the saved table.");
  }

  function leaveMultiplayerRoom() {
    setView(null);
    setMultiplayerCode("");
    setMultiplayerPlayerId("");
    setMultiplayerPlayerToken("");
    window.sessionStorage.removeItem("alces-poker-room");
    window.sessionStorage.removeItem("alces-poker-player");
    window.sessionStorage.removeItem("alces-poker-player-token");
    setMultiplayerMessage("You left the table. Create or join another one.");
  }

  async function createMultiplayerRoom() {
    try {
      await multiplayerRequest({ action: "create", name: multiplayerName, blind, maxPlayers, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMultiplayerMessage(`Table created for up to ${maxPlayers} players. Share the code with your group.`);
    } catch (error) {
      setMultiplayerMessage(error instanceof Error ? error.message : "Could not create the table.");
    }
  }

  async function joinMultiplayerRoom() {
    try {
      await multiplayerRequest({ action: "join", code: multiplayerCode, playerToken: multiplayerPlayerToken, name: multiplayerName, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMultiplayerMessage("Joined the table.");
    } catch (error) {
      setMultiplayerMessage(error instanceof Error ? error.message : "Could not join the table.");
    }
  }

  async function spectateMultiplayerRoom() {
    try {
      await multiplayerRequest({ action: "spectate", code: multiplayerCode, name: multiplayerName, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMultiplayerMessage("You are spectating this table.");
    } catch (error) {
      setMultiplayerMessage(error instanceof Error ? error.message : "Could not join as a spectator.");
    }
  }

  async function sendMultiplayerMove(move: PokerMove | { type: "ready"; stake: number } | { type: "configure"; blind: number } | { type: "settle" }) {
    if (!view) return;
    try {
      // The current view stays on screen while the request runs, so a rejected move never
      // wipes the table; the response (or the SSE stream) replaces it.
      await multiplayerRequest({ action: "move", code: view.code, playerToken: multiplayerPlayerToken, move });
    } catch (error) {
      setMultiplayerMessage(error instanceof Error ? error.message : "That move could not be played.");
    }
  }

  async function configureBlind(next: number) {
    setBlind(next);
    if (view && view.canConfigure) {
      try { await multiplayerRequest({ action: "move", code: view.code, playerToken: multiplayerPlayerToken, move: { type: "configure", blind: next } }); } catch { /* the host is informed by the room error */ }
    }
  }

  async function readyMultiplayer() {
    if (!view || view.isReady) return;
    const buyIn = view.buyIn;
    try {
      await bankingStake(buyIn, "poker", buyIn * 7);
      await syncBankingBalance(setBalance);
      await multiplayerRequest({ action: "move", code: multiplayerCode, playerToken: multiplayerPlayerToken, move: { type: "ready", stake: buyIn } });
    } catch (error) {
      setMultiplayerMessage(error instanceof Error ? error.message : "Could not place the buy-in.");
    }
  }

  // One banking settlement per finished hand: the ref keys on the hand number so a replayed
  // state update can never return and re-pay the same stake twice.
  useEffect(() => {
    if (!view?.showdown || !view.stake || view.settlementComplete) return;
    if (settledHandRef.current === view.showdown.handNumber) return;
    const mine = view.players.find((player) => player.id === multiplayerPlayerId);
    if (!mine || view.myNet === null) return;
    settledHandRef.current = view.showdown.handNumber;
    const stake = view.stake;
    const net = Math.round(view.myNet * 100) / 100;
    const settle = net > 0
      ? bankingReturn(stake).then(() => bankingPayout(Math.round(net * 0.95 * 100) / 100))
      : net < 0
        ? bankingReturn(stake).then(() => bankingLoss(Math.round(-net * 100) / 100))
        : bankingReturn(stake);
    settle.then(() => syncBankingBalance(setBalance)).then(async () => {
      await multiplayerRequest({ action: "move", code: view.code, playerToken: multiplayerPlayerToken, move: { type: "settle" } });
    }).catch((error) => {
      // The banking transfers may already have gone through, so a failed settle must never be retried.
      setMultiplayerMessage(error instanceof Error ? error.message : "The settlement could not be recorded.");
    });
  }, [view, multiplayerPlayerId, multiplayerPlayerToken, setBalance]);

  // Vs the Bank
  function dealLocalHand() {
    const stake = pokerBuyIn(localBlind);
    if (stake > balance) {
      setLocalMessage(`You need ${stake.toFixed(2)} moose bucks for the ${localBlind} blind buy-in.`);
      return;
    }
    bankingStake(stake, "poker", stake * 1.95)
      .then(() => syncBankingBalance(setBalance))
      .then(() => {
        localSettledHandRef.current = -1;
        setSession((current) => {
          if (current && current.blind === localBlind) {
            startLocalHand(current);
            return { ...current, table: { ...current.table } };
          }
          const fresh = createLocalSession(localBlind);
          startLocalHand(fresh);
          return fresh;
        });
        setLocalMessage("Blinds are posted. Your move.");
      })
      .catch((error) => setLocalMessage(error instanceof Error ? error.message : "Could not place the stake."));
  }

  function playLocal(move: PokerMove) {
    if (!session) return;
    try {
      applyLocalMove(session, move);
      setSession({ ...session, table: { ...session.table } });
      const scored = localScore(session);
      setLocalMessage(session.table.message + (scored ? ` · Your hand: ${scored.name}.` : ""));
    } catch (error) {
      setLocalMessage(error instanceof Error ? error.message : "That move could not be played.");
    }
  }

  useEffect(() => {
    if (!session || !bankTurnPending(session)) return;
    const id = window.setTimeout(() => {
      setSession((current) => {
        if (!current || !bankTurnPending(current)) return current;
        bankTakeTurn(current);
        return { ...current, table: { ...current.table } };
      });
    }, aiDelay);
    return () => window.clearTimeout(id);
  }, [session, aiDelay]);

  useEffect(() => {
    if (!session?.table.showdown) return;
    const showdown = session.table.showdown;
    if (localSettledHandRef.current === showdown.handNumber) return;
    localSettledHandRef.current = showdown.handNumber;
    const net = Math.round((showdown.nets["you"] ?? 0) * 100) / 100;
    const stake = session.stake;
    const settle = net > 0
      ? bankingReturn(stake).then(() => bankingPayout(Math.round(net * 0.95 * 100) / 100)).then(() => syncBankingBalance(setBalance))
      : net < 0
        ? bankingReturn(stake).then(() => bankingLoss(Math.round(-net * 100) / 100)).then(() => syncBankingBalance(setBalance))
        : bankingReturn(stake).then(() => syncBankingBalance(setBalance));
    const summary = net > 0
      ? `You win ${net.toFixed(2)} — ${(net * 0.95).toFixed(2)} profit credited (the house keeps 5%).`
      : net < 0
        ? `The Bank wins ${(-net).toFixed(2)}.`
        : "Dead even — your stake is returned.";
    settle.then(() => {
      setLocalMessage(`${session.table.message} — ${summary}`);
    }).catch((error) => {
      setLocalMessage(error instanceof Error ? error.message : "The settlement could not be recorded.");
    });
  }, [session, setBalance]);

  const handRunning = Boolean(session && session.table.stage !== "showdown" && session.table.stage !== "waiting");
  const localStage = session?.table.stage ?? "waiting";
  const you = session?.table.seats[0];
  const bank = session?.table.seats[1];
  const localToCallAmount = session ? localToCall(session) : 0;
  const localHandName = session ? (localScore(session)?.name ?? null) : null;
  const localActing = handRunning && session !== null && session.table.turnIndex === 0;
  const canCheck = localActing && localToCallAmount <= 0;
  const canCall = localActing && localToCallAmount > 0;
  const canBet = localActing && session?.table.currentBet === 0;
  const canRaise = localActing && session?.table.currentBet !== 0;
  const localRaiseLevel = (session?.table.currentBet ?? 0) + (localBlind);

  const canAct = view?.role === "player" && view.isYourTurn && view.stage !== "waiting" && view.stage !== "showdown";
  const seatActionClass = "rounded-lg px-3 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40";
  const buttonClass = `${seatActionClass} border border-emerald-300/50 text-emerald-100 hover:bg-emerald-300/10`;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.25),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(14,116,144,0.2),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10"><Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link><Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link></nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Texas Hold &apos;em</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Poker Table</h1><p className="mt-2 text-sm text-emerald-100/65">One 520-card shoe of ten decks, reshuffled after every 364 draws. Rooms of 2 to 8 players — or take on the Bank heads-up.</p></div>
        <div className="mb-8 flex max-w-md rounded-xl border border-white/10 bg-slate-950/40 p-1" role="tablist" aria-label="Poker mode">
          <button role="tab" aria-selected={tab === "multiplayer"} onClick={() => setTab("multiplayer")} className={`flex-1 rounded-lg px-4 py-3 text-sm font-bold transition ${tab === "multiplayer" ? "bg-emerald-300 text-[#092f2b]" : "text-emerald-100/65 hover:bg-white/10 hover:text-white"}`}>Multiplayer</button>
          <button role="tab" aria-selected={tab === "bank"} onClick={() => setTab("bank")} className={`flex-1 rounded-lg px-4 py-3 text-sm font-bold transition ${tab === "bank" ? "bg-sky-400 text-[#071426]" : "text-emerald-100/65 hover:bg-white/10 hover:text-white"}`}>Vs the Bank</button>
        </div>

        {tab === "multiplayer" && <section className="mb-8 rounded-3xl border border-emerald-300/20 bg-[#092f2b]/90 p-5 shadow-2xl sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Self-hosted multiplayer</p><h2 className="mt-2 font-serif text-2xl font-bold">Deal in with the herd</h2><p className="mt-2 max-w-xl text-sm text-emerald-100/65">The host sets the blind: 2–3 players post a single blind, four or more post a half blind plus a full blind to the dealer&apos;s left. Everyone rebuys the same 50x-buy-in stack every hand.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input value={multiplayerName} onChange={(event) => setMultiplayerName(event.target.value)} placeholder="Your name" disabled={!!view} className="rounded-lg border border-emerald-200/20 bg-slate-950/50 px-3 py-2 text-sm text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50" />
              <select value={blind} onChange={(event) => configureBlind(Number(event.target.value))} disabled={!!view} className="rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50">{POKER_BLIND_OPTIONS.map((option) => <option key={option} value={option}>Blind {option}</option>)}</select>
              <select value={maxPlayers} onChange={(event) => setMaxPlayers(Number(event.target.value))} disabled={!!view} aria-label="Maximum players" className="rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50">{[2, 3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} players</option>)}</select>
              <button onClick={createMultiplayerRoom} disabled={!!view || !multiplayerName.trim()} className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-[#092f2b] hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40">Create table</button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-5">
            <input value={multiplayerCode} onChange={(event) => setMultiplayerCode(event.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={6} disabled={!!view} className="w-full rounded-lg border border-emerald-200/20 bg-slate-950/50 px-3 py-2 font-mono text-sm uppercase tracking-widest text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-40" />
            <button onClick={joinMultiplayerRoom} disabled={!multiplayerCode || !multiplayerName.trim() || !!view} className={buttonClass}>Join table</button>
            <button onClick={spectateMultiplayerRoom} disabled={!multiplayerCode || !multiplayerName.trim() || !!view} className={buttonClass}>Spectate</button>
            <button onClick={reconnectMultiplayerRoom} disabled={!!view} className="rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-emerald-100/75 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40">Reconnect saved table</button>
            {view && <><span className="text-sm text-emerald-100/70">You: <strong className="text-emerald-200">{view.playerName}</strong> · Room <strong className="font-mono tracking-widest text-emerald-200">{view.code}</strong> · {view.players.length}/{view.maxPlayers} seated · {view.spectators.map((spectator) => <span key={spectator.id}><BadgeIcon badge={spectator.badge} /> {spectator.name}</span>).reduce((parts, part, index) => (index === 0 ? [part] : [...parts, ", ", part]), [] as React.ReactNode[]) || "nobody"} watching</span><button onClick={leaveMultiplayerRoom} className="rounded-lg border border-red-300/40 px-3 py-2 text-sm font-semibold text-red-200 hover:bg-red-300/10">Leave table</button></>}
          </div>

          {view && view.players.length >= 2 && <div className="mt-6 rounded-2xl border border-emerald-300/10 bg-[#071f1d]/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-emerald-100/70">
              <span>Pot: <strong className="text-emerald-200">{view.pot.toFixed(2)}</strong> · Current bet: <strong className="text-emerald-200">{view.currentBet}</strong> · Stage: <strong className="text-emerald-200">{view.stage}</strong></span>
              <span title={`A ${view.shoeSize}-card shoe of ten decks is reshuffled once ${view.reshuffleAt} cards have been drawn`}>Shoe: {view.shoeRemaining} left · {view.nextReshuffleIn} draws until the reshuffle</span>
            </div>

            {/* The felt */}
            <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-950/40 p-5">
              <div className="flex flex-wrap items-center justify-center gap-2">{[0, 1, 2, 3, 4].map((slot) => <BoardSlot key={slot} card={view.board[slot]} />)}</div>
              <p className="mt-3 text-center text-xs text-emerald-100/60">{view.stage === "showdown" ? "Showdown" : view.stage === "waiting" ? "Waiting to deal" : `Betting: ${view.stage}`} · hand #{view.handNumber}</p>
            </div>

            {/* Seats */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {view.players.map((player, index) => {
                const isDealer = view.dealerIndex === index;
                const isTurn = view.turnIndex === index && view.stage !== "waiting" && view.stage !== "showdown";
                const youSeat = player.id === multiplayerPlayerId;
                return (
                  <div key={player.id} className={`rounded-xl border p-3 transition ${isTurn ? "border-amber-300/60 bg-amber-400/10" : player.folded ? "border-white/5 bg-slate-950/40 opacity-60" : "border-emerald-300/15 bg-slate-950/30"}`}>
                    <div className="flex items-center justify-between gap-1"><span className="flex items-center gap-1 text-sm font-bold text-emerald-100"><BadgeIcon badge={player.badge} />{player.name}{youSeat && <span className="text-[10px] font-bold uppercase text-emerald-300/70">(you)</span>}<TitleChip title={player.title} /></span><span className="flex items-center gap-1">{seatRoleBadge(isDealer ? "dealer" : player.role)}</span></div>
                    <div className="mt-2 flex items-center justify-between text-xs text-emerald-100/70"><span>Stack: <strong className="text-emerald-200">{player.stack.toFixed(2)}</strong></span><span>{player.bet > 0 ? `Bet: ${player.bet}` : ""}</span></div>
                    <div className="mt-2 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-100/60">
                      {player.folded && <span className="text-rose-300">Folded</span>}
                      {player.allIn && <span className="text-amber-300">All-in</span>}
                      {view.stage === "waiting" && player.isReady && <span className="text-emerald-300">Ready</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Your cards */}
            <div className="mt-5 flex flex-col items-center gap-3">
              <div className="flex gap-2">{view.hand.length > 0 ? view.hand.map((card) => <PokerCardView key={card.id} card={card} hiddenStyle={null} />) : <span className="text-sm text-emerald-100/50">{view.role === "spectator" ? "Spectator view — the board only." : "No cards yet."}</span>}</div>
              {view.bestHandName && <p className="text-xs font-semibold text-emerald-200">Your hand: {view.bestHandName}</p>}
            </div>

            {/* Ready-up / settle */}
            {view.role === "player" && view.stage === "waiting" && <div className="mt-5 rounded-xl border border-emerald-300/15 bg-slate-950/25 p-4">
              {view.canConfigure && <label className="mb-3 block text-xs font-bold uppercase tracking-wider text-emerald-100/65" htmlFor="poker-blind">Table blind (host only)
                <select id="poker-blind" value={view.blind} onChange={(event) => void configureBlind(Number(event.target.value))} className="mt-2 w-full rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-300">{POKER_BLIND_OPTIONS.map((option) => <option key={option} value={option}>Blind {option} · buy-in {pokerBuyIn(option)}</option>)}</select>
              </label>}
              <p className="text-xs text-emerald-100/60">Buy-in: {view.buyIn.toFixed(2)} moose bucks (50x the {view.blind} blind). {view.isReady ? `You are in — ${view.readyCount}/${view.players.length} ready.` : `${view.readyCount}/${view.players.length} ready.`}</p>
              <button onClick={() => void readyMultiplayer()} disabled={view.isReady} className={`mt-3 rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-[#092f2b] disabled:cursor-not-allowed disabled:opacity-40 ${view.isReady ? "" : "hover:bg-emerald-200"}`}>{view.isReady ? "Buy-in placed" : `Buy in & ready (${view.buyIn.toFixed(2)})`}</button>
            </div>}
            {view.role === "player" && view.stage === "showdown" && <div className="mt-5 rounded-xl border border-amber-300/25 bg-amber-950/20 p-4 text-sm text-amber-100">
              {view.myNet === null ? "Settlement under way." : view.myNet > 0
                ? <>You take <strong>{view.myNet.toFixed(2)}</strong> — payout {(view.myNet * 0.95).toFixed(2)} (house 5%){view.settlementComplete ? " · credited ✓" : " · settling..."}</>
                : view.myNet < 0
                  ? <>You lost <strong>{(-view.myNet).toFixed(2)}</strong>{view.settlementComplete ? " · recorded ✓" : " · recording..."}</>
                  : <>Dead even — your stake is returned{view.settlementComplete ? " ✓" : "..."}</>}
              <p className="mt-1 text-xs text-amber-100/60">{view.settledCount}/{view.players.length} settled. The next hand opens once everyone has settled.</p>
            </div>}

            {/* Showdown reveal */}
            {view.showdown && !view.showdown.byFold && view.showdown.revealed.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-emerald-300/15 bg-slate-950/25 p-3">
              {view.showdown.revealed.map((reveal) => (
                <div key={reveal.seatId} className="flex flex-col items-center gap-1">
                  <span className="text-xs font-bold text-emerald-100">{reveal.name}</span>
                  <div className="flex gap-1">{reveal.cards.map((card) => <PokerCardView key={card.id} card={card} size="small" />)}</div>
                  <span className="text-[10px] text-emerald-100/60">{reveal.score.name}</span>
                </div>
              ))}
            </div>}

            {/* Actions */}
            {view.role === "player" && (view.stage === "preflop" || view.stage === "flop" || view.stage === "turn" || view.stage === "river") && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button onClick={() => void sendMultiplayerMove({ type: "fold" })} disabled={!canAct} className={`${seatActionClass} border border-rose-300/50 text-rose-200 hover:bg-rose-300/10`}>Fold</button>
              <button onClick={() => void sendMultiplayerMove({ type: "check" })} disabled={!canAct || view.toCall > 0} className={buttonClass}>Check</button>
              <button onClick={() => void sendMultiplayerMove({ type: "call" })} disabled={!canAct || view.toCall <= 0} className={buttonClass}>Call {view.toCall}</button>
              <button onClick={() => void sendMultiplayerMove({ type: "bet" })} disabled={!canAct || view.currentBet !== 0} className={buttonClass}>Bet {view.blind}</button>
              <button onClick={() => void sendMultiplayerMove({ type: "raise" })} disabled={!canAct || view.currentBet === 0} className={buttonClass}>Raise to {view.currentBet + view.blind}</button>
              <button onClick={() => void sendMultiplayerMove({ type: "allin" })} disabled={!canAct || (view.players.find((player) => player.id === multiplayerPlayerId)?.stack ?? 0) <= 0} className={`${seatActionClass} border border-amber-300/60 text-amber-200 hover:bg-amber-300/10`}>All in</button>
            </div>}
            {view.role === "player" && view.turnIndex !== null && !view.isYourTurn && (view.stage === "preflop" || view.stage === "flop" || view.stage === "turn" || view.stage === "river") && <p className="mt-3 text-center text-xs font-bold uppercase tracking-wider text-emerald-100/60">{view.turnName} acts...</p>}
            <p className="mt-4 text-center text-sm text-emerald-100" aria-live="polite">{view.message}</p>
          </div>}
          {view && view.players.length < 2 && <p className="mt-6 rounded-xl border border-emerald-300/15 bg-slate-950/25 p-4 text-center text-sm text-emerald-100/70">Waiting for players — share the code <strong className="font-mono tracking-widest">{view.code}</strong>.</p>}
          {multiplayerMessage && <p className="mt-4 text-sm text-emerald-200" aria-live="polite">{multiplayerMessage}</p>}
        </section>}

        {tab === "bank" && <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start">
            <div><p className="text-xs uppercase tracking-wider text-sky-100/55">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p><p className="mt-2 text-xs text-sky-100/55">Each hand is a fresh buy-in; winning nets pay out at 95%.</p></div>
            <button onClick={dealLocalHand} disabled={handRunning} className="rounded-xl bg-sky-400 px-5 py-3 text-sm font-bold text-[#071426] hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40">{handRunning ? "Hand in progress" : session ? "Deal next hand" : "Deal first hand"}</button>
          </div>
          <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
            <div>
              <div className="rounded-2xl border border-emerald-300/10 bg-[#0a3a36]/70 p-5 sm:p-8">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-sky-100">The Bank</div>
                  <div className="text-xs text-sky-100/70">{bank ? `Stack: ${bank.stack.toFixed(2)} · Bet: ${bank.bet}` : ""}{bank?.allIn ? " · ALL-IN" : ""}</div>
                </div>
                <div className="mt-3 flex justify-center gap-2">{bank && bank.hole.length === 2 ? bank.hole.map((card, index) => <PokerCardView key={card.id} card={session?.table.stage === "showdown" ? card : undefined} hidden={session?.table.stage !== "showdown"} />) : <div className="h-20 w-14 rounded-xl border border-dashed border-sky-200/30 text-center text-xs text-sky-100/50">Bank</div>}</div>
                {session?.table.stage === "showdown" && session.table.showdown && <p className="mt-2 text-center text-xs text-sky-100/70">{session.table.showdown.revealed.find((reveal) => reveal.seatId === "bank")?.score.name ?? ""}</p>}
                <div className="my-6 flex flex-col items-center gap-3 border-y border-white/10 py-5">
                  <div className="flex flex-wrap justify-center gap-2">{[0, 1, 2, 3, 4].map((slot) => <BoardSlot key={slot} card={session?.table.board[slot]} />)}</div>
                  <p className="text-sm font-bold text-emerald-200">Pot: {(session ? session.table.seats.reduce((total, seat) => total + seat.chips, 0) : 0).toFixed(2)} · {session?.table.stage ?? "waiting"}</p>
                </div>
                <div className="flex flex-col items-center gap-3">
                  <div className="flex gap-2">{you && you.hole.length === 2 ? you.hole.map((card) => <PokerCardView key={card.id} card={card} />) : <span className="text-sm text-sky-100/50">No cards dealt yet.</span>}</div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button onClick={() => playLocal({ type: "fold" })} disabled={!localActing} className={`${seatActionClass} border border-rose-300/50 text-rose-200 hover:bg-rose-300/10`}>Fold</button>
                    <button onClick={() => playLocal({ type: "check" })} disabled={!canCheck} className="rounded-lg border border-sky-300/50 px-3 py-2 text-sm font-bold text-sky-100 hover:bg-sky-300/10 disabled:cursor-not-allowed disabled:opacity-40">Check</button>
                    <button onClick={() => playLocal({ type: "call" })} disabled={!canCall} className="rounded-lg border border-sky-300/50 px-3 py-2 text-sm font-bold text-sky-100 hover:bg-sky-300/10 disabled:cursor-not-allowed disabled:opacity-40">Call {localToCallAmount}</button>
                    <button onClick={() => playLocal({ type: "bet" })} disabled={!canBet} className="rounded-lg border border-sky-300/50 px-3 py-2 text-sm font-bold text-sky-100 hover:bg-sky-300/10 disabled:cursor-not-allowed disabled:opacity-40">Bet {localBlind}</button>
                    <button onClick={() => playLocal({ type: "raise" })} disabled={!canRaise} className="rounded-lg border border-sky-300/50 px-3 py-2 text-sm font-bold text-sky-100 hover:bg-sky-300/10 disabled:cursor-not-allowed disabled:opacity-40">Raise to {localRaiseLevel}</button>
                    <button onClick={() => playLocal({ type: "allin" })} disabled={!localActing || (you?.stack ?? 0) <= 0} className={`${seatActionClass} border border-amber-300/60 text-amber-200 hover:bg-amber-300/10`}>All in</button>
                  </div>
                  {localHandName && handRunning && <p className="mt-3 rounded-lg bg-slate-950/40 px-3 py-2 text-xs font-semibold text-emerald-100">Your hand: {localHandName}</p>}
                  <p className="mt-2 text-xs text-sky-100/60">{you ? `Your stack: ${you.stack.toFixed(2)} · Your bet: ${you.bet}` : ""}</p>
                </div>
                <p className="mt-5 min-h-6 text-center text-sm font-semibold text-sky-100" aria-live="polite">{localMessage}</p>
              </div>
            </div>
            <aside className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="poker-local-blind" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Blind</label>
                <select id="poker-local-blind" value={localBlind} onChange={(event) => setLocalBlind(Number(event.target.value))} disabled={handRunning} className="mt-2 w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-sky-400">
                  {POKER_BLIND_OPTIONS.map((option) => <option key={option} value={option}>Blind {option} (buy-in {pokerBuyIn(option)})</option>)}
                </select>
                <p className="mt-2 text-xs text-sky-100/45">Heads-up rules: one {localBlind} blind, the dealer acts first, fixed bets of {localBlind}.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Table status</p>
                <p className="mt-2 text-sm text-sky-100/65">{localStage === "waiting" ? "Waiting for a hand" : localStage === "showdown" ? "Hand complete" : `${localStage} · betting`}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <label htmlFor="poker-speed" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Bank speed</label>
                <select id="poker-speed" value={aiDelay} onChange={(event) => setAiDelay(Number(event.target.value))} className="mt-2 w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-sky-400">
                  <option value={2000}>Slow — 2s per move</option>
                  <option value={1000}>Normal — 1s per move</option>
                  <option value={400}>Fast — instant</option>
                </select>
                <p className="mt-2 text-xs text-sky-100/45">The Bank reads its hole cards, simulates the board, and plays pot odds.</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-sky-100/65">The shoe</p>
                <p className="mt-2 text-sm text-sky-100/65">{session ? <>{session.table.shoe.length} cards left · reshuffles after {POKER_RESHUFFLE_AT} draws ({session.table.drawnCount} so far)</> : <>{POKER_SHOE_SIZE} cards of ten decks · reshuffled after every {POKER_RESHUFFLE_AT} draws</>}</p>
              </div>
            </aside>
          </div>
        </section>}
      </section>
    </main>
  );
}
