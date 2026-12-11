// Pure scam-or-not maths: no DOM here, so whether a pitch "pays up" can be
// Monte-Carlo tested in Node exactly like lib/arcade.ts. The stake buys one
// pitch from the inbox. Take a deal and two dice decide your fate — is the
// pitch genuine, and does the counterparty actually pay. Walk away and the
// inbox still skims an "anti-fraud protection fee": in this casino even
// refusing is a bet.

import { browserRng, round2, type Rng } from "./arcade.ts";

// Re-export the shared helpers so pages can pull everything from one module.
export { browserRng, round2 };

// --- Catalogue -------------------------------------------------------------

export type ScamTemplate = {
  /** Unique template id, used by tests and the inbox history. */
  id: string;
  /** Sender display name shown in the inbox. */
  sender: string;
  /** Sender address shown next to the name. */
  from: string;
  /** Message subject line. */
  subject: string;
  /** Body copy; {{amount}}, {{payout}} and {{deadline}} are replaced with figures. */
  body: string;
  /** Call-to-action button label. */
  cta: string;
  /** The multiple the pitch promises on your stake, paid on top of your stake. */
  promiseMultiple: number;
  /** Chance the pitch is genuine (a real counterparty really received your money). */
  genuineRate: number;
  /** Chance a genuine counterparty actually pays, independent of the pitch itself. */
  paysRate: number;
  /** Tier label used for styling the inbox card. */
  tier: "hot" | "exclusive" | "wild";
};

