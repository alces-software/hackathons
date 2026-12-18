// Theming: three full skins for the same 24-day machine.
//
// - christmas: the default in December 1st–25th (or ?mode=Christmas) — elves, trees, blizzards.
// - alces: ?mode=Alces — the Lodge Christmas: moose elves keep HPC clusters from exploding.
// - coal: ?mode=Coal or outside the festive window — Gilded-Age coal mining, no elves, and
//   blizzards become earthquakes.
//
// Mechanics never change with the theme: only nouns, hazards, weather names, satire and icons.

export type ThemeId = "christmas" | "alces" | "coal";

export type Theme = {
  id: ThemeId;
  workerSingular: string;
  workerPlural: string;
  workerCaps: string; // sentence-start form, e.g. "Elves"
  workerIcon: string; // the little avatar for header chips
  crewName: string; // what a player's business is called in copy
  grounds: [{ name: string; icon: string; blurb: string }, { name: string; icon: string; blurb: string }, { name: string; icon: string; blurb: string }];
  weather: { clear: { label: string; icon: string; note: string }; blast: { label: string; icon: string; note: string } };
  hazardNoun: string; // what kills the top-ground crew ("blizzard" / "earthquake")
  haulNoun: string; // what's carried back ("trees" / "nodes" / "tons of coal")
  haulSingular: string;
  haulIcon: string;
  topGround: string; // the mountain's themed name for fluff
  bonusName: string; // end of season payment event
  taxmanName: string;
  marketName: string;
  hazards: { deathLine: string; blastMidLine: string; clearMidLine: string; clearTopLine: string };
  resultsTitle: string;
  resultsSub: string;
  winnerLine: (name: string, cash: string) => string;
  joeWinsLine: string;
  landingTagline: string;
  weatherReport: { clear: string; blast: string };
  achievementNames: Record<string, string>;
};

const ACHIEVEMENTS_DEFAULT: Record<string, string> = {
  elf_annihilator: "Elf Annihilator",
  disposable_workers: "Disposable Workers",
  scaling_upwards: "Scaling Upwards",
  true_tax_evader: "True Tax Evader",
  trees_500: "500 Christmas Trees",
  class_war_bourgeoisie: "Turns Out Class War Prioritises The Bourgeoisie",
  nothing_but_chains: "Nothing Left To Lose But Our Chains",
  bankruptcy: "Bankruptcy",
};

export const CHRISTMAS: Theme = {
  id: "christmas",
  workerSingular: "elf",
  workerPlural: "elves",
  workerCaps: "Elves",
  workerIcon: "🧝",
  crewName: "crew",
  grounds: [
    { name: "The Woods", icon: "🌲", blurb: "Safe as houses, rain or snow." },
    { name: "The Forest", icon: "🌳", blurb: "A blizzard wipes the day's pay." },
    { name: "The Mountain", icon: "🏔️", blurb: "A blizzard kills every climber." },
  ],
  weather: {
    clear: { label: "Clear skies", icon: "☀️", note: "Full pay everywhere." },
    blast: { label: "Blizzard!", icon: "❄️", note: "The woods still pay. The forest pays nothing today." },
  },
  hazardNoun: "blizzard",
  haulNoun: "Christmas trees",
  haulSingular: "tree",
  haulIcon: "🎄",
  topGround: "the mountain",
  bonusName: "the Christmas bonus",
  taxmanName: "The Taxman",
  marketName: "Elves for hire",
  hazards: {
    deathLine: "lost in the whiteout",
    blastMidLine: "empty-handed — the saws froze",
    clearMidLine: "every elf hauls two fat spruces",
    clearTopLine: "every elf hauls a whole tree",
  },
  resultsTitle: "Santa is a capitalist 🎅💼",
  resultsSub: "The books close after 24 days. Cash is the only score that ever counted.",
  winnerLine: (name, cash) => `Winner: ${name} — ${cash} of other families' joy.`,
  joeWinsLine: "Random Joe Incorporated wins by doing absolutely nothing. Let that one sink in.",
  landingTagline: "Twenty-four days. Twelve elves. Three grounds, one taxman, and a workforce with a long memory. Send crews, court the blizzard, and finish the season richer than everyone else — the elves themselves were never the point.",
  weatherReport: {
    clear: "Full pay everywhere. The mountain is open business — enjoy it while it lasts.",
    blast: "The woods still pay. The forest pays nothing today. Whatever crew was sent up the mountain…",
  },
  achievementNames: ACHIEVEMENTS_DEFAULT,
};

