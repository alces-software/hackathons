"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { bankingLoss, bankingPayout, bankingReturn, bankingStake, syncBankingBalance, useBankingBalance, getStoredBankingCredentials } from "../../lib/banking";
import { findCosmetic, type CosmeticTableStyles } from "../../lib/cosmeticsCatalog";
import type { BlackjackAction, BlackjackRoomView } from "../../lib/blackjackMultiplayer";
import { rankLabel, suitSymbols, type PokerCard } from "../../lib/pokerCore";

const DEFAULT_TABLE: CosmeticTableStyles = {
  feltClass: "border-emerald-300/10 bg-[#0a3a36]/70",
  cardBackClass: "border-2 border-sky-300/50 bg-[radial-gradient(#38bdf822_2px,transparent_2px)] [background-size:12px_12px] [background-color:#123b61]",
  cardBackIcon: "🫎",
};

type Suit = "♠" | "♥" | "♦" | "♣";
type Card = { suit: Suit; value: string; points: number };
type Status = "ready" | "playing" | "eating" | "dealer" | "finished";

const suits: Suit[] = ["♠", "♥", "♦", "♣"];
const values = [["A", 11], ["2", 2], ["3", 3], ["4", 4], ["5", 5], ["6", 6], ["7", 7], ["8", 8], ["9", 9], ["10", 10], ["J", 10], ["Q", 10], ["K", 10]] as const;

type Badge = { id: string; icon: string };
type Title = { id: string; label: string; icon: string };

function BadgeIcon({ badge }: { badge?: Badge | null }) {
  return badge ? <span aria-label={badge.id}>{badge.icon}</span> : null;
}

function TitleChip({ title }: { title?: Title | null }) {
  if (!title) return null;
  return <span className="ml-0.5 rounded-full bg-emerald-300/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-100" title={`Title: ${title.label}`}>{title.icon} {title.label}</span>;
}

const EAT_MS = 2200;
const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

function randomIndex(maxExclusive: number) {
  const range = 2 ** 32;
  const limit = range - (range % maxExclusive);
  const values = new Uint32Array(1);
  do {
    crypto.getRandomValues(values);
  } while (values[0] >= limit);
  return values[0] % maxExclusive;
}