export const SCAM_TEMPLATES: ScamTemplate[] = [
  {
    id: "moose-doubler",
    sender: "Moose Bucks Doubler",
    from: "double@moosedoubler.example",
    subject: "DOUBLE your moose bucks in 1 hour",
    body:
      "Hi investor!\n\nI run a private moose-buck doubling service. Send {{amount}} and I return {{payout}} within the hour. I have doubled my last 47 customers. Reply before {{deadline}} or the offer moves to someone else.\n\nRegards,\nThe Doubler",
    cta: "Take the deal",
    promiseMultiple: 2,
    genuineRate: 0.66,
    paysRate: 0.85,
    tier: "hot",
  },
  {
    id: "trippler-prince",
    sender: "Prince Borealis",
    from: "prince.borealis@royal-escrow.example",
    subject: "TRIPPLE your money — royal escrow, no risk",
    body:
      "Dear friend,\n\nI am a prince with a frozen fortune of 4.2 million moose bucks. Wire {{amount}} to release the escrow and I shall return {{payout}}. My lawyers confirm it is completely safe. Act before {{deadline}}.\n\nYours in confidence,\nH.R.H. Borealis",
    cta: "Wire the funds",
    promiseMultiple: 3,
    genuineRate: 0.46,
    paysRate: 0.75,
    tier: "exclusive",
  },
  {
    id: "antler-coin",
    sender: "AntlerCoin Official",
    from: "presales@antlercoin.example",
    subject: "$ANLTR presale — 5x at launch, 12 hours left",
    body:
      "gm anon,\n\nAntlerCoin is the first moose-backed L1. Presale wallets receive {{payout}} on {{amount}} at launch. Doxed team (a moose). Audited by nobody you know. 12 hours left. wagmi.\n\n— Team Antler",
    cta: "Buy the presale",
    promiseMultiple: 5,
    genuineRate: 0.35,
    paysRate: 0.45,
    tier: "wild",
  },
  {
    id: "legit-lookalike",
    sender: "Copperleaf Capital LLC",
    from: "deals@copperleafcapital.example",
    subject: "Invitation: matched stake programme",
    body:
      "Hello,\n\nYou have been selected for our matched-stake programme. Deposit {{amount}} and we credit {{payout}} after a short verification period. This message was screened by our compliance team. Offer expires {{deadline}}.\n\n— Copperleaf Capital",
    cta: "Accept the match",
    promiseMultiple: 2,
    genuineRate: 0.72,
    paysRate: 0.8,
    tier: "hot",
  },
  {
    id: "moose-fund",
    sender: "Northern Herd Fund",
    from: "ir@northernherd.example",
    subject: "Guaranteed 4x — moose pasture arbitrage",
    body:
      "Dear accredited investor,\n\nOur pasture arbitrage desk returns a guaranteed {{payout}} on {{amount}} every cycle. Minimum term: one coffee. Withdraw anytime, honestly. Slots close at {{deadline}}.\n\nInvestor relations",
    cta: "Reserve a slot",
    promiseMultiple: 4,
    genuineRate: 0.33,
    paysRate: 0.7,
    tier: "exclusive",
  },
  {
    id: "moonshot",
    sender: "MooseMoon Signals",
    from: "vip@moosemoon.example",
    subject: "10x signal — shared with only 10 people",
    body:
      "Hey,\n\nVIP signal group here. I am sharing this 10x play with only my closest 999 followers. Put in {{amount}}, walk out with {{payout}}. My last signal did 80x (screenshot attached, trust me). Closes {{deadline}}.\n\nStay moony,\nMooseMoon",
    cta: "Join the signal",
    promiseMultiple: 10,
    genuineRate: 0.12,
    paysRate: 0.68,
    tier: "wild",
  },
  {
    id: "herdup-mlm",
    sender: "HerdUp Global",
    from: "growth@herdup.example",
    subject: "EARN 3x monthly — the antler network is expanding",
    body:
      "Hey go-getter,\n\nHerdUp Global is recruiting founding members in your region. Invest {{amount}} in starter inventory and our proven downline engine turns it into {{payout}} before the next full moon. Top earners: any moose. Act before {{deadline}}.\n\nTo your success,\nRegional Growth Moose",
    cta: "Join the herd",
    promiseMultiple: 3,
    genuineRate: 0.58,
    paysRate: 0.62,
    tier: "exclusive",
  },
  {
    id: "family-emergency",
    sender: "Cousin Barry",
    from: "barry.the.moose@webmail.example",
    subject: "URGENT!! stuck at border, need help (dont tell mom)",
    body:
      "Hey it's Barry!! Your favourite cousin. I am stuck at the northern border and the fines are {{amount}}. If you send it I swear on the herd I will pay you back {{payout}} with interest when I get home. Please keep this between us. I have to go, an officer is coming.\n\npls hurry,\nBarry",
    cta: "Bail out Barry",
    promiseMultiple: 2,
    genuineRate: 0.66,
    paysRate: 0.73,
    tier: "hot",
  },
  {
    id: "lottery-windfall",
    sender: "Northern Herd Lottery Commission",
    from: "wins@northernherdlottery.example",
    subject: "CONGRATULATIONS your ticket won — claim within 24 hours",
    body:
      "OFFICIAL NOTICE.\n\nYour antler-shaped ticket number 04-77-2 has won a prize of {{payout}}. To release the funds, simply transfer the modest processing amount of {{amount}}. This is standard procedure. Claim before {{deadline}} or the prize rolls over to another lucky ticket holder.\n\nSincerely,\nThe Commission (official seal attached)",
    cta: "Pay the claim fee",
    promiseMultiple: 4,
    genuineRate: 0.38,
    paysRate: 0.68,
    tier: "wild",
  },
  {
    id: "ape-club-nft",
    sender: "Antler Ape Club",
    from: "mint@antlerapeclub.example",
    subject: "Genesis moose JPEGs — 6x floor in 48h",
    body:
      "wagmi alert.\n\nThe Antler Ape Club genesis mint is live. One moose JPEG, hand-drawn by someone's nephew. Historically floors do {{payout}} on {{amount}} within two days. Utility: bragging. Roadmap: a doodle. This is financial advice.\n\n— AAC core team",
    cta: "Mint your ape",
    promiseMultiple: 6,
    genuineRate: 0.26,
    paysRate: 0.6,
    tier: "wild",
  },
  {
    id: "crown-recovery",
    sender: "Crown Recovery Bureau",
    from: "claims@crownrecovery.example",
    subject: "We can recover what you lost — plus 3x compensation",
    body:
      "Good news,\n\nOur bureau has traced the funds you lost last month (all of them, probably). Pay the release fee of {{amount}} and the recovered sum plus triple compensation — {{payout}} — lands in your account within days. We have helped 12,345 antelopes. Deadline: {{deadline}}.\n\nYours in justice,\nBureau of Fund Recovery",
    cta: "File the claim",
    promiseMultiple: 3,
    genuineRate: 0.44,
    paysRate: 0.64,
    tier: "exclusive",
  },
  {
    id: "moosetrade-escrow",
    sender: "MooseTrade Escrow",
    from: "verify@moosetrade.example",
    subject: "Buyer wants your listing — release to verified escrow",
    body:
      "Seller notice,\n\nA verified buyer with 4.9 stars wants your listing immediately. Activate MooseTrade Escrow with a holding deposit of {{amount}} and receive {{payout}} — our premium buyer programme pays double your asking price — once tracking confirms. Reservation expires {{deadline}}.\n\n— MooseTrade Trust & Safety",
    cta: "Ship via escrow",
    promiseMultiple: 2,
    genuineRate: 0.7,
    paysRate: 0.78,
    tier: "hot",
  },
  {
    id: "lady-longmoor",
    sender: "Lady Marjorie of Longmoor",
    from: "marjorie@longmoorvalley.example",
    subject: "My dearest — the estate is settled, and I have chosen you",
    body:
      "Dearest heart,\n\nYou do not know me yet, but you will. I am Lady Marjorie, recently widowed and terribly alone in a draughty valley. My late husband's trustees will release {{payout}} to whoever advances the court fee of {{amount}}. I would do it myself but the lawyers do not trust a moose of feeling. I sail to meet you at {{deadline}}.\n\nEternally yours,\nLady M",
    cta: "Declare your love",
    promiseMultiple: 2,
    genuineRate: 0.7,
    paysRate: 0.78,
    tier: "exclusive",
  },
  {
    id: "antlerguard",
    sender: "AntlerGuard Security Center",
    from: "warnings@antlerguard.example",
    subject: "WARNING: 47 viruses and 3 moose detected on your device",
    body:
      "ALERT.\n\nOur remote scan (which we ran, without asking) detected 47 viruses and 3 moose loose in your system. Certified technicians are standing by to purge. Authorise the one-time fee of {{amount}} and your device returns to factory health — worth {{payout}} in productivity alone, our engineers agree. Do not turn off your computer. Sweep window closes {{deadline}}.\n\n— AntlerGuard Tier 3 (Kevin)",
    cta: "Purge the viruses",
    promiseMultiple: 2,
    genuineRate: 0.75,
    paysRate: 0.74,
    tier: "hot",
  },
  {
    id: "meadow-relief",
    sender: "Moose Meadow Relief Fund",
    from: "hope@meadowrelief.example",
    subject: "Every gift matched ×2 — the meadow needs you tonight",
    body:
      "Friend,\n\nThe fires are moving through the northern meadow and the herd is displaced. A discreet benefactor is matching every donation — give {{amount}} and {{payout}} reaches the trough. Every cent is (probably) disbursed where it (mostly) matters. The match expires {{deadline}}.\n\nWith hope,\nMeadow Relief",
    cta: "Give to the herd",
    promiseMultiple: 2,
    genuineRate: 0.68,
    paysRate: 0.72,
    tier: "hot",
  },
  {
    id: "antler-staffing",
    sender: "Antler Staffing Solutions",
    from: "careers@antlerstaffing.example",
    subject: "You're hired! Remote herd-data analyst — 3x weekly take-home",
    body:
      "Congratulations — selected!\n\nBased on your online profile you have been chosen for our remote herd-data analyst role. Weekly take-home averages {{payout}} on a fully refundable equipment deposit of {{amount}}. No experience required. The laptop ships after deposit clears. Contracts close {{deadline}}.\n\nWarm regards,\nThe Talent Team",
    cta: "Start Monday",
    promiseMultiple: 3,
    genuineRate: 0.5,
    paysRate: 0.71,
    tier: "exclusive",
  },
  {
    id: "colonel-estate",
    sender: "Solicitors of the Late Colonel",
    from: "estates@longmoorchambers.example",
    subject: "URGENT NOTICE: an inheritance awaits your (paperwork) claim",
    body:
      "To the legal heir, or failing that, you:\n\nOur late client, Colonel B. Moose, left an estate of {{payout}} and no surviving antlered relatives — except, by a clerical miracle, you. Court and stamp fees total {{amount}}, fully refundable on payout. The registry closes {{deadline}}, after which unclaimed estates revert to the Crown.\n\nSincerely,\nLongmoor Chambers",
    cta: "Claim the estate",
    promiseMultiple: 5,
    genuineRate: 0.32,
    paysRate: 0.55,
    tier: "exclusive",
  },
  {
    id: "grazing-grant",
    sender: "Federal Grazing Grant Office",
    from: "grants@federalgrazing.example",
    subject: "You qualify: 3x pastoral grant — unclaimed funds release window",
    body:
      "NOTICE OF QUALIFICATION.\n\nThe Federal Grazing Grant Office has determined that you qualify for an unclaimed pastoral grant. Release of {{payout}} requires only the administrative processing fee of {{amount}}. Grants unclaimed by {{deadline}} are reallocated to other eligible moose, which would be sad for you and great for them.\n\n— Office of Grants (federal seal, printed)",
    cta: "Process my grant",
    promiseMultiple: 3,
    genuineRate: 0.46,
    paysRate: 0.66,
    tier: "hot",
  },
  {
    id: "trough-insider",
    sender: "The Trough Room Insider",
    from: "whispers@troughroom.example",
    subject: "(leak) the wheel at table 9 runs cold on black — I can prove it",
    body:
      "Psst.\n\nMy cousin works the floor and swears the wheel at table 9 runs cold on black. I am letting you in because I need volume. Stake {{amount}} and, with the leak, you walk out with {{payout}} before the pit boss wises up. I only share this before {{deadline}}.\n\nBurn this message,\nThe Insider",
    cta: "Bet the leak",
    promiseMultiple: 4,
    genuineRate: 0.34,
    paysRate: 0.62,
    tier: "wild",
  },
  {
    id: "moose-mindset",
    sender: "Moose Mindset Masterclass",
    from: "ascension@moosemindset.example",
    subject: "He turned 1 into 3. You can too (webinar inside)",
    body:
      "Hi future earner,\n\nSix months ago I staked {{amount}} on nothing but self-belief and my proprietary Antler Framework. Today that belief is worth {{payout}} and a lakefront trough. Enrol before {{deadline}} and receive the complete blueprint (it is one slide).\n\nAscend,\nChad Moose",
    cta: "Unlock the framework",
    promiseMultiple: 3,
    genuineRate: 0.55,
    paysRate: 0.6,
    tier: "exclusive",
  },
  {
    id: "safe-moose-vault",
    sender: "Northern Bank Security Team",
    from: "fraud.desk@northernbank.example",
    subject: "ACTION REQUIRED: your account is compromised — move funds to your Safe Moose Vault",
    body:
      "URGENT SECURITY NOTICE.\n\nOur systems detected unusual activity on your account. A specialist will guide you: transfer {{amount}} to your linked Safe Moose Vault and we return {{payout}} with a fraud-prevention credit, once the balance verifies clean. The vault closes {{deadline}} — after that, the attackers win.\n\nStay safe,\nThe Security Team (badge 0415)",
    cta: "Secure my vault",
    promiseMultiple: 2,
    genuineRate: 0.72,
    paysRate: 0.78,
    tier: "hot",
  },
  {
    id: "sergeant-sweetfluff",
    sender: "Sergeant Sweetfluff",
    from: "sgt.sweetfluff@deployment.example",
    subject: "My darling stranger — I am deployed and I trust you completely",
    body:
      "Dearest one,\n\nI found your profile through the military pen-pal registry (do not look it up). I am deployed to a distant valley and cannot access my footlocker of savings. Release it with the courier fee of {{amount}} and it arrives as {{payout}} — I would send it myself, but the outpost accepts cheques only. My leave begins {{deadline}}.\n\nYours from afar,\nSgt. Sweetfluff",
    cta: "Release the footlocker",
    promiseMultiple: 2,
    genuineRate: 0.7,
    paysRate: 0.75,
    tier: "exclusive",
  },
  {
    id: "antler-domain",
    sender: "Hoofprint Registry Services",
    from: "renewals@hoofprintregistry.example",
    subject: "FINAL NOTICE: hoofprint.directory expires today (a premium buyer is waiting)",
    body:
      "FINAL NOTICE.\n\nYour listing hoofprint.directory expires at {{deadline}}. Renewal costs {{amount}} — or skip the paperwork: a verified collector has offered {{payout}} for the listing and we can transfer it on your behalf today. After expiry the name returns to the wild and the collector walks.\n\n— Registry Services (not affiliated with any registry)",
    cta: "Release the listing",
    promiseMultiple: 2,
    genuineRate: 0.7,
    paysRate: 0.76,
    tier: "hot",
  },
  {
    id: "customs-hold",
    sender: "Customs Office — Northern Pass",
    from: "holds@northernpass.example",
    subject: "Your parcel is HELD — one signature, and a compensation payout is pending",
    body:
      "PARCEL NOTICE 77-C.\n\nYour parcel (declared contents: premium truffles) is held at the northern pass. Release requires the handling amount of {{amount}}. Additionally, the prior sender overpaid, so this office owes you {{payout}} in release compensation under statute 12(a). Cleared parcels ship by {{deadline}}; unpaid parcels are devoured by the inspection herd.\n\n— Inspector of Parcels",
    cta: "Release the parcel",
    promiseMultiple: 2,
    genuineRate: 0.73,
    paysRate: 0.77,
    tier: "hot",
  },
  {
    id: "calf-adoption",
    sender: "Pureline Antler Calves",
    from: "adoptions@purelinecalves.example",
    subject: "2 calves left — pedigree papers, 3x resale before spring",
    body:
      "Hello,\n\nThe spring litter has sold out. Two calves remain, papers included. Adoption support of {{amount}} today, and every buyer resells before spring at roughly {{payout}} — we have never been wrong (according to the brochure). The barn doors close {{deadline}}.\n\n— Pureline Barn & Registry",
    cta: "Reserve a calf",
    promiseMultiple: 3,
    genuineRate: 0.53,
    paysRate: 0.7,
    tier: "exclusive",
  },
  {
    id: "daily-trough",
    sender: "DailyTrough Staking Pool",
    from: "compound@dailytrough.example",
    subject: "1% EVERY DAY. compounding. forever. (yes really)",
    body:
      "gm.\n\nDailyTrough pays 1% every single day, compounded, withdrawable by {{deadline}}. Stake {{amount}} into the seasonal trough; members report total returns of {{payout}} after the winter cycle. There is no risk, because the pool is (deep breath) extremely liquid.\n\n— DailyTrough treasury (doxxed: a wallet)",
    cta: "Stake the trough",
    promiseMultiple: 4,
    genuineRate: 0.33,
    paysRate: 0.72,
    tier: "exclusive",
  },
  {
    id: "referral-doubler",
    sender: "Herd2x Referral Engine",
    from: "team@herd2x.example",
    subject: "You + 3 friends = 2x unlocked (your spot is pre-reserved)",
    body:
      "Hi,\n\nYour position in the Herd2x circle is pre-reserved but LOCKED. Send {{amount}} to activate, recruit three fellow moose, and the circle pays every member {{payout}} — the maths works because the herd is infinite and so is the trust. The circle closes {{deadline}}.\n\n— The Circle (level 7)",
    cta: "Activate my spot",
    promiseMultiple: 2,
    genuineRate: 0.71,
    paysRate: 0.73,
    tier: "hot",
  },
  {
    id: "bull-giveaway",
    sender: "THE BULL (official, verified moose)",
    from: "giveaways@thebull.example",
    subject: "GIVEAWAY: I am doubling 100 wallets today ONLY",
    body:
      "IT IS ME. THE BULL.\n\nTo celebrate my fourth antler, I am doubling wallets for ONE hour. Send {{amount}} to the official address and receive {{payout}} back, plus eternal respect. Early participants historically receive more. The window slams shut {{deadline}}.\n\n— THE BULL (this is the real one, obviously)",
    cta: "Enter the giveaway",
    promiseMultiple: 5,
    genuineRate: 0.24,
    paysRate: 0.75,
    tier: "wild",
  },
  {
    id: "truffle-invoice",
    sender: "Northern Deli Supply Co.",
    from: "billing@northerndeli.example",
    subject: "Overdue invoice #8841 — final reminder before the accounts review",
    body:
      "Dear valued account holder,\n\nInvoice #8841 (truffle oil, 40 units) remains outstanding at {{amount}}. Our records show an overpayment credit of {{payout}} attached to your account, refundable the moment the balance is settled. Accounts review is scheduled for {{deadline}}.\n\n— Accounts Receivable, Room 3",
    cta: "Settle invoice 8841",
    promiseMultiple: 2,
    genuineRate: 0.73,
    paysRate: 0.78,
    tier: "hot",
  },
  {
    id: "antlercloud-mining",
    sender: "AntlerCloud Mining",
    from: "rigs@antlercloud.example",
    subject: "Rent a rack tonight — daily ANLTR straight to your trough",
    body:
      "hey.\n\nAntlerCloud racks are live in the cold north (free cooling). Rent with {{amount}} and the rig hashes out {{payout}} over the season, paid daily into your trough. Uptime: 99.4% (the other 0.6% is a moose). Capacity lock: {{deadline}}.\n\n— AntlerCloud ops",
    cta: "Rent the rack",
    promiseMultiple: 3,
    genuineRate: 0.37,
    paysRate: 0.7,
    tier: "wild",
  },
  {
    id: "odds-locksmith",
    sender: "Locksmith of Odds",
    from: "locks@oddslocksmith.example",
    subject: "Tonight's LOCK (sent to 12 members only) — 3x stake return",
    body:
      "Listen carefully.\n\nTonight's fixture is a mathematical lock — see the algorithm, see the truth. Stake {{amount}} through my link and the lock returns {{payout}}. My record: an 87% win rate (the win rate is counted differently). The lock voids at {{deadline}}.\n\n— The Locksmith",
    cta: "Place the lock",
    promiseMultiple: 3,
    genuineRate: 0.45,
    paysRate: 0.63,
    tier: "wild",
  },
  {
    id: "lodge-timeshare",
    sender: "Lake Trough Lodge Weeks",
    from: "weeks@laketrough.example",
    subject: "Own a week at Lake Trough — resale value 2x by summer",
    body:
      "Hello neighbour,\n\nWeek 31 (the best week) is available at Lake Trough Lodge. Secure your week with {{amount}} today; comparable weeks resell by summer for {{payout}}. Maintenance is handled by volunteers (the volunteer roster is you). Ownership papers print {{deadline}}.\n\n— Lake Trough management",
    cta: "Buy week 31",
    promiseMultiple: 2,
    genuineRate: 0.66,
    paysRate: 0.7,
    tier: "exclusive",
  },
  {
    id: "exchange-window",
    sender: "The Exchange Window",
    from: "window@exchangewindow.example",
    subject: "Official rate is 1:1. My window is 1:3. Tonight only.",
    body:
      "Psst — come close.\n\nThe official counter trades at 1:1 and taxes you for the pleasure. My window turns {{amount}} into {{payout}} — no tax, no questions, one handshake. The window operates until {{deadline}}, then the shutter comes down.\n\n— The Window (bring your own handshake)",
    cta: "Use the window",
    promiseMultiple: 3,
    genuineRate: 0.5,
    paysRate: 0.64,
    tier: "exclusive",
  },
  {
    id: "hoofprint-verify",
    sender: "TroughMatch Verification",
    from: "verify@troughmatch.example",
    subject: "3 moose liked you — verify your profile to read the messages",
    body:
      "You have 3 likes.\n\nThree verified moose have liked your profile, but unverified accounts cannot read messages. Verify for {{amount}} and unlock the messages plus a first-date fund of {{payout}} (partnership promotion, strictly limited). Badges expire {{deadline}}.\n\n— TroughMatch team",
    cta: "Verify my profile",
    promiseMultiple: 2,
    genuineRate: 0.76,
    paysRate: 0.75,
    tier: "hot",
  },
  {
    id: "credit-meadow",
    sender: "Meadow Credit Repair",
    from: "relief@meadowcredit.example",
    subject: "Your debts qualify for immediate erasure (plus fresh credit x2)",
    body:
      "Good news,\n\nYour file qualifies for the meadow programme: every listed debt is erased, and qualifying members receive fresh credit totalling {{payout}} after the activation contribution of {{amount}}. Erasure orders are filed {{deadline}}, after which the meadow closes for the season.\n\n— Meadow Relief (not a charity, a programme)",
    cta: "Erase my debts",
    promiseMultiple: 2,
    genuineRate: 0.67,
    paysRate: 0.69,
    tier: "hot",
  },
  {
    id: "rebate-office",
    sender: "Provincial Revenue Office",
    from: "refunds@provincialrevenue.example",
    subject: "A rebate of 3x is ready — one processing step remains",
    body:
      "OFFICIAL REVENUE NOTICE.\n\nOur annual reconciliation identified an uncashed rebate in your name. Total value: {{payout}}, available on payment of the processing amount of {{amount}} (refundable from the rebate itself, in theory). Unclaimed rebates absorb into the general fund at {{deadline}}.\n\n— Revenue Office, Desk 9",
    cta: "Process my rebate",
    promiseMultiple: 3,
    genuineRate: 0.47,
    paysRate: 0.67,
    tier: "hot",
  },
  {
    id: "package-forwarder",
    sender: "Meadow Courier Careers",
    from: "hiring@meadowcourier.example",
    subject: "Parcel forwarder role — 2x commission, zero interviews",
    body:
      "You are hired (pending one form).\n\nMeadow Courier needs parcel forwarders in your region. Accept, receive parcels, forward them onward — commission averages {{payout}} weekly on an onboarding balance of {{amount}}. No interviews (we trust you — do not make us regret it). Onboarding closes {{deadline}}.\n\n— HR (one person, named HR)",
    cta: "Start forwarding",
    promiseMultiple: 2,
    genuineRate: 0.68,
    paysRate: 0.73,
    tier: "exclusive",
  },
  {
    id: "warranty-antler",
    sender: "AntlerCare Extended Warranty",
    from: "cover@antlercare.example",
    subject: "LAST DAY: your trough warranty expires tonight — final window",
    body:
      "Dear covered household,\n\nRecords show your trough warranty lapses tonight. The final AntlerCare window offers the complete plan for {{amount}} — including the historical goodwill payout of {{payout}} available to plans renewed at least once (the goodwill fund is real, ask anyone). The window ends {{deadline}}.\n\n— AntlerCare, faithfully automatic",
    cta: "Renew the plan",
    promiseMultiple: 2,
    genuineRate: 0.75,
    paysRate: 0.77,
    tier: "hot",
  },
  {
    id: "meadow-plots",
    sender: "Lake Meadow Land Sales",
    from: "plots@lakemeadow.example",
    subject: "Phase 2 grazing plots — 3x when the highway opens (any month now)",
    body:
      "Ground-floor notice,\n\nPhase 2 of Lake Meadow opens to the public soon — you are seeing it first. Secure a plot with {{amount}} today; when the highway opens (survey pending, optimism high) plots resell at {{payout}}. Phase 1 buyers are very quiet about it, which means it is going well. The pre-sale table folds {{deadline}}.\n\n— Land Sales (bring a shovel)",
    cta: "Mark my plot",
    promiseMultiple: 3,
    genuineRate: 0.46,
    paysRate: 0.64,
    tier: "exclusive",
  },
  {
    id: "policy-accelerator",
    sender: "HerdSure Claims Accelerator",
    from: "accelerate@herdsure.example",
    subject: "Your policy qualifies for early release at 2x value",
    body:
      "Good news, policy holder,\n\nAn audit of HerdSure files found your policy qualifies for early release: {{payout}} instead of waiting out the standard term, requiring only the acceleration fee of {{amount}} (it is a form, really). Acceleration desks close {{deadline}} — after that, standard terms apply (slowly).\n\n— HerdSure Acceleration Desk",
    cta: "Accelerate my policy",
    promiseMultiple: 2,
    genuineRate: 0.7,
    paysRate: 0.72,
    tier: "hot",
  },
];