export const ALCES: Theme = {
  ...CHRISTMAS,
  id: "alces",
  workerSingular: "moose elf",
  workerPlural: "moose elves",
  workerCaps: "Moose elves",
  workerIcon: "🐂",
  grounds: [
    { name: "Small Jobs", icon: "🖥️", blurb: "Plods along in any weather." },
    { name: "Medium Jobs", icon: "📊", blurb: "An overheat fails the run, every time." },
    { name: "Large Jobs", icon: "🧨", blurb: "One overheat and the cluster explodes." },
  ],
  weather: {
    clear: { label: "Normal", icon: "✅", note: "Every queue runs at full pay." },
    blast: { label: "Overheat!", icon: "🔥", note: "Small jobs keep running. Medium jobs fail today." },
  },
  hazards: {
    deathLine: "caught in the explosion",
    blastMidLine: "the run failed — nothing to ship today",
    clearMidLine: "every moose elf ships the batch",
    clearTopLine: "every moose elf lands the whole job",
  },
  hazardNoun: "overheat",
  haulNoun: "completed jobs",
  haulSingular: "job",
  haulIcon: "🟩",
  topGround: "the large-job queue",
  bonusName: "the holiday bonus",
  marketName: "Moose elves for hire",
  resultsTitle: "Uptime is a capitalist plot 🐂💼",
  resultsSub: "The books close after 24 days. Cash is the only metric that ever counted.",
  winnerLine: (name, cash) => `Winner: ${name} — ${cash} of shareholder value.`,
  joeWinsLine: "Random Joe Incorporated beat every HPC engineer by shipping zero code. Let that one sink in.",
  weatherReport: {
    clear: "Everything hums. Large jobs pay like a dream — this is exactly how data centres die.",
    blast: "Small jobs keep running. Medium jobs fail today. Whatever crew was waiting on the large jobs queue…",
  },
  achievementNames: {
    ...ACHIEVEMENTS_DEFAULT,
    elf_annihilator: "Moose Annihilator",
    trees_500: "500 Jobs Completed",
  },
};

export const COAL: Theme = {
  id: "coal",
  landingTagline: "Twenty-four days. Twelve hands. Three workings, one revenue man, and a payroll that never learns. Load the carts, court the quake, and end the season richer than everyone else — the hands themselves were never the point.",
  workerSingular: "hand",
  workerPlural: "hands",
  workerCaps: "Hands",
  workerIcon: "⛏️",
  crewName: "crew",
  grounds: [
    { name: "The Outcrop", icon: "⛏️", blurb: "Safe if slow, in any weather." },
    { name: "The Deep Seam", icon: "🪨", blurb: "An earthquake buries the day's wage." },
    { name: "The Main Shaft", icon: "🏚️", blurb: "An earthquake takes every hand below." },
  ],
  weather: {
    clear: { label: "Fair morning", icon: "☀️", note: "Full wages everywhere." },
    blast: { label: "Earthquake!", icon: "🌍", note: "The outcrop still pays. The deep seam pays nothing today." },
  },
  hazards: {
    deathLine: "buried in the collapse",
    blastMidLine: "the seam collapsed — nothing out today",
    clearMidLine: "every hand loads two sleds",
    clearTopLine: "every hand brings up a full cart",
  },
  hazardNoun: "earthquake",
  haulNoun: "tons of coal",
  haulSingular: "ton",
  haulIcon: "⚫",
  topGround: "the main shaft",
  bonusName: "the year-end envelope",
  taxmanName: "The Revenue Man",
  marketName: "Hands for hire",
  resultsTitle: "The Gilded Age was never gilded for you 🎩💼",
  resultsSub: "The books close after 24 days. Cash is the only ledger that ever counted.",
  winnerLine: (name, cash) => `Winner: ${name} — ${cash} of somebody else's black lung.`,
  joeWinsLine: "Random Joe Incorporated out-earns every company man by sending no one underground. Let that one sink in.",
  weatherReport: {
    clear: "Full wages everywhere. The main shaft pays like a dream — while the ground holds.",
    blast: "The outcrop still pays. The deep seam pays nothing today. Whatever crew went down the main shaft…",
  },
  achievementNames: {
    ...ACHIEVEMENTS_DEFAULT,
    elf_annihilator: "No Hands Left",
    trees_500: "500 Tons Of Coal",
  },
};

export const THEMES: Record<ThemeId, Theme> = { christmas: CHRISTMAS, alces: ALCES, coal: COAL };

// December 1st–25th is Christmas country; the rest of the year belongs to the coal barons.
export function seasonDefault(now = new Date()): ThemeId {
  if (now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 25) return "christmas";
  return "coal";
}

// An explicit mode wins; otherwise the caller's fallback (usually the season default).
export function useThemeFromMode(mode: string | null | undefined, fallback: ThemeId = seasonDefault()): Theme {
  const lowered = mode?.toLowerCase();
  const id: ThemeId | null =
    lowered === "alces" ? "alces" : lowered === "coal" ? "coal" : lowered === "christmas" ? "christmas" : null;
  return THEMES[id ?? fallback];
}
