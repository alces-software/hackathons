"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AccountStatus from "@/app/components/AccountStatus";
import {
  getStoredBankingCredentials,
  syncBankingBalance,
  useBankingBalance,
} from "@/lib/banking";
import type { EstateView } from "@/lib/estates";

// Estates — six limited deeds around the lake. The client never moves money
// itself: every action posts username+password to /api/estates, which moves the
// money through the transfer proxy and updates the ownership ledger atomically.

type ClaimView = {
  id: string;
  amount: number;
  reason: "buyback" | "sold" | "refund";
  detail: string;
  createdAt: string;
};

type MarketBody = {
  deed?: EstateView[];
  claims?: ClaimView[];
  netWorth?: number;
  error?: string;
  detail?: string;
};

type ActionBody = {
  message?: string;
  error?: string;
  detail?: string;
  pending?: number;
  collected?: number;
};

// Safari reports malformed response bodies as cryptic DOM errors — reading the
// body as text first turns every such case into one plain-English line.
async function readJson<T>(response: Response): Promise<T> {
  const text = await response.text().catch(() => "");
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(response.ok
      ? "The estates office sent an unreadable response — try again."
      : `The estates request failed (${response.status}) — try again.`);
  }
}

const REASON_LABEL: Record<ClaimView["reason"], string> = {
  buyback: "House buy-back",
  sold: "Property sold",
  refund: "Refund",
};