// --- Rig knobs -------------------------------------------------------------
// Like the arcade cabinets, the honesty problem is not in the dice, it is in
// the settlement layer:

/** "Anti-fraud protection fee" skimmed from any stake you walk away with. */
export const SCAM_WALK_FEE = 0.1;
/** Fee skimmed off a genuine win — "escrow charges", as a fraction of the payout. */
export const SCAM_WINNER_FEE = 0.06;
/** Chance a genuine payment is handled through a currency conversion that clips it. */
export const SCAM_CONVERT_RATE = 0.35;
/** Fraction a conversion quietly loses. */
export const SCAM_CONVERT_LOSS = 0.3;
/** Chance a genuine payment becomes a "compliance review" dispute first. */
export const SCAM_DISPUTE_RATE = 0.5;
/** Chance a frozen payment clears anyway; the rest stay frozen forever. */
export const SCAM_DISPUTE_CLEAR_RATE = 0.92;

/** Chance a genuine payment survives dispute handling and reaches the fee stage. */
export function scamSettleSurvival() {
  return (1 - SCAM_DISPUTE_RATE) + SCAM_DISPUTE_RATE * SCAM_DISPUTE_CLEAR_RATE;
}

// --- Core probability ------------------------------------------------------

/**
 * Expected return fraction of the stake when TAKING a deal, all fees included.
 * The promised multiple is the TOTAL returned ("send 1 and I return 2"), so a
 * paid deal returns stake x multiple, never stake plus multiple — matching
 * the email copy and resolveScamPitch.
 */
