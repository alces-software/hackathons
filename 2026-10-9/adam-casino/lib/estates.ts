// Estates — the casino's property market. Pure and client-safe: the catalog,
// the fixed pricing rules, and the redacted view projector. Anything touching
// node:fs lives in lib/estatesStore.ts; the API route wires banking in.
//
// Economy contract (why this can't kill the balance-driven economy):
//  1. Money is conserved — every purchase moves existing moose bucks, nothing is minted.
//  2. The house sink is BOUNDED. The house sells at base price but guarantees a
//     75% buy-back forever, so the worst-case aggregate drain is 25% of catalog value.
//  3. Player-to-player trades are ZERO-SUM between players — money just moves.
//     The only per-trade leak is a small fixed commission back to the house.
//  4. No passive income, no rent, no yield — there is no faucet to tune or exploit,
//     and ownership stays pure status so prices stay anchored to circulated wealth.

export type EstateId = "cabin" | "maple" | "suite" | "lounge" | "ranch" | "hotel";

export type EstateInfo = {
  id: EstateId;
  name: string;
  icon: string;
  blurb: string;
  basePrice: number; // whole moose bucks — the only price the house ever sets
};

/** The lodge portfolio — six deeds, finite by design so the sink stays bounded. */
export const ESTATES: EstateInfo[] = [
  {
    id: "cabin",
    name: "Cabin 12 at Moose Lake",
    icon: "🛖",
    blurb: "A one-room cabin with a wood stove and a view of the loons. The starter deed.",
    basePrice: 150,
  },
  {
    id: "maple",
    name: "The Maple Stand",
    icon: "🍁",
    blurb: "Forty running taps and a sugar shack. Nobody has ever actually boiled anything here.",
    basePrice: 350,
  },
  {
    id: "suite",
    name: "Lakeside Lodge Suite",
    icon: "🛏️",
    blurb: "Two rooms over the boathouse, first refusal on the good dock chair all summer.",
    basePrice: 700,
  },
  {
    id: "lounge",
    name: "The Velvet Moose Lounge",
    icon: "🦫",
    blurb: "The casino's back room. Your tab gets a brass name plate. Bragging rights included.",
    basePrice: 1200,
  },
  {
    id: "ranch",
    name: "Antler Valley Ranch",
    icon: "🌾",
    blurb: "Eight hundred acres of pasture with one very confident emu already living on it.",
    basePrice: 1800,
  },
  {
    id: "hotel",
    name: "The Grand Alces Hotel",
    icon: "🏨",
    blurb: "The whole lodge, your name on the marquee. The deed everyone at the table can see.",
    basePrice: 2500,
  },
];

/** The house always buys a deed back at this fraction of base price — the bounded sink. */
export const HOUSE_BUY_BACK_RATE = 0.75;

/** Small fixed commission the house keeps on player-to-player trades — the per-trade leak. */
export const TRADE_COMMISSION_RATE = 0.05;

/** Sanity ceiling on asking prices — keeps the market anchored to real balances. */
export const ESTATES_MAX_ASK = 50000;

const estateIds: EstateId[] = ESTATES.map((estate) => estate.id);

export function isEstateId(value: string): value is EstateId {
  return (estateIds as string[]).includes(value);
}

export function estateById(id: EstateId): EstateInfo {
  const estate = ESTATES.find((estate) => estate.id === id);
  if (!estate) throw new Error(`Estate catalog is missing ${id}.`);
  return estate;
}

/** Whole moose bucks the house pays on a guaranteed buy-back. */
export function houseBuyBackPrice(basePrice: number): number {
  return Math.floor(basePrice * HOUSE_BUY_BACK_RATE);
}

/** What the seller keeps after the house takes its commission on a trade (2dp). */
export function sellerProceeds(askPrice: number): number {
  return Math.round(askPrice * (1 - TRADE_COMMISSION_RATE) * 100) / 100;
}

export type EstateView = {
  id: EstateId;
  name: string;
  icon: string;
  blurb: string;
  basePrice: number;
  buyBackPrice: number;
  owner: string | null;
  mine: boolean;
  listedAsk: number | null; // present only when the current owner has listed it
};

/** Redacted market snapshot for one viewer — the only shape the client ever sees. */
export function estatesView(
  owners: Record<string, { username: string; askPrice: number | null }>,
  viewer: string,
): EstateView[] {
  return ESTATES.map((estate) => {
    const record = owners[estate.id];
    const owner = record?.username ?? null;
    return {
      id: estate.id,
      name: estate.name,
      icon: estate.icon,
      blurb: estate.blurb,
      basePrice: estate.basePrice,
      buyBackPrice: houseBuyBackPrice(estate.basePrice),
      owner,
      mine: owner !== null && owner === viewer,
      listedAsk: record?.askPrice ?? null,
    };
  });
}