function makeShoe() {
  const cards = Array.from({ length: 6 }, () => suits.flatMap((suit) => values.map(([value, points]) => ({ suit, value, points })))).flat();
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function score(hand: Card[]) {
  let total = hand.reduce((sum, card) => sum + card.points, 0);
  let aces = hand.filter((card) => card.value === "A").length;
  while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
  return total;
}

function soft(hand: Card[]) {
  return hand.some((card) => card.value === "A") && score(hand) + 10 <= 21;
}

function CardView({ card, hidden = false, table }: { card?: Card; hidden?: boolean; table: CosmeticTableStyles }) {
  if (hidden || !card) return <div className={`${table.cardBackClass} flex h-28 w-20 shrink-0 items-center justify-center rounded-lg shadow-xl sm:h-36 sm:w-24`}><span className="text-3xl opacity-60">{table.cardBackIcon}</span></div>;
  const red = card.suit === "♥" || card.suit === "♦";
  return <div className={`deal-card flex h-28 w-20 shrink-0 flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 text-left shadow-xl sm:h-36 sm:w-24 sm:p-3 ${red ? "text-red-500" : "text-slate-900"}`}><b className="text-xl sm:text-2xl">{card.value}</b><span className="self-center text-3xl sm:text-4xl">{card.suit}</span><b className="rotate-180 text-xl sm:text-2xl">{card.value}</b></div>;
}

export default function Blackjack() {
  const MAX_BET = 250;
  const [tab, setTab] = useState<"single" | "multiplayer">("single");
  const [shoe, setShoe] = useState<Card[]>([]);
  const [player, setPlayer] = useState<Card[]>([]);
  const [splitHand, setSplitHand] = useState<Card[] | null>(null);
  const [splitActive, setSplitActive] = useState(false);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [status, setStatus] = useState<Status>("ready");
  const [message, setMessage] = useState("Place a bet to deal.");
  const [bet, setBet] = useState(25);
  const [eat, setEat] = useState<number | null>(null); // eating animation progress 0..1
  const [balance, setBalance] = useBankingBalance();
  const [table, setTable] = useState<CosmeticTableStyles>(DEFAULT_TABLE);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // ── Multiplayer: every seat is a player and the house AI runs the dealer hand ──
  const [mpName, setMpName] = useState("");
  const [mpCode, setMpCode] = useState("");
  const [mpPlayerId, setMpPlayerId] = useState("");
  const [mpPlayerToken, setMpPlayerToken] = useState("");
  const [mpView, setMpView] = useState<BlackjackRoomView | null>(null);
  const [mpMessage, setMpMessage] = useState("");
  const [mpSeats, setMpSeats] = useState(4);
  const [mpBet, setMpBet] = useState(25);
  const settledMpHandRef = useRef(-1);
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
      .catch(() => {
        cosmeticPassRef.current = null;
      });
  }, []);

  // Maps a shoe card onto the single-player Card shape so both tabs share the CardView.
  const toViewCard = (card: PokerCard): Card => ({
    suit: suitSymbols[card.suit] as Suit,
    value: card.rank === 14 ? "A" : card.rank === 13 ? "K" : card.rank === 12 ? "Q" : card.rank === 11 ? "J" : rankLabel(card.rank),
    points: card.rank === 14 ? 11 : Math.min(card.rank, 10),
  });
  const mpResultText: Record<string, string> = { blackjack: "Blackjack — 3:2 payout", win: "Won — 1:1", push: "Push — stake returned", lose: "Lost", bust: "Bust" };

  useEffect(() => {
    if (!mpCode || !mpPlayerId) return;
    const source = new EventSource(`/api/blackjack/room?events=1&code=${encodeURIComponent(mpCode)}&playerToken=${encodeURIComponent(mpPlayerToken)}`);
    source.onmessage = (event) => setMpView(JSON.parse(event.data) as BlackjackRoomView);
    return () => source.close();
  }, [mpCode, mpPlayerId, mpPlayerToken]);

  async function mpRequest(body: { action: "create" | "join" | "spectate" | "move"; code?: string; playerId?: string; playerToken?: string; name?: string; maxPlayers?: number; move?: BlackjackAction; cosmeticPass?: string; titlePass?: string }) {
    const response = await fetch("/api/blackjack/room", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json() as { error?: string; playerId?: string; playerToken?: string; room?: BlackjackRoomView };
    if (!response.ok) throw new Error(result.error || "The multiplayer request failed.");
    if (result.playerId) setMpPlayerId(result.playerId);
    if (result.playerToken) setMpPlayerToken(result.playerToken);
    if (result.room) {
      setMpCode(result.room.code);
      setMpView(result.room);
      window.sessionStorage.setItem("alces-bj-room", result.room.code);
      window.sessionStorage.setItem("alces-bj-player", result.playerId ?? mpPlayerId);
      window.sessionStorage.setItem("alces-bj-player-token", result.playerToken ?? mpPlayerToken);
    }
  }

  async function reconnectMpRoom() {
    const savedCode = window.sessionStorage.getItem("alces-bj-room");
    const savedPlayerId = window.sessionStorage.getItem("alces-bj-player");
    const savedPlayerToken = window.sessionStorage.getItem("alces-bj-player-token");
    if (!savedCode || !savedPlayerId || !savedPlayerToken) {
      setMpMessage("There is no saved blackjack table on this browser.");
      return;
    }
    const response = await fetch(`/api/blackjack/room?code=${encodeURIComponent(savedCode)}&playerToken=${encodeURIComponent(savedPlayerToken)}`, { cache: "no-store" });
    const result = await response.json() as BlackjackRoomView | { error?: string };
    if (!response.ok || !("players" in result)) {
      setMpMessage((result as { error?: string }).error || "That saved table is no longer available.");
      window.sessionStorage.removeItem("alces-bj-room");
      window.sessionStorage.removeItem("alces-bj-player");
      window.sessionStorage.removeItem("alces-bj-player-token");
      return;
    }
    setMpCode(savedCode);
    setMpPlayerId(savedPlayerId);
    setMpPlayerToken(savedPlayerToken);
    setMpView(result);
    setMpMessage("Reconnected to the saved table.");
  }

  function leaveMpRoom() {
    setMpView(null);
    setMpCode("");
    setMpPlayerId("");
    setMpPlayerToken("");
    window.sessionStorage.removeItem("alces-bj-room");
    window.sessionStorage.removeItem("alces-bj-player");
    window.sessionStorage.removeItem("alces-bj-player-token");
    setMpMessage("You left the table. Create or join another one.");
  }

  async function createMpRoom() {
    try {
      await mpRequest({ action: "create", name: mpName, maxPlayers: mpSeats, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMpMessage(`Table created — you are seated as the first player. Up to ${mpSeats} share the code.`);
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "Could not create the table.");
    }
  }

  async function joinMpRoom() {
    try {
      await mpRequest({ action: "join", code: mpCode, playerToken: mpPlayerToken, name: mpName, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMpMessage("Joined the table.");
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "Could not join the table.");
    }
  }

  async function spectateMpRoom() {
    try {
      await mpRequest({ action: "spectate", code: mpCode, name: mpName, cosmeticPass: cosmeticPassRef.current ?? undefined, titlePass: titlePassRef.current ?? undefined });
      setMpMessage("You are spectating this table.");
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "Could not join as a spectator.");
    }
  }

  async function sendMpMove(move: BlackjackAction) {
    if (!mpView) return;
    try {
      await mpRequest({ action: "move", code: mpView.code, playerToken: mpPlayerToken, move });
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "That move could not be played.");
    }
  }

  async function placeMpBet() {
    if (!mpView || mpView.hasBet) return;
    if (mpBet < 1 || mpBet > MAX_BET) {
      setMpMessage(`Choose a bet between 1 and ${MAX_BET} moose bucks.`);
      return;
    }
    try {
      await bankingStake(mpBet, "blackjack");
      await syncBankingBalance(setBalance);
      await sendMpMove({ type: "bet", amount: mpBet });
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "Could not place the bet.");
    }
  }

  async function mpDouble() {
    if (!mpView?.hand || mpView.hand.doubled) return;
    try {
      await bankingStake(mpView.hand.bet, "blackjack");
      await syncBankingBalance(setBalance);
      await sendMpMove({ type: "double" });
    } catch (error) {
      setMpMessage(error instanceof Error ? error.message : "Could not double down.");
    }
  }

  // One banking settlement per finished hand, keyed on the hand number so replays never re-pay.
  useEffect(() => {
    if (!mpView || mpView.stage !== "settled" || !mpView.hand || mpView.settlementComplete) return;
    if (settledMpHandRef.current === mpView.handNumber) return;
    const staked = Math.round(mpView.hand.bet * 100) / 100;
    const profit = Math.round(mpView.myProfit * 100) / 100;
    const result = mpView.myResult;
    settledMpHandRef.current = mpView.handNumber;
    void (async () => {
      await bankingReturn(staked);
      if (profit > 0) await bankingPayout(profit);
      if (result !== "push" && staked - profit > 0.001) await bankingLoss(Math.round((staked - profit) * 100) / 100);
      await syncBankingBalance(setBalance);
    })().catch((error) => {
      setMpMessage(error instanceof Error ? error.message : "The settlement could not be recorded.");
    });
  }, [mpView, setBalance]);

  // Load the equipped table skin; pass-based, so a cookie wipe cannot steal ownership.
  useEffect(() => {
    const credentials = getStoredBankingCredentials();
    if (!credentials) return;
    let cancelled = false;
    fetch(`/api/cosmetics/pass?username=${encodeURIComponent(credentials.username)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { ids?: Record<string, string | null> } | null) => {
        if (!body?.ids || cancelled) return;
        const item = findCosmetic(body.ids["blackjack-table"] ?? "");
        if (item?.tableStyles) setTable(item.tableStyles);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function settle(hand: Card[], house: Card[], stake: number) {
    const playerScore = score(hand);
    const dealerScore = score(house);
    const won = playerScore <= 21 && (dealerScore > 21 || playerScore > dealerScore);
    const push = playerScore <= 21 && dealerScore <= 21 && playerScore === dealerScore;
    const credit = won ? stake : 0;
    const outcome = push
      ? "Push — your stake was returned."
      : won
        ? `Won ${credit.toFixed(2)} moose bucks credited.`
        : `Dealer wins — ${stake.toFixed(2)} moose bucks debited.`;
    try {
      await bankingReturn(stake);
      if (credit > 0) await bankingPayout(credit);
      else if (!push) await bankingLoss(stake);
      await syncBankingBalance(setBalance);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settlement failed.");
      setStatus("finished");
      return;
    }

    setMessage(`${outcome} ${playerScore} against ${dealerScore}.`);
    setStatus("finished");
  }

  async function settleSplit(hands: Card[][], house: Card[], stake: number) {
    const wins = hands.filter((hand) => score(hand) <= 21 && (score(house) > 21 || score(hand) > score(house))).length;
    const pushes = hands.filter((hand) => score(hand) <= 21 && score(house) <= 21 && score(hand) === score(house)).length;
    const winningProfit = wins * bet;
    const losingStake = (hands.length - wins - pushes) * bet;
    try {
      await bankingReturn(stake);
      if (winningProfit > 0) await bankingPayout(winningProfit);
      if (losingStake > 0) await bankingLoss(losingStake);
      await syncBankingBalance(setBalance);
      setMessage(`Split result: ${wins} won, ${pushes} pushed — ${winningProfit.toFixed(2)} profit credited and ${stake.toFixed(2)} total stake settled.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Split settlement failed.");
    }
    setStatus("finished");
  }

  function draw(deck: Card[]) { return [deck[0], deck.slice(1)] as const; }

  async function deal() {
    if (bet < 1 || bet > MAX_BET || bet > balance) { setMessage(`Choose a bet between 1 and ${MAX_BET} moose bucks within your available balance.`); return; }
    try {
      await bankingStake(bet, "blackjack");
      await syncBankingBalance(setBalance);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the stake.");
      return;
    }
    try {
      const deck = shoe.length < 20 ? makeShoe() : shoe;
      const [p1, r1] = draw(deck); const [d1, r2] = draw(r1); const [p2, r3] = draw(r2); const [d2, nextShoe] = draw(r3);
      const hand = [p1, p2]; const house = [d1, d2];
      setPlayer(hand); setSplitHand(null); setSplitActive(false); setDealer(house); setShoe(nextShoe);
      if (score(hand) === 21) {
        if (score(house) === 21) await settle(hand, house, bet);
        else {
          await bankingReturn(bet);
          await bankingPayout(bet * 1.5);
          await syncBankingBalance(setBalance);
          setMessage(`Blackjack! ${(bet * 1.5).toFixed(2)} profit + ${bet.toFixed(2)} stake returned = ${(bet * 2.5).toFixed(2)} moose bucks credited. Blackjack pays 3:2.`);
          setStatus("finished");
        }
      } else {
        setMessage("Your move — hit, stand, or double down.");
        setStatus("playing");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not settle the stake.");
    }
  }

  function hit() {
    const [card, nextShoe] = draw(shoe); const hand = [...player, card];
    if (splitActive && splitHand) setSplitHand([...splitHand, card]);
    else setPlayer(hand);
    setShoe(nextShoe);
    if (score(splitActive && splitHand ? [...splitHand, card] : hand) > 21) {
      if (splitHand && !splitActive) {
        setSplitActive(true);
        setMessage("First hand bust. Play your second hand.");
      } else if (splitHand) {
        resolveSplitDealer([...splitHand, card]);
      } else void settle(hand, dealer, bet);
    } else if (score(splitActive && splitHand ? [...splitHand, card] : hand) === 21) void stand(splitActive && splitHand ? [...splitHand, card] : hand, bet);
  }

  function stand(hand = player, stake = bet) {
    if (splitHand && !splitActive) {
      setSplitActive(true);
      setMessage("First hand stood. Play your second hand.");
      return;
    }
    if (splitHand && splitActive) {
      resolveSplitDealer();
      return;
    }
    let nextShoe = shoe; const house = [...dealer];
    while (score(house) < 17 || (score(house) === 17 && soft(house))) { const [card, remaining] = draw(nextShoe); house.push(card); nextShoe = remaining; }
    setDealer(house.slice(0, 2));
    setShoe(nextShoe);
    setStatus("dealer");

    const extraCards = house.slice(2);
    if (extraCards.length === 0) {
      window.setTimeout(() => void settle(hand, house, stake), 500);
      return;
    }

    setMessage("Dealer reveals their hand...");
    extraCards.forEach((card, index) => {
      window.setTimeout(() => {
        setDealer((current) => [...current, card]);
        if (index === extraCards.length - 1) {
          window.setTimeout(() => void settle(hand, house, stake), 450);
        } else {
          setMessage("Dealer draws another card...");
        }
      }, (index + 1) * 700);
    });
  }

  function resolveSplitDealer(currentSplitHand = splitHand ?? []) {
    let nextShoe = shoe; const house = [...dealer];
    while (score(house) < 17 || (score(house) === 17 && soft(house))) { const [card, remaining] = draw(nextShoe); house.push(card); nextShoe = remaining; }
    setDealer(house);
    setShoe(nextShoe);
    setStatus("dealer");
    window.setTimeout(() => void settleSplit([player, currentSplitHand], house, bet * 2), 500);
  }

  async function split() {
    if (status !== "playing" || splitHand || player.length !== 2 || player[0].value !== player[1].value) return;
    if (bet * 2 > MAX_BET || balance < bet) {
      setMessage(`Splitting requires another ${bet.toFixed(2)} moose bucks and the total bet cannot exceed ${MAX_BET}.`);
      return;
    }
    try {
      await bankingStake(bet, "blackjack");
      await syncBankingBalance(setBalance);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the split stake.");
      return;
    }
    const [first, remaining] = draw(shoe);
    const [second, nextShoe] = draw(remaining);
    setPlayer([player[0], first]);
    setSplitHand([player[1], second]);
    setShoe(nextShoe);
    setMessage("Hand 1 of 2 — hit or stand.");
  }

  async function doubleDown() {
    if (bet * 2 > MAX_BET) { setMessage(`The table limit is ${MAX_BET} moose bucks.`); return; }
    if (balance < bet) { setMessage("You need enough balance to double your bet."); return; }
    try {
      await bankingStake(bet, "blackjack");
      await syncBankingBalance(setBalance);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not place the extra stake.");
      return;
    }
    const stake = bet * 2; const [card, nextShoe] = draw(shoe); const hand = [...player, card];
    setBet(stake); setPlayer(hand); setShoe(nextShoe);
    if (score(hand) > 21) void settle(hand, dealer, stake); else stand(hand, stake);
  }

  function eatCard() {
    if (status !== "playing" || eat !== null || player.length === 0) return;
    const stake = bet;
    setStatus("eating"); // locks out hit / stand / double / deal while the moose is at work
    setEat(0);
    setMessage("The moose lunges for your card...");

    // Settle the loss immediately; the animation just plays alongside it.
    const settling = (async () => {
      try {
        await bankingReturn(stake);
        await bankingLoss(stake);
        await syncBankingBalance(setBalance);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Loss could not be recorded.";
      }
    })();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduced ? 600 : EAT_MS;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setEat(p);
      if (p < 1) {
        frame.current = requestAnimationFrame(tick);
        return;
      }
      settling.then((error) => {
        setPlayer((hand) => hand.slice(0, -1));
        setEat(null);
        setMessage(error ?? `🫎 The moose ate your card! ${stake.toFixed(2)} moose bucks forfeited.`);
        setStatus("finished");
      });
    };
    frame.current = requestAnimationFrame(tick);
  }

  function reset() { setPlayer([]); setSplitHand(null); setSplitActive(false); setDealer([]); setStatus("ready"); setMessage("Place a bet to deal."); setBet(Math.min(25, balance, MAX_BET)); }

  const locked = status === "playing" || status === "eating" || status === "dealer";
  const dealerHidden = status === "playing" || status === "eating";

  const cardScale = eat === null || eat < 0.5 ? 1 : Math.max(0, 1 - (eat - 0.5) / 0.1);
  const mooseApproach = eat === null ? 0 : smooth(eat / 0.35);
  const mooseRetreat = eat === null ? 0 : smooth((eat - 0.75) / 0.25);
  const mooseOffset = 150 * (1 - mooseApproach) + 150 * mooseRetreat;
  const chomp = eat !== null && eat > 0.35 && eat < 0.65 ? 1 + 0.3 * Math.abs(Math.sin(((eat - 0.35) / 0.3) * Math.PI * 3)) : 1;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.32),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(14,116,144,0.2),_transparent_32%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10"><Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400 text-2xl text-[#071426]">🫎</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link><Link href="/" className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Exit to lodge</Link></nav>
      <section className="relative mx-auto max-w-6xl px-6 pb-16 pt-10 lg:px-10"><div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-sky-300">Casino table</p><h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Blackjack</h1><p className="mt-2 text-sm text-sky-100/65">Six decks solo · dealer hits soft 17 · blackjack pays 3:2 · split matching pairs — or open a multiplayer table where every seat plays the AI dealer.</p>
          <div className="mt-5 flex max-w-md rounded-xl border border-white/10 bg-slate-950/40 p-1" role="tablist" aria-label="Blackjack mode">
            <button role="tab" aria-selected={tab === "single"} onClick={() => setTab("single")} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-bold transition ${tab === "single" ? "bg-sky-400 text-[#071426]" : "text-sky-100/65 hover:bg-white/10 hover:text-white"}`}>Solo table</button>
            <button role="tab" aria-selected={tab === "multiplayer"} onClick={() => setTab("multiplayer")} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-bold transition ${tab === "multiplayer" ? "bg-emerald-300 text-[#092f2b]" : "text-sky-100/65 hover:bg-white/10 hover:text-white"}`}>Multiplayer table</button>
          </div></div>
        {tab === "single" && <section className="rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl sm:p-8"><div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-start"><div><p className="text-xs uppercase tracking-wider text-sky-100/55">Banking balance</p><p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p></div><p className="max-w-sm text-sm text-sky-100/55">Settlements are processed through your connected banking account.</p></div>
          <div className="grid gap-8 py-2 lg:grid-cols-[1fr_260px]"><div className={`rounded-2xl p-5 sm:p-8 ${table.feltClass}`}><div className="mb-8"><p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-100/65">Dealer {dealerHidden ? "· hidden card" : ""}</p><div className="flex gap-3">{dealer.map((card, index) => <CardView key={`${card.value}${card.suit}${index}`} card={card} hidden={dealerHidden && index === 1} table={table} />)}</div>{dealer.length > 0 && !dealerHidden && <p className="mt-3 text-sm text-emerald-100/65">Score: {score(dealer)}</p>}</div><div><p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-100/65">You · {player.length > 0 && score(player)}</p><div className="flex gap-3">{player.map((card, index) => {
              const isEaten = eat !== null && index === player.length - 1;
              return (
                <div key={`${card.value}${card.suit}${index}`} className="relative" style={isEaten ? { transform: `scale(${cardScale})`, opacity: cardScale } : undefined}>
                  <CardView card={card} table={table} />
                  {isEaten && (
                    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 text-6xl" style={{ transform: `translate(-50%, -50%) translateX(${mooseOffset}px) scale(${chomp})` }}>🫎</div>
                  )}
                </div>
              );
            })}</div>{splitHand && <div className="mt-8 border-t border-white/10 pt-6"><p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-100/65">Second hand {splitActive ? "· active" : ""} · {score(splitHand)}</p><div className="flex gap-3">{splitHand.map((card, index) => <CardView key={`${card.value}${card.suit}${index}`} card={card} table={table} />)}</div></div>}{eat !== null && eat > 0.4 && eat < 0.8 && <p className="mt-3 text-center text-lg font-black text-amber-400">CHOMP!</p>}</div><p className="mt-8 min-h-6 text-center text-sm font-semibold text-sky-100">{message}</p></div>
            <div className="space-y-4"><div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4"><label htmlFor="bet" className="text-xs font-bold uppercase tracking-wider text-sky-100/65">Bet amount</label><div className="mt-2 flex items-center gap-2">            <input id="bet" type="number" min="1" max={MAX_BET} value={bet || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setBet(Number(event.target.value) || 0)} disabled={locked} className="w-full rounded-lg border border-sky-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-sky-400" /><span className="text-sm text-sky-100/65">moose bucks</span></div><p className="mt-2 text-xs text-sky-100/45">Table limit: {MAX_BET} moose bucks</p></div><div className="grid grid-cols-2 gap-2"><button onClick={deal} disabled={locked} className="col-span-2 rounded-xl bg-sky-400 px-4 py-3 text-sm font-bold text-[#071426] hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-40">{status === "finished" ? "Deal again" : "Deal cards"}</button><button onClick={hit} disabled={status !== "playing"} className="rounded-xl border border-sky-300/40 px-4 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-300/10 disabled:opacity-30">Hit</button><button onClick={() => stand()} disabled={status !== "playing"} className="rounded-xl border border-sky-300/40 px-4 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-300/10 disabled:opacity-30">Stand</button><button onClick={split} disabled={status !== "playing" || splitHand !== null || player.length !== 2 || player[0]?.value !== player[1]?.value} className="rounded-xl border border-emerald-300/40 px-4 py-3 text-sm font-semibold text-emerald-100 hover:bg-emerald-300/10 disabled:opacity-30">Split</button><button onClick={doubleDown} disabled={status !== "playing" || splitHand !== null || player.length !== 2} className="col-span-2 rounded-xl border border-indigo-300/40 px-4 py-3 text-sm font-semibold text-indigo-100 hover:bg-indigo-300/10 disabled:opacity-30">Double down</button>{(status === "playing" || status === "eating") && (
                <button onClick={eatCard} disabled={status !== "playing" || eat !== null} className="col-span-2 rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-200 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40">🫎 Eat a card (forfeit bet)</button>
              )}</div><button onClick={reset} disabled={status === "eating"} className="w-full text-xs text-sky-100/65 hover:text-white disabled:opacity-40">Reset table</button></div></div>
        </section>}
        {tab === "multiplayer" && <section className="rounded-3xl border border-emerald-300/20 bg-[#092f2b]/90 p-5 shadow-2xl sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Hosted blackjack</p><h2 className="mt-2 font-serif text-2xl font-bold">Everyone vs the host</h2><p className="mt-2 max-w-xl text-sm text-emerald-100/65">The host deals from the same ten-deck shoe the poker rooms use — reshuffled after 364 draws. Dealer hits soft 17, blackjack pays 3:2, wins pay 1:1, tables seat 1–8 players.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input value={mpName} onChange={(event) => setMpName(event.target.value)} placeholder="Your name" disabled={!!mpView} className="rounded-lg border border-emerald-200/20 bg-slate-950/50 px-3 py-2 text-sm text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50" />
              <select value={mpSeats} onChange={(event) => setMpSeats(Number(event.target.value))} disabled={!!mpView} aria-label="Maximum players" className="rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50">{[1, 2, 3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} players</option>)}</select>
              <button onClick={createMpRoom} disabled={!!mpView || !mpName.trim()} className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-[#092f2b] hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40">Host table</button>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-white/10 pt-5">
            <input value={mpCode} onChange={(event) => setMpCode(event.target.value.toUpperCase())} placeholder="ROOM CODE" maxLength={6} disabled={!!mpView} className="w-full rounded-lg border border-emerald-200/20 bg-slate-950/50 px-3 py-2 font-mono text-sm uppercase tracking-widest text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 sm:w-40" />
            <button onClick={joinMpRoom} disabled={!mpCode || !mpName.trim() || !!mpView} className="rounded-lg border border-emerald-300/50 px-4 py-2 text-sm font-bold text-emerald-100 hover:bg-emerald-300/10 disabled:cursor-not-allowed disabled:opacity-40">Join table</button>
            <button onClick={spectateMpRoom} disabled={!mpCode || !mpName.trim() || !!mpView} className="rounded-lg border border-emerald-300/50 px-4 py-2 text-sm font-bold text-emerald-100 hover:bg-emerald-300/10 disabled:cursor-not-allowed disabled:opacity-40">Spectate</button>
            <button onClick={reconnectMpRoom} disabled={!!mpView} className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-emerald-100/75 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40">Reconnect saved table</button>
            {mpView && <><span className="text-sm text-emerald-100/70">You: <strong className="text-emerald-200">{mpView.playerName}</strong> ({mpView.role}) · Table <strong className="font-mono tracking-widest text-emerald-200">{mpView.code}</strong> · {mpView.players.length}/{mpView.maxPlayers} seated · shoe {mpView.shoeRemaining} cards · {mpView.nextReshuffleIn} draws until the reshuffle</span><button onClick={leaveMpRoom} className="rounded-lg border border-red-300/40 px-4 py-2 text-sm font-semibold text-red-200 hover:bg-red-300/10">Leave table</button></>}
          </div>

          {mpView && mpView.players.length <= 0 && <p className="mt-6 rounded-xl border border-emerald-300/15 bg-slate-950/25 p-4 text-center text-sm text-emerald-100/70">Waiting for players — share code <strong className="font-mono tracking-widest">{mpView.code}</strong>.</p>}

          {mpView && mpView.players.length > 0 && <div className="mt-6 rounded-2xl border border-emerald-300/10 bg-[#071f1d]/80 p-5">
            <div className={`rounded-2xl p-5 ${table.feltClass}`}>
              <div className="mb-6"><p className="mb-3 text-xs font-bold uppercase tracking-widest text-emerald-100/65">House dealer (AI) {mpView.stage === "playing" ? "· hidden card" : ""}</p>
                <div className="flex gap-3">{mpView.dealerCards.map((card, index) => <CardView key={card.id} card={toViewCard(card)} table={table} />)}</div>
                {mpView.dealerScore !== null && <p className="mt-3 text-sm text-emerald-100/65">Dealer score: {mpView.dealerScore}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {mpView.players.map((player) => (
                  <div key={player.id} className={`rounded-xl border p-3 ${player.isTurn ? "border-amber-300/60 bg-amber-400/10" : "border-emerald-300/15 bg-slate-950/30"}`}>
                    <div className="flex items-center justify-between gap-1"><span className="flex items-center gap-1 text-sm font-bold text-emerald-100"><BadgeIcon badge={player.badge} />{player.name}{player.id === mpPlayerId && <span className="text-[10px] font-bold uppercase text-emerald-300/70">(you)</span>}<TitleChip title={player.title} /></span><span className="text-xs text-emerald-100/70">{player.sittingOut ? "Sitting out" : player.hasBet ? `Bet ${player.hand?.bet ?? 0}` : "No bet yet"}</span></div>
                    {player.hand && player.hand.cards.length > 0 ? (
                      <div className="mt-2 flex items-center gap-2"><div className="flex gap-1">{player.hand.cards.map((card) => <CardView key={card.id} card={toViewCard(card)} table={table} />)}</div><span className="text-xs text-emerald-100/70">Score: {player.hand.score}{player.hand.doubled ? " · doubled" : ""}{player.hand.done ? " · done" : ""}</span></div>
                    ) : <p className="mt-2 text-xs text-emerald-100/50">Waiting for the deal.</p>}
                    {mpView.stage === "settled" && player.hand?.result && <p className="mt-1 text-xs font-bold text-emerald-200">{mpResultText[player.hand.result] ?? player.hand.result}{player.hand.profit > 0 ? ` · +${player.hand.profit.toFixed(2)}` : ""}</p>}
                  </div>
                ))}
              </div>
            </div>

            {mpView.spectators.length > 0 && <p className="mt-3 text-xs text-emerald-100/60">Watching: {mpView.spectators.map((spectator) => <span key={spectator.id}><BadgeIcon badge={spectator.badge} /> {spectator.name}</span>).reduce((parts, part, index) => (index === 0 ? [part] : [...parts, ", ", part]), [] as React.ReactNode[])}</p>}

            {mpView.role === "player" && mpView.stage === "waiting" && <div className="mt-5 flex flex-wrap items-end gap-3 rounded-xl border border-emerald-300/15 bg-slate-950/25 p-4">
              <div><label htmlFor="mp-bj-bet" className="text-xs font-bold uppercase tracking-wider text-emerald-100/65">{mpView.hasBet ? "Bet placed" : "Bet"}</label>
                <div className="mt-2 flex items-center gap-2"><input id="mp-bj-bet" type="number" min="1" max={MAX_BET} value={mpBet || ""} onFocus={(event) => event.currentTarget.select()} onChange={(event) => setMpBet(Number(event.target.value) || 0)} disabled={mpView.hasBet} className="w-32 rounded-lg border border-emerald-200/20 bg-slate-900 px-3 py-2 text-lg font-bold text-white outline-none focus:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-50" /><span className="text-sm text-emerald-100/65">moose bucks</span></div>
              </div>
              <button onClick={() => void placeMpBet()} disabled={mpView.hasBet} className="rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-[#092f2b] hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40">{mpView.hasBet ? "In the deal" : `Place bet (${mpBet}) `}</button>
              {!mpView.hasBet && <button onClick={() => void sendMpMove({ type: "wait" })} disabled={mpView.bettersCount === 0 || !!mpView.sittingOut} className="rounded-lg border border-emerald-300/50 px-4 py-2 text-sm font-semibold text-emerald-100 hover:bg-emerald-300/10 disabled:cursor-not-allowed disabled:opacity-40">{mpView.sittingOut ? "Sitting out" : "Wait this hand"}</button>}
              <p className="text-xs text-emerald-100/60">{mpView.bettersCount}/{mpView.playerCount} bets in{mpView.bettersCount === 0 ? " — waiting unlocks after somebody bets" : " — the hand fires once everyone has staked or sat out"}.</p>
            </div>}

            {mpView.role === "player" && mpView.isYourTurn && <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button onClick={() => void sendMpMove({ type: "hit" })} className="rounded-xl border border-sky-300/40 px-4 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-300/10">Hit</button>
              <button onClick={() => void sendMpMove({ type: "stand" })} className="rounded-xl border border-sky-300/40 px-4 py-3 text-sm font-semibold text-sky-100 hover:bg-sky-300/10">Stand</button>
              {mpView.canDouble && <button onClick={() => void mpDouble()} className="rounded-xl border border-indigo-300/40 px-4 py-3 text-sm font-semibold text-indigo-100 hover:bg-indigo-300/10">Double down (holds {mpView.hand?.bet ?? 0} more)</button>}
            </div>}

            {mpView.role === "player" && mpView.stage === "settled" && <div className="mt-5 rounded-xl border border-amber-300/25 bg-amber-400/5 p-4 text-center">
              <p className="text-sm font-bold text-amber-200">The hand holds on the felt…</p>
              <p className="mt-1 text-xs text-emerald-100/60">{mpView.againCount}/{mpView.playerCount} seats picked — the table moves on when everyone chooses.</p>
              <div className="mt-3 flex flex-wrap justify-center gap-3">
                <button onClick={() => void sendMpMove({ type: "again" })} disabled={mpView.votedAgain} className="rounded-xl bg-emerald-300 px-5 py-2.5 text-sm font-bold text-[#092f2b] hover:bg-emerald-200 disabled:opacity-50">Go again (set a new bet)</button>
                <button onClick={() => void sendMpMove({ type: "leave" })} disabled={mpView.votedAgain} className="rounded-xl border border-red-300/40 px-5 py-2.5 text-sm font-semibold text-red-200 hover:bg-red-300/10 disabled:opacity-50">Back to lobby</button>
              </div>
            </div>}
            {mpView.role === "player" && mpView.stage === "playing" && !mpView.isYourTurn && <p className="mt-3 text-center text-xs font-bold uppercase tracking-wider text-emerald-100/60">{mpView.turnName ?? "The table"} acts...</p>}
            <p className="mt-4 text-center text-sm text-emerald-100" aria-live="polite">{mpView.message}</p>
          </div>}
          {mpMessage && <p className="mt-4 text-sm text-emerald-200" aria-live="polite">{mpMessage}</p>}
        </section>}
      </section>
    </main>
  );
}