export function scamTakeExpectedReturn(template: ScamTemplate) {
  return template.genuineRate * template.paysRate * scamSettleSurvival()
    * template.promiseMultiple * (1 - SCAM_WINNER_FEE) * (1 - SCAM_CONVERT_RATE * SCAM_CONVERT_LOSS);
}

/** Expected return per stake of refusing the deal (the fee always applies). */
export const SCAM_WALK_EXPECTED_RETURN = 1 - SCAM_WALK_FEE;

/** Every template must be house-money overall; used by the test suite. */
export function everyTemplateIsHouseMoney(templates: ScamTemplate[] = SCAM_TEMPLATES) {
  return templates.every((template) => scamTakeExpectedReturn(template) < 1);
}

/** The template's house edge as a percentage for the paytable. */
export function scamHouseEdgePercent(template: ScamTemplate) {
  return round2((1 - scamTakeExpectedReturn(template)) * 100);
}

// --- Round planning --------------------------------------------------------

export const SCAM_MAX_BET = 250;

export type ScamPitch = {
  roundId: number;
  template: ScamTemplate;
  stake: number;
  /** Stake x promiseMultiple, rounded to cents — the figure the email promises. */
  promisedPayout: number;
  /** Countdown shown on the email (theatrical): seconds until "the offer expires". */
  expiresInSeconds: number;
};

