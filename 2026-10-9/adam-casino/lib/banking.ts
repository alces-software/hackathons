"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type BankingCredentials = { username: string; password: string };
export type CasinoGame = "roulette" | "crash" | "minesweeper" | "plinko" | "uno" | "blackjack" | "slots" | "coinpusher" | "craps" | "battleships" | "whackamole" | "basketball" | "connect4" | "poker" | "pool8" | "codebreaker" | "pachinko" | "scratchcards" | "scam" | "carmatch" | "zip" | "daily" | "estates";
const credentialsKey = "alces-banking-credentials";

// Components react to credential changes (sign in / disconnect) through
// useSyncExternalStore: notifyCredentialsChanged wakes every subscriber, and each
// hook then re-reads sessionStorage for a fresh snapshot.
const credentialListeners = new Set<() => void>();

function notifyCredentialsChanged() {
  for (const listener of credentialListeners) listener();
}

const subscribeCredentialChanges = (listener: () => void) => {
  credentialListeners.add(listener);
  return () => { credentialListeners.delete(listener); };
};

export function getStoredBankingCredentials(): BankingCredentials | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(credentialsKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BankingCredentials;
  } catch {
    window.sessionStorage.removeItem(credentialsKey);
    return null;
  }
}

export function storeBankingCredentials(credentials: BankingCredentials) {
  window.sessionStorage.setItem(credentialsKey, JSON.stringify(credentials));
  notifyCredentialsChanged();
}

export function clearBankingCredentials() {
  window.sessionStorage.removeItem(credentialsKey);
  notifyCredentialsChanged();
}

export function useBankingBalance() {
  const [stored, setStored] = useState(0);
  const signedInUsername = useBankingSignIn();
  useEffect(() => {
    if (!signedInUsername) return;
    fetchBankingBalance(signedInUsername).then(setStored).catch(() => setStored(0));
  }, [signedInUsername]);
  // While disconnected the balance is always 0 — derived, never stale state.
  return [signedInUsername ? stored : 0, setStored] as const;
}

export async function bankingTransfer(credentials: BankingCredentials, amount: number, direction: "stake" | "payout" | "loss" | "hold" | "return", maximumPayout?: number, game?: CasinoGame) {
  const response = await fetch("/api/banking/transfer", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...credentials, amount, direction, maximumPayout, game }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || "Banking transfer failed.");
  }
}

export async function bankingStake(amount: number, game: CasinoGame, maximumPayout?: number) {
  const credentials = getStoredBankingCredentials();
  if (!credentials) throw new Error("Connect a banking account before placing a bet.");
  await bankingTransfer(credentials, amount, "hold", maximumPayout, game);
}

export async function bankingReturn(amount: number) {
  const credentials = getStoredBankingCredentials();
  if (!credentials) throw new Error("Connect a banking account before settling a bet.");
  await bankingTransfer(credentials, amount, "return");
}

export async function bankingPayout(amount: number) {
  const credentials = getStoredBankingCredentials();
  if (!credentials) throw new Error("Connect a banking account before collecting a payout.");
  await bankingTransfer(credentials, amount, "payout");
}

export async function bankingLoss(amount: number) {
  const credentials = getStoredBankingCredentials();
  if (!credentials) throw new Error("Connect a banking account before recording a loss.");
  await bankingTransfer(credentials, amount, "loss");
}

export async function syncBankingBalance(setBalance: (balance: number) => void) {
  const credentials = getStoredBankingCredentials();
  if (!credentials) throw new Error("Connect a banking account before playing.");
  const balance = await fetchBankingBalance(credentials.username);
  setBalance(balance);
  return balance;
}

export async function fetchBankingBalance(username: string) {
  const response = await fetch(`/api/banking/balance?username=${encodeURIComponent(username)}`, { cache: "no-store" });
  // Read as text first: a malformed body (dev-server hiccup, proxy HTML, empty answer)
  // must never leak Safari's unreadable parse error to the player.
  const text = await response.text().catch(() => "");
  let body: { balance?: string | number; error?: string };
  try {
    body = JSON.parse(text) as { balance?: string | number; error?: string };
  } catch {
    throw new Error("The banking service sent an unreadable balance response — try again.");
  }
  if (!response.ok || body.balance === undefined) {
    const detail = body.error && body.error.length <= 200 ? body.error : undefined;
    throw new Error(detail || "Could not load the banking balance — try again.");
  }
  return Number(body.balance);
}

/**
 * Verifies a username + password pair against the banking service before anything is
 * stored locally. Login forms call this first: only a pair the banking service accepts
 * (204 from POST /api/banking/login) should ever reach storeBankingCredentials.
 */
export async function verifyBankingCredentials(username: string, password: string) {
  const response = await fetch("/api/banking/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || "The banking account rejected those credentials.");
  }
}

/**
 * Tracks whether a banking account is connected in this browser and re-renders the
 * caller whenever the connection changes (sign in via /login or AccountStatus disconnect).
 */
export function useBankingSignIn() {
  return useSyncExternalStore(
    subscribeCredentialChanges,
    () => getStoredBankingCredentials()?.username ?? null,
    () => null,
  );
}
