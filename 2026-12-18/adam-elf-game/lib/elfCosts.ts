// The tuning constants, dependency-free so both the engine and the browser hold them. Every
// client panel prices from here — the engine was rebalanced and a hardcoded $25 in a panel
// let crews sign elves at a price the till refused; one source, everywhere.
export const WOOD_PAY = 10;
export const FOREST_PAY = 20;
export const MOUNTAIN_PAY = 50;

export const HIRE_COST = 75; // per elf at the market
export const TICKET_COST = 5;
export const MAX_TICKETS = 5; // per crew

export const LOTTO_LOWER_POT_BASE = 300;
export const LOTTO_MATCH1_PAY = 15;
export const LOTTO_MATCH2_PAY = 50;
export const LOTTO_JACKPOT_START = 500;
export const LOTTO_JACKPOT_STEP = 250;
export const LOTTO_JACKPOT_MAX = 1000;

export const BONUS_GIVE_COST = 100; // per living elf
export const BONUS_ROB_PER_ELF = 250; // per living elf, only on a denied bonus
export const BONUS_THEFT_FACES = [5, 3, 1]; // by breaks granted: none / one / both

export const TAX_PAY_RATES = [0.1, 0.2];
export const TAX_FINE_RATES = { firstCatch: 0.25, cleanSecond: 0.4, repeatSecond: 0.6 };