/** Outcome of a taken deal, decided by resolveScamPitch. */
export type ScamOutcome =
  | { kind: "fake" }
  | { kind: "ghosted" }
  | { kind: "frozen" }
  | { kind: "paid"; paid: number; converted: boolean; disputed: boolean };

/** Walk-away settlement: what comes back after the protection fee. */
export function walkAwayReturns(stake: number) {
  return round2(stake * (1 - SCAM_WALK_FEE));
}

/** Picks a template uniformly and formats the theatrical countdown figure. */
export function planScamPitch(roundId: number, stake: number, rng: Rng = browserRng): ScamPitch {
  const template = SCAM_TEMPLATES[Math.floor(rng() * SCAM_TEMPLATES.length) % SCAM_TEMPLATES.length];
  const promisedPayout = round2(stake * template.promiseMultiple);
  const expiresInSeconds = 45 + Math.floor(rng() * 70);
  return { roundId, template, stake, promisedPayout, expiresInSeconds };
}

/** Formats a template body with concrete figures. */
export function formatScamBody(template: ScamTemplate, stake: number) {
  const payout = round2(stake * template.promiseMultiple);
  return template.body
    .replace(/\{\{amount\}\}/g, `${stake.toFixed(2)} moose bucks`)
    .replace(/\{\{payout\}\}/g, `${payout.toFixed(2)} moose bucks`)
    .replace(/\{\{deadline\}\}/g, "midnight");
}

