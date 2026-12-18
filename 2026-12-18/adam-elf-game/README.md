# The Elf Game — Elf & Timber Ltd.

A 24-day multiplayer capitalist-satire web game. Send your entire elf crew out each day to haul
Christmas trees from the Woods ($10/elf), the Forest ($20/elf) or the Mountain ($50/elf), watch the
daily roll clear-or-blizzard (⅔ / ⅓), and finish the season with more cash than everyone else.
Blizzards zero the forest and kill every climber on the mountain. Surviving elves score nothing.

Two portals share one room:

- **Host tracker** (`/host`) — live leaderboard with rank movement, board event history, elf
  census (active / lost overall), the 24-day event card and the workshop code.
- **Player portal** (`/player`) — allocation board with live Clear/Blizzard predictions per day,
  30-second turn timers, the same shared rolls as everyone else, event windows (lotto, elf
  market, break demand, taxman, Christmas bonus), and the standings rail (your neighbours ±1,
  first place held apart unless you're in the top three).

## Running it

```
npm install
npm run dev        # http://localhost:3000
```

Build & serve: `npm run build && npm start`. Rules engine tests: `npm test`.

Open the landing page, type a boss name, and "Open the workshop" — the host tracker appears with
the entry code. Players "Clock on" with that code; anyone may "Spectate" (view-only host feed).
The whistle starts day 1. Player 256 is always **Random Joe Incorporated**, who plays the AFK
default forever: everything to the woods, and every voluntary offer declined (so the lotto, the
strikes, the inspector and the robbers all roll against him too).

## How to play

1. `npm run dev` (or `npm run build && npm start`) and open the app.
2. The boss types a name and hits **Open the workshop** — the host tracker shows the **entry
   code** on a big button (click to copy). Put it on the room's big screen.
3. The host portals are addressable by game id — one URL per game, as many games live at once
   as you like:
   - `/host/{gameid}` — the host tracker with the whistle. Host-only.
   - `/spectator/{gameid}` — the same feed, view-only, its own seat; spectator browsing can never
     dim a host's controls (the two portals keep separate per-game seats in the browser).
   - `/player/{gameid}/{crewName}` — a crew's personal portal; a fresh browser auto-clock-ons
     with the name in the URL while the lobby is open. `/player/{gameid}` is the name picker for
     that game; `?mode=` works on any of them.
4. The host hits **Blow the whistle**. Player 256 — Random Joe Incorporated — is added
   automatically and plays the AFK default forever.
5. Each round: 30 seconds to allocate every elf (Woods/Forest/Mountain) with live **Clear vs
   Blizzard payout predictions**, then lock. The crew marches out, the shared weather roll
   lands, money and casualties settle, any scheduled event opens for its own 30 seconds (lotto
   tickets, the elf market, the break demand, the taxman, the Christmas bonus), then the bell
   rings for the next day. After 24 days the Christmas bonus resolves — most cash wins.
6. AFK players (and Joe) default to all-in-the-woods and decline every voluntary offer: the
   lotto, market and bonuses simply roll against them.

**Three skins, tied to the game id.** The world is chosen when the workshop is created — from the
host's calendar (Christmas through December 25th, Gilded-Age coal the rest of the year) or from
`?mode=` on the "Open the workshop" page — and then every player, spectator and device that joins
that game sees its skin, no matter whose URL says what. Christmas: elves, blizzards, trees. Alces:
moose elves running small/medium/large HPC jobs overheat (medium fails, large explodes the
cluster). Coal: hands underground in the Gilded Age (earthquakes replace blizzards). A viewer can
still force a local preview with `?mode=`; the room's own theme is the default.

**Demo turbo.** Set `ELF_TURN_MS` to the real per-step budget on the server — `ELF_TURN_MS=6000`
gives six-second turns and plays a full season in about three minutes. Great for rehearsing a
live final.

## The rules (as built, from Adam's sheet)

- 24 rounds, start 12 elves, $0. Winner = most cash after the Christmas bonus.
- Daily: allocate all elves (partial sends legal — idle elves earn nothing), weather rolls after
  allocation and cannot be predicted or paid for.
- **Lotto** (after days 3/13/23): $5 a ticket, five per crew, pick 3 of 1–9, one shared draw of 3
  distinct numbers. One match $15, two $50, three = jackpot ($500 base, escalating $750/$1000 while
  unclaimed, resetting to $500 after a claim). The same player cannot hold the same combo twice.
  The 3-match pot splits among all winning tickets. 2/1-match winners draw on one lower prize pot
  capped at $300 + cumulative ticket revenue across every lotto; when the pot is short every
  lower winner is scaled by one factor so the odds ratio holds.
- **Elf market** (after 6/12/18): $75 an elf, joins tomorrow's crew.
- **Break demands** (after 7/15): grant → crew rests the next day; refuse → shared 50% strike
  vote, pass = two lost days. Breaks granted feed the robbery odds below.
- **Taxman** (after 10 & 11, 20 & 21): pay 10%/20% of all current cash and no inspection, or
  evade → shared 33% catch roll; caught fines 25% first catch, 40% a clean second, 60% a repeat
  per player.
- **Christmas bonus** (after 24): pay $100 per living elf, or deny and let the public theft die
  decide: granted nothing → robbed of $250/elf on 1-5; granted one → on 1-3; granted both → on
  1. Payers are never touched.
- **AFK default**: on every timeout the crew goes all-in to the woods and declines every offer.
- **The dice are public.** Every shared roll is a visible d6 face drawn once per room from a
  seeded bag, shown on the boards after each reveal: weather 1-4 clear / 5-6 blizzard; strike
  odds-infight / evens-strike; taxman 1-2 he comes / 3-6 not; the theft die per the ladder above.
  The lotto keeps its 3-from-the-bag draw instead of a die.
- **Host controls**: the tracker can fire a crew (kick), and swap the house dice for real dice at
  the table — the room then holds at each weather/strike/tax/bonus roll until the host types in
  the face they rolled (the lotto always stays with the bag).

In-room cash is play money only — it is not the Lodge's moose-buck wallet and nothing here reads,
writes or converts any account balance. Fines, dues and robbery can drag a boss into **debt**:
ending the season negative is fine — it scores an achievement.

## Achievements (single game only, shown on the finale and host results)

- **Elf Annihilator** — ended a day on zero elves.
- **Disposable Workers** — the highest elf-death count of the season (shared ties included).
- **Scaling Upwards** — the highest elf purchase count of the season.
- **True Tax Evader** — refused the taxman both times and was never caught.
- **500 Christmas Trees** — ended with exactly 500 successful hauls (each working elf-day is a
  tree; blizzards empty the forest and the mountain takes its crews with them).
- **Turns Out Class War Prioritises The Bourgeoisie** — refused both break demands, denied the
  Christmas bonus anyway, and still walked clean: a 5% roll, since zero-break crews are robbed at
  95% (Adam's amendment to the sheet's original "guaranteed").
- **Nothing Left To Lose But Our Chains** — struck twice at the ballot and was robbed besides.
- **Bankruptcy** — finished the season in the red. Debt: an achievement, not an error.

## Tech

Same bones as the hackathon casino: Next.js app router + Server-Sent Events for live boards, HMAC
room tokens for seats, rooms persisted to `.data/elf-rooms.json` (override with `ELF_ROOMS_FILE`,
secret with `ELF_SESSION_SECRET`). The room clock runs server-side (250ms ticker, re-armed on
every request) so nobody's phone sleeping stalls the season. The engine is a pure module
(`lib/elfGame.ts`) with the full ruleset covered by `lib/elfGame.test.ts`.