export default function EstatesPage() {
  const [balance, setBalance] = useBankingBalance();
  const [deeds, setDeeds] = useState<EstateView[]>([]);
  const [claims, setClaims] = useState<ClaimView[]>([]);
  const [netWorth, setNetWorth] = useState(0);
  const [connected, setConnected] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"ok" | "error">("ok");
  const [busy, setBusy] = useState(false);
  const [askDraft, setAskDraft] = useState<Partial<Record<string, string>>>({});

  const refresh = useCallback(async (viewer: string) => {
    try {
      const response = await fetch(`/api/estates?username=${encodeURIComponent(viewer)}`, { cache: "no-store" });
      const body = await readJson<MarketBody>(response);
      if (!response.ok) throw new Error(body.error || "The estates office is closed for the moment.");
      setLoadError("");
      setDeeds(body.deed ?? []);
      setClaims(body.claims ?? []);
      setNetWorth(body.netWorth ?? 0);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "The estates office is closed for the moment.");
    } finally {
      setConnected(viewer !== "");
    }
  }, []);

  useEffect(() => {
    void refresh(getStoredBankingCredentials()?.username ?? "");
  }, [refresh]);

  async function act(action: string, payload: Record<string, unknown>) {
    if (busy) return;
    const credentials = getStoredBankingCredentials();
    if (!credentials || !credentials.password) {
      setTone("error");
      setMessage("Connect a banking account before visiting the estates office.");
      return;
    }
    setBusy(true);
    setTone("ok");
    setMessage("");
    try {
      const response = await fetch("/api/estates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, username: credentials.username, password: credentials.password, ...payload }),
      });
      const body = await readJson<ActionBody>(response);
      if (!response.ok) throw new Error(body.error || "The estates office refused that.");
      setMessage(body.message || "Done.");
      if (body.pending !== undefined) {
        setMessage(`${body.message || "Done."} Collect it from the credits below.`);
      }
      await syncBankingBalance(setBalance);
      await refresh(credentials.username);
    } catch (error) {
      setTone("error");
      setMessage(error instanceof Error ? error.message : "The estates office refused that.");
    } finally {
      setBusy(false);
    }
  }

  const ownedCount = deeds.filter((deed) => deed.mine).length;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#071426] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.18),transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(14,116,144,0.2),transparent_35%)]" />
      <nav className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-2xl text-[#071426]">🏠</span><span className="font-serif text-xl font-bold">Alces Casino</span></Link>
        <AccountStatus />
      </nav>
      <section className="relative mx-auto max-w-5xl px-6 pb-16 pt-10 lg:px-10">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Six deeds · one lake · no rent</p>
          <h1 className="mt-2 font-serif text-4xl font-bold sm:text-5xl">Lodge Estates</h1>
          <p className="mt-3 max-w-2xl text-sm text-sky-100/65">
            Buy a deed from the lodge, list it for other players, or hand it back — the house
            guarantees 75% of the sticker price forever, so a deed never becomes worthless.
            Trades pay the seller&apos;s cut straight to their credits after a 5% commission.
          </p>
        </div>

        {loadError && <p className="mb-6 rounded-2xl border border-rose-300/40 bg-rose-400/10 px-5 py-4 text-sm text-rose-200">{loadError}</p>}

        {connected && claims.length > 0 && (
          <div className="mb-8 rounded-3xl border border-amber-300/40 bg-amber-400/[0.08] p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-2xl font-bold text-amber-200">Your credits</h2>
              <p className="text-sm text-amber-100/70">Money waiting to be collected</p>
            </div>
            <ul className="space-y-3">
              {claims.map((claim) => (
                <li key={claim.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-amber-200">{REASON_LABEL[claim.reason]} · {claim.amount.toFixed(2)} moose bucks</p>
                    <p className="mt-0.5 text-xs text-sky-100/60">{claim.detail}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void act("collect", { claimId: claim.id })}
                    className="shrink-0 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-[#071426] transition hover:bg-amber-300 disabled:opacity-50"
                  >
                    Collect
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {message && (
          <p className={`mb-6 rounded-2xl border px-5 py-4 text-sm ${tone === "ok" ? "border-emerald-300/40 bg-emerald-400/10 text-emerald-200" : "border-rose-300/40 bg-rose-400/10 text-rose-200"}`}>
            {message}
          </p>
        )}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-sky-300/20 bg-[#0b2741]/90 p-5 shadow-2xl">
          <div className="flex gap-8">
            <div>
              <p className="text-xs uppercase tracking-wider text-sky-100/65">Banking balance</p>
              <p className="mt-1 text-2xl font-bold text-sky-200">{balance.toFixed(2)} <span className="text-sm font-normal text-sky-100/55">moose bucks</span></p>
            </div>
            {connected && (
              <div>
                <p className="text-xs uppercase tracking-wider text-sky-100/65">Deeds held</p>
                <p className="mt-1 text-2xl font-bold text-emerald-200">{ownedCount} <span className="text-sm font-normal text-sky-100/55">· {netWorth.toFixed(2)} MB book value</span></p>
              </div>
            )}
          </div>
          {!connected && <p className="text-sm text-amber-200">Connect a banking account to buy, sell, or collect.</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {deeds.length === 0 && !loadError && (
            <p className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-8 text-center text-sm text-sky-100/60 sm:col-span-2">
              The market ledger is loading…
            </p>
          )}
          {deeds.map((deed) => {
            const house = deed.owner === null;
            const listed = deed.listedAsk !== null && !deed.mine;
            const asking = deed.listedAsk ?? deed.basePrice;
            const affordable = balance >= asking;
            return (
              <article key={deed.id} className={`flex flex-col gap-3 rounded-3xl border p-5 shadow-lg ${deed.mine ? "border-emerald-300/40 bg-emerald-400/[0.07]" : house ? "border-white/10 bg-white/[0.06]" : "border-sky-300/30 bg-sky-400/[0.08]"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-white"><span aria-hidden="true" className="mr-2">{deed.icon}</span>{deed.name}</h3>
                    <p className="mt-1 text-xs leading-5 text-sky-100/60">{deed.blurb}</p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${deed.mine ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-300" : house ? "border-white/15 bg-white/[0.08] text-white/60" : "border-sky-300/40 bg-sky-400/15 text-sky-300"}`}>
                    {deed.mine ? "yours" : house ? "the house" : `@ ${deed.owner}`}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                  <p className="font-bold text-sky-200">
                    {deed.mine || house ? `House price ${deed.basePrice} MB` : listed ? `For sale · ${deed.listedAsk} MB` : `Held · last price ${deed.basePrice} MB`}
                  </p>
                  <p className="text-xs text-sky-100/55">House buy-back {deed.buyBackPrice} MB</p>
                </div>

                {house && (
                  <button
                    type="button"
                    disabled={busy || !connected || !affordable}
                    onClick={() => void act("buy", { deedId: deed.id })}
                    className="mt-auto rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-bold text-[#071426] transition hover:bg-emerald-300 disabled:opacity-50"
                  >
                    {!affordable ? `Need ${asking - balance} more` : `Buy from the house · ${deed.basePrice} MB`}
                  </button>
                )}

                {listed && (
                  <button
                    type="button"
                    disabled={busy || !connected || !affordable}
                    onClick={() => void act("trade", { deedId: deed.id })}
                    className="mt-auto rounded-full bg-sky-400 px-6 py-2.5 text-sm font-bold text-[#071426] transition hover:bg-sky-300 disabled:opacity-50"
                  >
                    {!affordable ? `Need ${(deed.listedAsk ?? 0) - balance} more` : `Buy for ${deed.listedAsk} MB`}
                  </button>
                )}

                {deed.mine && (
                  <div className="mt-auto space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        max={50000}
                        inputMode="numeric"
                        placeholder={deed.listedAsk !== null ? String(deed.listedAsk) : "Ask price"}
                        value={askDraft[deed.id] ?? ""}
                        onChange={(event) => setAskDraft((draft) => ({ ...draft, [deed.id]: event.target.value }))}
                        className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-emerald-300/60 focus:outline-none"
                        aria-label={`Asking price for ${deed.name}`}
                      />
                      <button
                        type="button"
                        disabled={busy || !connected}
                        onClick={() => {
                          const ask = Math.floor(Number(askDraft[deed.id] ?? ""));
                          if (!Number.isInteger(ask) || ask < 1) {
                            setTone("error");
                            setMessage("Ask a whole amount of at least 1 moose buck.");
                            return;
                          }
                          void act("list", { deedId: deed.id, askPrice: ask });
                        }}
                        className="rounded-full border border-emerald-300/40 px-4 py-2 text-sm font-bold text-emerald-300 transition hover:bg-emerald-400/10 disabled:opacity-50"
                      >
                        {deed.listedAsk !== null ? "Update ask" : "List it"}
                      </button>
                      {deed.listedAsk !== null && (
                        <button
                          type="button"
                          disabled={busy || !connected}
                          onClick={() => void act("unlist", { deedId: deed.id })}
                          className="rounded-full border border-white/15 px-4 py-2 text-sm font-bold text-white/70 transition hover:bg-white/[0.08] disabled:opacity-50"
                        >
                          Unlist
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={busy || !connected}
                      onClick={() => void act("sellback", { deedId: deed.id })}
                      className="w-full rounded-full border border-amber-300/40 bg-amber-400/[0.08] px-4 py-2 text-sm font-bold text-amber-200 transition hover:bg-amber-400/15 disabled:opacity-50"
                    >
                      Sell back to the house · {deed.buyBackPrice} MB
                    </button>
                    {deed.listedAsk !== null && (
                      <p className="text-xs text-sky-100/55">
                        Asking {deed.listedAsk} MB — you&apos;d keep {(Math.round(deed.listedAsk * 0.95 * 100) / 100).toFixed(2)} MB after commission.
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-xs leading-5 text-sky-100/45">
          How the market stays fair: deeds are finite, the house always pays 75% back on a
          buy-back (the only money that leaves circulation), player trades just move moose
          bucks between accounts minus a 5% commission, and no deed earns rent — there is no
          faucet to farm, only status and leverage.
        </p>
      </section>
    </main>
  );
}