/**
 * Decides what happens after buy-in. Dice are rolled in order:
 * 1. Is the pitch genuine? (template.genuineRate — otherwise "fake")
 * 2. Does the counterparty pay? (template.paysRate — otherwise "ghosted")
 * 3. Is the payment frozen by dispute handling? (usually clears, else "frozen")
 * A surviving payment is clipped by the escrow fee and possibly a conversion.
 */
export function resolveScamPitch(pitch: ScamPitch, rng: Rng = browserRng): ScamOutcome {
  const { template, stake } = pitch;
  if (rng() >= template.genuineRate) return { kind: "fake" };
  if (rng() >= template.paysRate) return { kind: "ghosted" };
  const disputed = rng() < SCAM_DISPUTE_RATE;
  if (disputed && rng() >= SCAM_DISPUTE_CLEAR_RATE) return { kind: "frozen" };
  let paid = stake * template.promiseMultiple * (1 - SCAM_WINNER_FEE);
  const converted = rng() < SCAM_CONVERT_RATE;
  if (converted) paid *= 1 - SCAM_CONVERT_LOSS;
  return { kind: "paid", paid: round2(paid), converted, disputed };
}

/**
 * Maximum the casino can ever be asked to pay on a stake — the value the
 * banking route checks against its balance before the hold is accepted.
 * Worst case: the 10x pitch pays without a conversion — the whole promised
 * multiple after the escrow fee is clipped off, with a hair of slack.
 */
export function maximumScamPayout(stake: number) {
  const worst = Math.max(...SCAM_TEMPLATES.map((template) => template.promiseMultiple));
  return round2(stake * worst * (1 - SCAM_WINNER_FEE) + 0.01);
}
