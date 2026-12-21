import { NextResponse } from "next/server";
import { awardBattlePassXp } from "@/lib/battlepass";

type TransferRequest = {
  username?: string;
  password?: string;
  amount?: number;
  maximumPayout?: number;
  game?: "roulette" | "crash" | "minesweeper" | "plinko" | "uno" | "blackjack" | "slots" | "coinpusher" | "craps" | "battleships" | "whackamole" | "basketball" | "connect4" | "poker" | "pool8" | "codebreaker" | "pachinko" | "scratchcards" | "scam" | "carmatch" | "zip" | "daily" | "estates";
  direction?: "stake" | "payout" | "loss" | "hold" | "return";
};

const bankingApiUrl = process.env.BANKING_API_URL ?? "http://10.151.0.85:3000/api/v1";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: TransferRequest;
  try {
    body = await request.json() as TransferRequest;
  } catch {
    return errorResponse("The transfer request must be valid JSON.", 400);
  }

  const { direction } = body;
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const round2 = (value: number) => Math.round(value * 100) / 100;
  const amount = typeof body.amount === "number" && Number.isFinite(body.amount) ? round2(body.amount) : NaN;
  const rawMaximumPayout = typeof body.maximumPayout === "number" && Number.isFinite(body.maximumPayout) ? round2(body.maximumPayout) : null;
  const maximumPayout = rawMaximumPayout !== null && rawMaximumPayout > 0 ? rawMaximumPayout : null;
  const game = body.game;
  if (!username || !password || !Number.isFinite(amount) || amount <= 0 || !direction) {
    return errorResponse("Username, password, a positive amount, and direction are required.", 400);
  }

  const serviceToken = process.env.BANKING_SERVICE_TOKEN;
  const casinoUsername = process.env.CASINO_USERNAME;
  if (!serviceToken || !casinoUsername) {
    return errorResponse("Banking service credentials are not configured.", 503);
  }

  const credentials = { username, password };

  try {
    if (direction === "stake" || direction === "hold") {
      if (!game) return errorResponse("The game must be identified before placing a bet.", 400);
      const payoutMultipliers = { roulette: 36, crash: 20, minesweeper: 20, plinko: 10, uno: 1.95, blackjack: 2.5, slots: 110, coinpusher: 10, craps: 2, battleships: 2, whackamole: 2.4, basketball: 1.75, connect4: 1.95, poker: 7, pool8: 2, codebreaker: 26, pachinko: 16, scratchcards: 943.5, scam: 10, carmatch: 2.4, zip: 5, daily: 43, estates: 1 };
      const flatWorstCase = amount * payoutMultipliers[game];
      const maximumGamePayout = maximumPayout === null ? flatWorstCase : Math.min(maximumPayout, flatWorstCase);
      const balanceResponse = await fetch(`${bankingApiUrl}/services/${encodeURIComponent(casinoUsername)}`, {
        cache: "no-store",
        headers: { Accept: "application/json", Authorization: `Bearer ${serviceToken}` },
      });
      if (!balanceResponse.ok) return errorResponse("The casino balance could not be verified, so this bet cannot be accepted.", 503);
      const balanceBody = await balanceResponse.json() as { balance?: number | string };
      const casinoBalance = typeof balanceBody.balance === "number" ? balanceBody.balance : Number(balanceBody.balance);
      if (!Number.isFinite(casinoBalance) || casinoBalance + amount < maximumGamePayout) {
        return errorResponse("The casino cannot currently cover the maximum payout for this bet.", 409);
      }
    }
    const transactionTypes = { stake: "hold", payout: "win", loss: "loss", hold: "hold", return: "return" } as const;
    const response = await fetch(`${bankingApiUrl}/services/transaction`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...credentials, serviceToken, amount, type: transactionTypes[direction] }),
      cache: "no-store",
    });

    if (!response.ok) {
      const details = await response.text();
      if (response.status === 401) {
        return errorResponse("The connected banking account credentials were rejected. Disconnect and reconnect with the correct password.", 401);
      }
      return errorResponse(details || `Banking transfer failed with status ${response.status}.`, response.status >= 500 ? 502 : response.status);
    }

    // The Alces Pass earns season XP from every bet placed (games stake via the "hold"
    // direction, which carries the game id). Best effort: a pass failure never fails the
    // banking transfer it rides on.
    if ((direction === "stake" || direction === "hold") && game) {
      try {
        awardBattlePassXp(username, amount);
      } catch {
        /* XP tracking must never block a settled bet */
      }
    }
    return new Response(null, { status: 204 });
  } catch {
    return errorResponse("The banking service could not be reached.", 502);
  }
}
