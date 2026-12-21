"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bankingLoss,
  bankingPayout,
  bankingReturn,
  bankingStake,
  syncBankingBalance,
  useBankingBalance,
  useBankingSignIn,
} from "../../lib/banking";
import { maximumPoolPayout, type PoolFrame, type PoolGame, type PoolShot } from "../../lib/pool8";
import PoolTable from "./PoolTable";

type View = {
  code: string;
  players: { id: string; name: string }[];
  playerId: string;
  seat: 0 | 1;
  opponent: { id: string; name: string } | null;
  game: PoolGame;
  readyCount: number;
  isReady: boolean;
  isYourTurn: boolean;
  winner: 0 | 1 | null;
  youWon: boolean;
  hasSettled: boolean;
  settledCount: number;
  stake: number | null;
  lastShot: { by: string; frames: PoolFrame[]; foul: boolean; potted: number[] } | null;
  round: number;
  message: string;
  updatedAt: number;
};
type SavedRoom = { code: string; token: string; playerId: string };
const SAVE_KEY = "alces-pool8-room";

export default function MultiplayerPool() {
  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [saved, setSaved] = useState<SavedRoom | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [token, setToken] = useState("");
  const [stake, setStake] = useState(10);
  const [balance, setBalance] = useBankingBalance();
  const signedInName = useBankingSignIn();
  const [busy, setBusy] = useState(false);
  const [frames, setFrames] = useState<PoolFrame[] | null>(null);
  const [message, setMessage] = useState("");
  const settledRef = useRef("");
  const animatedRef = useRef("");

  const updateView = useCallback((next: View) => {
    setView(next);
  }, []);

  useEffect(() => {
    try {
      const current = sessionStorage.getItem(SAVE_KEY);
      if (current) {
        const parsed = JSON.parse(current) as SavedRoom;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot session restore on mount
        setSaved(parsed);
        setJoinCode(parsed.code);
        setToken(parsed.token);
        fetch(`/api/pool8/room?code=${encodeURIComponent(parsed.code)}&playerToken=${encodeURIComponent(parsed.token)}`, { cache: "no-store" })
          .then(async (response) => {
            const body = await response.json() as View | { error?: string };
            if (!response.ok || !("game" in body)) throw new Error((body as { error?: string }).error || "Could not restore the pool table.");
            updateView(body);
          })
          .catch((error: unknown) => setMessage(error instanceof Error ? error.message : "Could not restore the pool table."));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not restore the pool table.");
    }
  }, [updateView]);

  const roomCode = view?.code;
  useEffect(() => {
    if (!roomCode || !token) return;
    const source = new EventSource(`/api/pool8/room?events=1&code=${encodeURIComponent(roomCode)}&playerToken=${encodeURIComponent(token)}`);
    source.onmessage = (event) => {
      const next = JSON.parse(event.data) as View;
      updateView(next);
    };
    source.onerror = () => setMessage("The pool table connection was interrupted. Reconnecting…");
    return () => source.close();
  }, [roomCode, token, updateView]);

  useEffect(() => {
    if (!view?.lastShot || view.game.shots === 0) return;
    const key = `${view.round}:${view.game.shots}`;
    if (animatedRef.current === key) return;
    animatedRef.current = key;
    setFrames(view.lastShot.frames);
  }, [view?.lastShot, view?.game.shots, view?.round]);

  const onAnimationComplete = useCallback(() => setFrames(null), []);

  // Explain exactly why Ready up is unavailable instead of leaving a silently
  // disabled button: no banking connection, unaffordable stake, or ready to go.
  const readyDisabled = busy || (view?.stake === null && (stake < 1 || stake > Math.floor(balance) || stake > 100));
  const readyHint = useMemo(() => {
    if (!view || view.players.length !== 2 || view.isReady) return null;
    if (signedInName === null) return null;
    if (view.stake !== null) return null;
    if (stake < 1) return "Enter a stake of at least 1 moose buck to ready up.";
    if (stake > 100) return "The table cap is 100 moose bucks.";
    if (stake > Math.floor(balance)) return `Your balance is ${balance.toFixed(2)} — lower the stake to ready up.`;
    return null;
  }, [view, signedInName, stake, balance]);

  const request = useCallback(async (body: { action: "create" | "join" | "move"; code?: string; playerToken?: string; name?: string; move?: { type: "ready"; stake: number } | { type: "shot"; shot: PoolShot } | { type: "settle" } }) => {
    const response = await fetch("/api/pool8/room", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json() as View | { error?: string; playerId?: string; playerToken?: string; room?: View };
    if (!response.ok) throw new Error((result as { error?: string }).error || "The pool table request failed.");
    if ("room" in result && result.room) {
      if (!result.playerToken || !result.playerId) throw new Error("The pool room did not return a player session.");
      const session = { code: result.room.code, token: result.playerToken, playerId: result.playerId };
      setSaved(session);
      setToken(session.token);
      sessionStorage.setItem(SAVE_KEY, JSON.stringify(session));
      updateView(result.room);
    } else if ("game" in result) {
      updateView(result);
      if (body.move?.type === "shot" && result.lastShot) {
        animatedRef.current = `${result.round}:${result.game.shots}`;
        setFrames(result.lastShot.frames);
      }
    }
  }, [updateView]);

  async function createRoom() {
    if (!name.trim()) { setMessage("Enter your name to open a pool table."); return; }
    setBusy(true);
    setMessage("");
    try {
      await request({ action: "create", name });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create the pool table.");
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom() {
    if (!name.trim()) { setMessage("Enter your name before joining."); return; }
    setBusy(true);
    setMessage("");
    try {
      await request({ action: "join", code: joinCode.trim().toUpperCase(), name });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not join the pool table.");
    } finally {
      setBusy(false);
    }
  }

  async function readyUp() {
    if (!view || !saved) return;
    setBusy(true);
    try {
      const matchStake = view.stake ?? stake;
      await bankingStake(matchStake, "pool8", maximumPoolPayout(matchStake));
      await syncBankingBalance(setBalance);
      try {
        await request({ action: "move", code: view.code, playerToken: token, move: { type: "ready", stake: matchStake } });
      } catch (error) {
        try { await bankingReturn(matchStake); await syncBankingBalance(setBalance); } catch { /* report the original room error */ }
        throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not ready the pool table.");
    } finally {
      setBusy(false);
    }
  }

  const settlementKey = view?.winner !== null && view?.winner !== undefined
    ? `${view.round}:${view.winner}`
    : "";
  useEffect(() => {
    if (!view || !saved || !settlementKey || view.hasSettled || view.stake === null || settledRef.current === settlementKey) return;
    settledRef.current = settlementKey;
    const roundStake = view.stake;
    const won = view.youWon;
    void bankingReturn(roundStake)
      .then(() => won ? bankingPayout(roundStake) : bankingLoss(roundStake))
      .then(() => syncBankingBalance(setBalance))
      .then(() => request({ action: "move", code: view.code, playerToken: token, move: { type: "settle" } }))
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : "Pool settlement failed.");
      });
  }, [view, saved, settlementKey, token, setBalance, request]);

  async function shoot(shot: PoolShot) {
    if (!view || !token) return;
    setBusy(true);
    setMessage("");
    try {
      await request({ action: "move", code: view.code, playerToken: token, move: { type: "shot", shot } });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The shot was rejected.");
    } finally {
      setBusy(false);
    }
  }

  function backToLobby() {
    setView(null);
    setFrames(null);
    setMessage("");
  }

  async function reconnect() {
    if (!saved) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/pool8/room?code=${encodeURIComponent(saved.code)}&playerToken=${encodeURIComponent(saved.token)}`, { cache: "no-store" });
      const result = await response.json() as View | { error?: string };
      if (!response.ok || !("game" in result)) throw new Error((result as { error?: string }).error || "Could not reconnect to the pool table.");
      setToken(saved.token);
      updateView(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not reconnect to the pool table.");
    } finally {
      setBusy(false);
    }
  }

  if (!view) {
    return (
      <section className="rounded-3xl border border-emerald-300/20 bg-[#0b2741]/90 p-6 shadow-2xl">
        <p className="text-sm leading-6 text-emerald-50/65">Open a room and share its code, or join a friend&apos;s table. Both players stake the same amount; the winner collects the matched stake.</p>
        {signedInName === null && (
          <div className="mt-5 rounded-2xl border border-sky-300/30 bg-sky-400/10 p-4">
            <p className="text-sm font-bold text-sky-100">Connect your banking account to play for stakes.</p>
            <p className="mt-1 text-sm leading-6 text-sky-100/70">Multiplayer tables bet moose bucks against your opponent. Sign in and you will be able to ready up here.</p>
            <Link
              href="/login?return=%2Fpool"
              className="mt-3 inline-block rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-bold text-[#071426] transition hover:bg-sky-300"
            >
              Sign in to banking
            </Link>
          </div>
        )}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Your name
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={24} className="mt-2 w-full rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-base text-white outline-none focus:border-emerald-300" />
          </label>
          <label className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Room code
            <input value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} maxLength={6} className="mt-2 w-full rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-base uppercase tracking-widest text-white outline-none focus:border-emerald-300" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={createRoom} disabled={busy} className="rounded-xl bg-emerald-300 px-5 py-3 text-sm font-black text-[#071426] hover:bg-emerald-200 disabled:opacity-50">Create a table</button>
          <button type="button" onClick={joinRoom} disabled={busy || joinCode.trim().length < 6} className="rounded-xl border border-emerald-200/25 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-50">Join table</button>
        </div>
        {saved && <button type="button" onClick={reconnect} disabled={busy} className="mt-4 text-sm font-bold text-emerald-200 underline disabled:opacity-50">Reconnect to {saved.code}</button>}
        {message && <p className="mt-4 text-sm text-amber-200" aria-live="polite">{message}</p>}
      </section>
    );
  }

  const myPlayer = view.players[view.seat];
  const opponentName = view.opponent?.name ?? "Waiting for opponent";
  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-300/20 bg-[#0b2741]/90 p-4">
        <div><p className="text-xs font-bold uppercase tracking-wider text-emerald-100/55">Pool table code</p><p className="font-mono text-2xl font-black tracking-[0.2em] text-emerald-200">{view.code}</p><p className="mt-1 text-xs text-emerald-50/55">{myPlayer?.name} vs {opponentName}</p></div>
        <div className="flex items-center gap-3"><p className="text-right text-xs text-emerald-100/55">Balance<br /><b className="text-sm text-emerald-100">{balance.toFixed(2)}</b></p>{view.winner !== null && <button type="button" onClick={backToLobby} className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-bold text-white/75 hover:bg-white/10">Back to lobby</button>}</div>
      </section>
      {view.readyCount < 2 ? (
        <section className="rounded-3xl border border-emerald-300/20 bg-[#0b2741]/90 p-6">
          <p className="text-sm text-emerald-50/70">{view.message}</p>
          {view.players.length === 2 && !view.isReady && (
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">Matching stake
                <input type="number" min={1} max={100} value={view.stake ?? stake} onChange={(event) => setStake(Number(event.target.value) || 0)} disabled={view.stake !== null} className="mt-2 block w-36 rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-base text-white" />
              </label>
              <button type="button" onClick={readyUp} disabled={readyDisabled} className="rounded-xl bg-emerald-300 px-5 py-3 text-sm font-black text-[#071426] disabled:opacity-50">{busy ? "Reserving stake…" : "Ready up"}</button>
              {signedInName === null ? (
                <p className="w-full text-sm text-sky-200">This table bets moose bucks. <Link href="/login?return=%2Fpool" className="font-bold underline transition hover:text-sky-100">Connect your banking account</Link> to ready up.</p>
              ) : readyHint ? (
                <p className="w-full text-sm text-amber-200">{readyHint}</p>
              ) : null}
            </div>
          )}
          {view.isReady && <p className="mt-4 text-sm font-bold text-emerald-200">Stake reserved. Waiting for the other player to ready up.</p>}
        </section>
      ) : (
        <PoolTable
          game={view.game}
          playerSeat={view.seat}
          playerName={myPlayer?.name ?? "You"}
          opponentName={opponentName}
          canShoot={view.isYourTurn && view.winner === null}
          busy={busy || frames !== null}
          frames={frames}
          onShoot={shoot}
          onAnimationComplete={onAnimationComplete}
        />
      )}
      {view.winner !== null && <p className="rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm font-semibold text-amber-100">{view.youWon ? "You won the table!" : "Your opponent won this table."} Winner collects {view.stake?.toFixed(2)} moose bucks from each stake.</p>}
      {message && <p className="text-sm text-amber-200" aria-live="polite">{message}</p>}
    </div>
  );
}
