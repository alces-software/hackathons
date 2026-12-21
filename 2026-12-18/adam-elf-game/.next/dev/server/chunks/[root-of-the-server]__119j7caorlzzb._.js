module.exports=["[project]/app/api/elf/room/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST,
    "ensureTicker",
    ()=>ensureTicker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfGame.ts [app-route] (ecmascript)");
;
;
function errorResponse(message, status = 400) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: message
    }, {
        status
    });
}
// The room's clocks tick without waiting for anyone: every 250ms the runner advances rooms
// whose deadline has passed (or whose crews all locked in). A bare module interval dies with
// module reloads, so it is re-armed lazily on every request and guarded on globalThis.
const TICKER = Symbol.for("elf-game.ticker");
function ensureTicker() {
    const holder = globalThis;
    if (holder[TICKER]) return;
    holder[TICKER] = setInterval(()=>{
        const now = Date.now();
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listElfRooms"])().forEach((room)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["advanceElfRoom"])(room, now));
    }, 250);
}
async function GET(request) {
    ensureTicker();
    const url = new URL(request.url);
    const code = url.searchParams.get("code") ?? "";
    const room = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getElfRoom"])(code);
    if (!room) return errorResponse("Workshop not found.", 404);
    const playerId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyElfToken"])(room.code, url.searchParams.get("playerToken") ?? "") ?? "";
    try {
        if (url.searchParams.get("events") === "1") {
            const encoder = new TextEncoder();
            let lastUpdatedAt = 0;
            let closed = false;
            let timer;
            const stream = new ReadableStream({
                start (controller) {
                    const sendUpdate = ()=>{
                        if (closed) return;
                        const current = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getElfRoom"])(code);
                        if (!current) {
                            closed = true;
                            controller.close();
                            return;
                        }
                        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["advanceElfRoom"])(current, Date.now());
                        if (current.updatedAt !== lastUpdatedAt) {
                            lastUpdatedAt = current.updatedAt;
                            try {
                                controller.enqueue(encoder.encode(`data: ${JSON.stringify((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(current, playerId))}\n\n`));
                            } catch  {
                                closed = true;
                                return;
                            }
                        }
                        timer = setTimeout(sendUpdate, 500);
                    };
                    sendUpdate();
                },
                cancel () {
                    closed = true;
                    if (timer) clearTimeout(timer);
                }
            });
            request.signal.addEventListener("abort", ()=>{
                closed = true;
                if (timer) clearTimeout(timer);
            });
            return new Response(stream, {
                headers: {
                    "Cache-Control": "no-cache, no-transform",
                    Connection: "keep-alive",
                    "Content-Type": "text/event-stream"
                }
            });
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["advanceElfRoom"])(room, Date.now());
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(room, playerId));
    } catch (error) {
        return errorResponse(error instanceof Error ? error.message : "Could not read the workshop.", 403);
    }
}
async function POST(request) {
    ensureTicker();
    let body;
    try {
        body = await request.json();
    } catch  {
        return errorResponse("The request must be valid JSON.");
    }
    try {
        if (body.action === "create") {
            const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createElfRoom"])(body.name ?? "");
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                code: result.room.code,
                hostToken: result.hostToken,
                room: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(result.room, result.room.hostId)
            });
        }
        if (body.action === "join") {
            const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["joinElfRoom"])(body.code ?? "", body.name ?? "");
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                code: result.room.code,
                playerToken: result.playerToken,
                room: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(result.room, result.room.players.at(-1).id)
            });
        }
        if (body.action === "spectate") {
            const result = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["spectateElfRoom"])(body.code ?? "", body.name ?? "");
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                code: result.room.code,
                playerToken: result.playerToken,
                room: (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(result.room, result.room.spectators.at(-1).id)
            });
        }
        if (body.action === "move") {
            const room = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getElfRoom"])(body.code ?? "");
            if (!room) return errorResponse("Workshop not found.", 404);
            const playerId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyElfToken"])(room.code, body.playerToken ?? "");
            if (!playerId || !body.move) return errorResponse("A valid session and move are required.", 403);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["advanceElfRoom"])(room, Date.now());
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applyElfAction"])(room, playerId, body.move);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["advanceElfRoom"])(room, Date.now());
            try {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfGame$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["viewElfRoom"])(room, playerId));
            } catch  {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    ok: true
                });
            }
        }
        return errorResponse("Unknown workshop action.");
    } catch (error) {
        return errorResponse(error instanceof Error ? error.message : "The action failed.");
    }
}
}),"[project]/lib/elfGame.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ACHIEVEMENTS",
    ()=>ACHIEVEMENTS,
    "ANIM_SEND_MS",
    ()=>ANIM_SEND_MS,
    "ANIM_SETTLE_MS",
    ()=>ANIM_SETTLE_MS,
    "ANIM_WEATHER_MS",
    ()=>ANIM_WEATHER_MS,
    "BONUS_GIVE_COST",
    ()=>BONUS_GIVE_COST,
    "BONUS_ROB_PER_ELF",
    ()=>BONUS_ROB_PER_ELF,
    "DAYS",
    ()=>DAYS,
    "FOREST_PAY",
    ()=>FOREST_PAY,
    "HIRE_COST",
    ()=>HIRE_COST,
    "JOE_ID",
    ()=>JOE_ID,
    "JOE_NAME",
    ()=>JOE_NAME,
    "LOTTO_JACKPOT_MAX",
    ()=>LOTTO_JACKPOT_MAX,
    "LOTTO_JACKPOT_START",
    ()=>LOTTO_JACKPOT_START,
    "LOTTO_JACKPOT_STEP",
    ()=>LOTTO_JACKPOT_STEP,
    "LOTTO_LOWER_POT_BASE",
    ()=>LOTTO_LOWER_POT_BASE,
    "LOTTO_MATCH1_PAY",
    ()=>LOTTO_MATCH1_PAY,
    "LOTTO_MATCH2_PAY",
    ()=>LOTTO_MATCH2_PAY,
    "LOTTO_RESULT_MS",
    ()=>LOTTO_RESULT_MS,
    "MAX_PLAYERS",
    ()=>MAX_PLAYERS,
    "MAX_TICKETS",
    ()=>MAX_TICKETS,
    "MOUNTAIN_PAY",
    ()=>MOUNTAIN_PAY,
    "MOUNTAIN_UNLOCK_DAY",
    ()=>MOUNTAIN_UNLOCK_DAY,
    "NOTICE_MS",
    ()=>NOTICE_MS,
    "ROB_ODDS_LABEL",
    ()=>ROB_ODDS_LABEL,
    "ROB_THRESHOLDS",
    ()=>ROB_THRESHOLDS,
    "START_ELVES",
    ()=>START_ELVES,
    "STRIKE_VOTE_PASS_CHANCE",
    ()=>STRIKE_VOTE_PASS_CHANCE,
    "TAX_FINE_RATES",
    ()=>TAX_FINE_RATES,
    "TAX_INSPECTION_CATCH_CHANCE",
    ()=>TAX_INSPECTION_CATCH_CHANCE,
    "TAX_PAY_RATES",
    ()=>TAX_PAY_RATES,
    "TICKET_COST",
    ()=>TICKET_COST,
    "TURBO",
    ()=>TURBO,
    "TURN_MS",
    ()=>TURN_MS,
    "WOOD_PAY",
    ()=>WOOD_PAY,
    "advanceElfRoom",
    ()=>advanceElfRoom,
    "applyElfAction",
    ()=>applyElfAction,
    "awardAchievements",
    ()=>awardAchievements,
    "busyOnDay",
    ()=>busyOnDay,
    "createElfRoom",
    ()=>createElfRoom,
    "eventLabelForDay",
    ()=>eventLabelForDay,
    "getElfRoom",
    ()=>getElfRoom,
    "joinElfRoom",
    ()=>joinElfRoom,
    "listElfRooms",
    ()=>listElfRooms,
    "mountainOpen",
    ()=>mountainOpen,
    "predictionFor",
    ()=>predictionFor,
    "rankPlayers",
    ()=>rankPlayers,
    "scheduledEvent",
    ()=>scheduledEvent,
    "spectateElfRoom",
    ()=>spectateElfRoom,
    "verifyElfToken",
    ()=>verifyElfToken,
    "viewElfRoom",
    ()=>viewElfRoom
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:path [external] (node:path, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:fs [external] (node:fs, cjs)");
;
;
;
const DAYS = 24;
const START_ELVES = 12;
// Timings are server-side but tunable: set ELF_TURN_MS / ELF_ANIM_MS for fast demo seasons
// (the host portal shows the same flow, just compressed — handy for a big screen and a queue of
// restless hackathon crowds).
const SPEED = Number(process.env.ELF_TURN_MS ?? 0) || 1;
const ANIM_SCALE = Number(process.env.ELF_ANIM_MS ?? 0) || SPEED;
const TURN_MS = 30_000 / SPEED; // allocation steps and choice events
const NOTICE_MS = 5_200 / SPEED; // announcement steps between days
const LOTTO_RESULT_MS = 6_000 / SPEED;
const ANIM_SEND_MS = 1_600 / ANIM_SCALE;
const ANIM_WEATHER_MS = 2_400 / ANIM_SCALE;
const ANIM_SETTLE_MS = 3_600 / ANIM_SCALE;
const TURBO = SPEED !== 1;
const MOUNTAIN_UNLOCK_DAY = 6; // path opens after day 5
const WOOD_PAY = 10;
const FOREST_PAY = 20;
const MOUNTAIN_PAY = 50;
const HIRE_COST = 25;
const TICKET_COST = 5;
const MAX_TICKETS = 100; // real cap is 84 — combos can't repeat for one player
const LOTTO_LOWER_POT_BASE = 300;
const LOTTO_MATCH1_PAY = 15; // 3:1 on the $5 ticket
const LOTTO_MATCH2_PAY = 50; // 10:1 on the $5 ticket
const LOTTO_JACKPOT_START = 500;
const LOTTO_JACKPOT_STEP = 250; // 500 → 750 → 1000 while unclaimed; reset to 500 on a win
const LOTTO_JACKPOT_MAX = 1000;
const STRIKE_VOTE_PASS_CHANCE = 0.5;
const TAX_INSPECTION_CATCH_CHANCE = 1 / 3;
const TAX_PAY_RATES = [
    0.1,
    0.2
]; // wave 1, wave 2
const TAX_FINE_RATES = {
    firstCatch: 0.25,
    cleanSecond: 0.4,
    repeatSecond: 0.6
};
const BONUS_GIVE_COST = 50; // per living elf
const BONUS_ROB_PER_ELF = 150; // per living elf, only on a denied bonus
const ROB_THRESHOLDS = [
    0.95,
    0.5,
    0.1
]; // by breaks granted: none / one / both
const ROB_ODDS_LABEL = [
    "95%",
    "50%",
    "10%"
]; // display form of the thresholds
const JOE_ID = "joe";
const JOE_NAME = "Random Joe Incorporated";
const MAX_PLAYERS = 255; // + Random Joe as player 256
const ACHIEVEMENTS = [
    "elf_annihilator",
    "disposable_workers",
    "scaling_upwards",
    "true_tax_evader",
    "trees_500",
    "class_war_bourgeoisie",
    "nothing_but_chains",
    "bankruptcy"
];
const rooms = new Map();
const roomsFile = process.env.ELF_ROOMS_FILE ?? (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["join"])(process.cwd(), ".data/elf-rooms.json");
const sessionSecret = process.env.ELF_SESSION_SECRET ?? "local-development-only-change-me";
let roomsLoaded = false;
// ── deterministic shared rolls ────────────────────────────────────────────────
function mulberry32(seed) {
    let a = seed >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
function drawCombo(rng) {
    const bag = [
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9
    ];
    const pick = [];
    for(let i = 0; i < 3; i += 1){
        const index = Math.floor(rng() * bag.length);
        pick.push(...bag.splice(index, 1));
    }
    return pick.sort((a, b)=>a - b);
}
function makeRolls(seed) {
    const rng = mulberry32(seed);
    // Roll order is fixed: 24 weathers, 3 lotto draws, 2 strike votes, 2 inspection rolls,
    // 1 Christmas robbery roll — one sequence shared by the whole room.
    const weather = [];
    for(let day = 0; day < DAYS; day += 1)weather.push(rng() < 2 / 3 ? "clear" : "blizzard");
    const lotto = [
        drawCombo(rng),
        drawCombo(rng),
        drawCombo(rng)
    ];
    const strikes = [
        rng() < STRIKE_VOTE_PASS_CHANCE,
        rng() < STRIKE_VOTE_PASS_CHANCE
    ];
    const taxCaught = [
        rng() < TAX_INSPECTION_CATCH_CHANCE,
        rng() < TAX_INSPECTION_CATCH_CHANCE
    ];
    const rob = rng();
    return {
        weather,
        lotto,
        strikes,
        taxCaught,
        rob
    };
}
function scheduledEvent(day) {
    switch(day){
        case 3:
            return {
                kind: "lotto-choice",
                round: 0
            };
        case 5:
            return {
                kind: "path"
            };
        case 6:
            return {
                kind: "hire"
            };
        case 7:
            return {
                kind: "break",
                wave: 0
            };
        case 8:
            return {
                kind: "strike",
                wave: 0
            };
        case 10:
            return {
                kind: "tax",
                wave: 0
            };
        case 11:
            return {
                kind: "inspect",
                wave: 0
            };
        case 12:
            return {
                kind: "hire"
            };
        case 13:
            return {
                kind: "lotto-choice",
                round: 1
            };
        case 15:
            return {
                kind: "break",
                wave: 1
            };
        case 16:
            return {
                kind: "strike",
                wave: 1
            };
        case 18:
            return {
                kind: "hire"
            };
        case 20:
            return {
                kind: "tax",
                wave: 1
            };
        case 21:
            return {
                kind: "inspect",
                wave: 1
            };
        case 23:
            return {
                kind: "lotto-choice",
                round: 2
            };
        case 24:
            return {
                kind: "bonus"
            };
        default:
            return null;
    }
}
function eventLabelForDay(day) {
    const scheduled = scheduledEvent(day);
    if (!scheduled) return "";
    switch(scheduled.kind){
        case "lotto-choice":
            return `lotto #${scheduled.round + 1}`;
        case "path":
            return "path opens";
        case "hire":
            return "elf market";
        case "break":
            return "break demand";
        case "strike":
            return "strike vote";
        case "tax":
            return "taxman";
        case "inspect":
            return "inspection";
        case "bonus":
            return "Christmas bonus";
    }
}
// ── sessions ─────────────────────────────────────────────────────────────────
function createRoomToken(code, playerId) {
    const payload = `${code}:${playerId}`;
    const signature = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["createHmac"])("sha256", sessionSecret).update(payload).digest("base64url");
    return `${playerId}.${signature}`;
}
function verifyElfToken(code, token) {
    if (!token) return null;
    const [playerId, signature] = token.split(".");
    if (!playerId || !signature) return null;
    const expected = createRoomToken(code.trim().toUpperCase(), playerId).split(".")[1];
    const provided = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (provided.length !== expectedBuffer.length || !(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["timingSafeEqual"])(provided, expectedBuffer)) return null;
    return playerId;
}
function requireName(name) {
    const normalized = name.trim();
    if (!normalized) throw new Error("Enter a name first.");
    return normalized.slice(0, 24);
}
// ── persistence ──────────────────────────────────────────────────────────────
function loadRooms() {
    if (roomsLoaded) return;
    roomsLoaded = true;
    if (!(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["existsSync"])(/* turbopackIgnore: true */ roomsFile)) return;
    try {
        const saved = JSON.parse((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["readFileSync"])(/* turbopackIgnore: true */ roomsFile, "utf8"));
        saved.forEach((room)=>{
            room.players ??= [];
            room.spectators ??= [];
            room.history ??= [];
            room.rankSnapshot ??= {};
            room.choices ??= {};
            room.achievements ??= {};
            room.deadline ??= 0;
            room.updatedAt ??= Date.now();
            rooms.set(room.code, room);
        });
    } catch  {
    // A corrupt persistence file should not stop the elves from clocking on.
    }
    // A server restart mid-reveal would otherwise swallow the day's pay; recompute.
    rooms.forEach((room)=>{
        if ((room.phase === "weather" || room.phase === "settle") && !room.pendingDay) computeDay(room);
    });
}
function saveRooms() {
    (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["mkdirSync"])((0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$path__$5b$external$5d$__$28$node$3a$path$2c$__cjs$29$__["dirname"])(roomsFile), {
        recursive: true
    });
    const savable = [
        ...rooms.values()
    ].map((room)=>({
            ...room,
            pendingDay: null
        }));
    (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$fs__$5b$external$5d$__$28$node$3a$fs$2c$__cjs$29$__["writeFileSync"])(roomsFile, JSON.stringify(savable), "utf8");
}
// ── player helpers ───────────────────────────────────────────────────────────
function makePlayer(id, name, isJoe) {
    return {
        id,
        name,
        isJoe,
        cash: 0,
        elves: START_ELVES,
        lostElves: 0,
        allocation: {
            w: 0,
            f: 0,
            m: 0
        },
        locked: false,
        busyDays: [],
        breaksGiven: 0,
        tax: [
            {
                evaded: false,
                caught: false
            },
            {
                evaded: false,
                caught: false
            }
        ],
        tickets: [],
        lottoRounds: [],
        lastReturn: null,
        earnedToday: 0,
        trees: 0,
        hiredTotal: 0,
        everZero: false,
        deniedBreaks: 0,
        strikesHit: 0,
        hiredThisEvent: 0
    };
}
function findPlayer(room, id) {
    return room.players.find((player)=>player.id === id) ?? null;
}
function busyOnDay(player, day) {
    return player.busyDays.includes(day);
}
function mountainOpen(day) {
    return day >= MOUNTAIN_UNLOCK_DAY;
}
function predictionFor(allocation) {
    return {
        clear: allocation.w * WOOD_PAY + allocation.f * FOREST_PAY + allocation.m * MOUNTAIN_PAY,
        blizzard: allocation.w * WOOD_PAY,
        blizzardDead: allocation.m
    };
}
function dayWeather(room, day) {
    return room.rolls.weather[day - 1] ?? "clear";
}
function createElfRoom(name, seed) {
    loadRooms();
    const hostName = requireName(name);
    const hostId = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])();
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const room = {
        code,
        hostId,
        hostName,
        players: [],
        spectators: [],
        stage: "lobby",
        day: 1,
        phase: "allocate",
        event: null,
        choices: {},
        deadline: 0,
        rolls: makeRolls(seed ?? Math.floor(Math.random() * 2 ** 32)),
        pendingDay: null,
        eventQueue: [],
        jackpot: LOTTO_JACKPOT_START,
        lottoRevenue: 0,
        lottoTotal: 0,
        history: [],
        achievements: {},
        rankSnapshot: {},
        updatedAt: Date.now(),
        createdAt: Date.now()
    };
    rooms.set(code, room);
    saveRooms();
    return {
        room,
        hostToken: createRoomToken(code, hostId)
    };
}
function joinElfRoom(code, name) {
    loadRooms();
    const room = rooms.get(code.trim().toUpperCase());
    if (!room) throw new Error("No such workshop code.");
    const playerName = requireName(name);
    if (room.stage !== "lobby") throw new Error("The whistle has gone — crews are on day's hire. Spectate instead.");
    if (room.players.length >= MAX_PLAYERS) throw new Error("The workshop is full (255 players plus Random Joe).");
    const playerId = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])();
    room.players.push(makePlayer(playerId, playerName, false));
    touch(room);
    saveRooms();
    return {
        room,
        playerToken: createRoomToken(room.code, playerId)
    };
}
function spectateElfRoom(code, name) {
    loadRooms();
    const room = rooms.get(code.trim().toUpperCase());
    if (!room) throw new Error("No such workshop code.");
    const spectatorId = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])();
    room.spectators.push({
        id: spectatorId,
        name: requireName(name)
    });
    touch(room);
    saveRooms();
    return {
        room,
        playerToken: createRoomToken(room.code, spectatorId)
    };
}
function getElfRoom(code) {
    loadRooms();
    return rooms.get(code.trim().toUpperCase()) ?? null;
}
function listElfRooms() {
    loadRooms();
    return [
        ...rooms.values()
    ];
}
function touch(room) {
    room.updatedAt = Date.now();
}
function log(room, day, kind, text, now, data) {
    room.history.push({
        day,
        at: now,
        kind,
        text,
        data
    });
    if (room.history.length > 400) room.history.splice(0, room.history.length - 400);
}
function rankPlayers(room) {
    const sorted = [
        ...room.players
    ].sort((a, b)=>b.cash - a.cash || a.name.localeCompare(b.name));
    const rows = [];
    let previousCash = Number.NaN;
    let rank = 0;
    sorted.forEach((player, index)=>{
        if (player.cash !== previousCash) {
            rank = index + 1;
            previousCash = player.cash;
        }
        const past = room.rankSnapshot[player.id];
        rows.push({
            id: player.id,
            name: player.name,
            isJoe: player.isJoe,
            cash: player.cash,
            elves: player.elves,
            lostElves: player.lostElves,
            trees: player.trees,
            hiredTotal: player.hiredTotal,
            rank,
            trend: past === undefined ? 0 : past > rank ? 1 : past < rank ? -1 : 0,
            earnedToday: player.earnedToday
        });
    });
    return rows;
}
// ── the day loop ─────────────────────────────────────────────────────────────
// Elves killed by a previous blizzard were all mountain elves: when the payroll shrinks the
// loss is taken from the mountain crew first, then forest, then woods. Idle (partially sent)
// crews stay idle — the clamp never fills a work rota.
function clampAllocation(player) {
    const total = player.elves;
    const allocation = player.allocation;
    let overflow = allocation.w + allocation.f + allocation.m - total;
    if (overflow <= 0) return;
    const cutMountain = Math.min(overflow, allocation.m);
    allocation.m -= cutMountain;
    overflow -= cutMountain;
    const cutForest = Math.min(overflow, allocation.f);
    allocation.f -= cutForest;
    overflow -= cutForest;
    allocation.w -= Math.min(overflow, allocation.w);
}
function beginDay(room, day, now) {
    room.day = day;
    room.phase = "allocate";
    room.event = null;
    room.pendingDay = null;
    room.eventQueue = [];
    room.choices = {};
    room.deadline = now + TURN_MS;
    room.players.forEach((player)=>{
        clampAllocation(player);
        player.earnedToday = 0;
        player.locked = busyOnDay(player, day) || player.isJoe;
        if (player.isJoe && !busyOnDay(player, day)) player.allocation = {
            w: player.elves,
            f: 0,
            m: 0
        };
    });
    touch(room);
}
function finalizeAllocations(room, day) {
    room.players.forEach((player)=>{
        if (player.locked) return;
        // AFK default: the whole crew walks to the woods.
        player.allocation = busyOnDay(player, day) ? {
            w: 0,
            f: 0,
            m: 0
        } : {
            w: player.elves,
            f: 0,
            m: 0
        };
        player.locked = true;
    });
    const idle = room.players.filter((player)=>busyOnDay(player, day));
    if (idle.length > 0) {
        log(room, day, "rest", `${idle.length} crew${idle.length === 1 ? "" : "s"} sat the day out (${idle.map((p)=>p.name).join(", ")}): time off or strike.`, Date.now());
    }
}
function computeDay(room) {
    const weather = dayWeather(room, room.day);
    const returns = new Map();
    const open = mountainOpen(room.day);
    room.players.forEach((player)=>{
        if (busyOnDay(player, room.day)) {
            returns.set(player.id, {
                sent: {
                    w: 0,
                    f: 0,
                    m: 0
                },
                earned: 0,
                dead: 0
            });
            return;
        }
        // Before the path opens, elves told to climb the mountain simply walk into the woods.
        const sent = {
            w: player.allocation.w + (open ? 0 : player.allocation.m),
            f: player.allocation.f,
            m: open ? player.allocation.m : 0
        };
        const dead = weather === "blizzard" ? sent.m : 0;
        const earned = sent.w * WOOD_PAY + (weather === "clear" ? sent.f * FOREST_PAY : 0) + (weather === "clear" ? sent.m * MOUNTAIN_PAY : 0);
        returns.set(player.id, {
            sent,
            earned,
            dead
        });
    });
    room.pendingDay = {
        weather,
        returns
    };
}
function applyMoney(room) {
    const pending = room.pendingDay;
    if (!pending) return;
    let deadTotal = 0;
    let earnedTotal = 0;
    const killed = [];
    room.players.forEach((player)=>{
        const result = pending.returns.get(player.id);
        if (!result) return;
        player.lastReturn = {
            day: room.day,
            weather: pending.weather,
            sent: result.sent,
            earned: result.earned,
            dead: result.dead
        };
        if (busyOnDay(player, room.day)) return;
        player.cash += result.earned;
        player.elves -= result.dead;
        player.lostElves += result.dead;
        player.earnedToday = result.earned;
        if (result.dead > 0) killed.push(`${player.name}: −${result.dead}`);
        player.trees += result.sent.w + (pending.weather === "clear" ? result.sent.f + result.sent.m : 0);
        if (player.elves === 0) player.everZero = true;
        deadTotal += result.dead;
        earnedTotal += result.earned;
    });
    const weatherLabel = pending.weather === "clear" ? "Clear" : "Blizzard";
    log(room, room.day, "day", `Day ${room.day} · ${weatherLabel} — paid out $${earnedTotal.toLocaleString()}` + (deadTotal > 0 ? `, ${deadTotal} lost on the mountain (${killed.join(", ")})` : ""), Date.now(), {
        weather: pending.weather,
        earned: earnedTotal,
        dead: deadTotal,
        killed
    });
    room.pendingDay = null;
}
// ── events ───────────────────────────────────────────────────────────────────
const CHOICE_KINDS = new Set([
    "lotto-choice",
    "hire",
    "break",
    "tax",
    "bonus"
]);
const isChoiceStep = (step)=>CHOICE_KINDS.has(step.kind);
function deniedOfWave(room, wave) {
    // Wave W's refusers are everyone who is not fully granted: after wave 0 that is anyone who
    // kept breaksGiven 0; after wave 1 anyone under 2 (never granted, or granted wave 1 only).
    return room.players.filter((player)=>wave === 0 ? player.breaksGiven === 0 : player.breaksGiven < 2);
}
function queueScheduledEvent(room, day, now) {
    const steps = [];
    const scheduled = scheduledEvent(day);
    if (scheduled && scheduled.kind !== "strike" && scheduled.kind !== "inspect") {
        steps.push({
            ...scheduled
        });
    }
    // strike/inspect steps are conditional: they only exist if somebody was denied or evaded.
    if (day === 8 || day === 16) {
        const wave = day === 8 ? 0 : 1;
        const denied = deniedOfWave(room, wave);
        if (denied.length > 0) {
            const passed = room.rolls.strikes[wave];
            if (passed) {
                const busyFrom = day + 1;
                denied.forEach((player)=>{
                    player.busyDays.push(busyFrom, busyFrom + 1);
                    player.strikesHit += 1;
                });
                steps.push({
                    kind: "strike",
                    wave,
                    data: {
                        passed: true,
                        busyFrom,
                        busyTo: busyFrom + 1,
                        players: denied.map((player)=>player.name).join(", ")
                    }
                });
                log(room, day, "strike", `Strike wave ${wave + 1}: the crew votes to strike — days ${busyFrom}–${busyFrom + 1} lost for ${denied.length} crew${denied.length === 1 ? "" : "s"}.`, now, {
                    passed: true,
                    wave,
                    busyFrom,
                    busyTo: busyFrom + 1,
                    names: denied.map((player)=>player.name)
                });
            } else {
                steps.push({
                    kind: "strike",
                    wave,
                    data: {
                        passed: false,
                        players: denied.map((player)=>player.name).join(", ")
                    }
                });
                log(room, day, "strike", `Strike wave ${wave + 1}: the elves infight and nobody walks out.`, now, {
                    passed: false,
                    wave,
                    names: denied.map((player)=>player.name)
                });
            }
        }
    }
    if (day === 11 || day === 21) {
        const wave = day === 11 ? 0 : 1;
        const evaders = room.players.filter((player)=>player.tax[wave]?.evaded);
        if (evaders.length > 0) {
            const caught = room.rolls.taxCaught[wave];
            const outcomes = evaders.map((player)=>{
                // Fine ladder is per player: 25% first catch, 40% a clean second, 60% for a repeat offender.
                const rate = wave === 0 ? TAX_FINE_RATES.firstCatch : player.tax[0].caught ? TAX_FINE_RATES.repeatSecond : TAX_FINE_RATES.cleanSecond;
                const fined = caught ? Math.floor(player.cash * rate) : 0;
                if (caught) {
                    player.cash -= fined;
                    player.tax[wave].caught = true;
                }
                return {
                    id: player.id,
                    name: player.name,
                    fined,
                    caught,
                    rate
                };
            });
            steps.push({
                kind: "inspect",
                wave,
                data: {
                    caught,
                    outcomes
                }
            });
            log(room, day, "tax", caught ? `Inspection wave ${wave + 1}: the taxman caught the evaders — fines at ${Math.round(TAX_FINE_RATES.firstCatch * 100)}%–${Math.round(TAX_FINE_RATES.repeatSecond * 100)}% of cash.` : `Inspection wave ${wave + 1}: every evader beat the IRS.`, now);
        }
    }
    room.eventQueue = [
        ...room.eventQueue,
        ...steps
    ];
}
// Lottery: one shared draw. The jackpot splits among every 3-match ticket; 2- and 1-match draw
// on one lower prize pot of $300 plus cumulative ticket revenue, paid at full odds when the
// pot allows and otherwise scaled by one factor across every winner so the odds ratio holds.
function resolveLotto(room, round, now) {
    const draw = room.rolls.lotto[round] ?? [];
    let roundRevenue = 0;
    const interviews = room.players.map((player)=>{
        let m1 = 0;
        let m2 = 0;
        let m3 = 0;
        player.tickets.forEach((ticket)=>{
            const matches = ticket.filter((number)=>draw.includes(number)).length;
            if (matches === 3) m3 += 1;
            else if (matches === 2) m2 += 1;
            else if (matches === 1) m1 += 1;
        });
        roundRevenue += player.tickets.length * TICKET_COST;
        return {
            player,
            m1,
            m2,
            m3,
            won: 0
        };
    });
    room.lottoRevenue += roundRevenue;
    const match1Tickets = interviews.reduce((sum, entry)=>sum + entry.m1, 0);
    const match2Tickets = interviews.reduce((sum, entry)=>sum + entry.m2, 0);
    const owed = match2Tickets * LOTTO_MATCH2_PAY + match1Tickets * LOTTO_MATCH1_PAY;
    const lowerPot = LOTTO_LOWER_POT_BASE + room.lottoRevenue;
    const multiplier = owed > 0 ? Math.min(1, lowerPot / owed) : 1;
    const paid2 = Math.floor(LOTTO_MATCH2_PAY * multiplier);
    const paid1 = Math.floor(LOTTO_MATCH1_PAY * multiplier);
    const jackpotPot = room.jackpot;
    const jackpotWinners = interviews.filter((entry)=>entry.m3 > 0);
    const winnerTickets = jackpotWinners.reduce((sum, entry)=>sum + entry.m3, 0);
    const share = winnerTickets > 0 ? Math.floor(jackpotPot / winnerTickets) : 0;
    const events = interviews.map((entry)=>{
        const won = entry.m3 * share + entry.m2 * paid2 + entry.m1 * paid1;
        entry.won = won;
        if (won > 0) entry.player.cash += won;
        entry.player.lottoRounds.push({
            round,
            tickets: entry.player.tickets,
            matches: [
                entry.m1,
                entry.m2,
                entry.m3
            ],
            won
        });
        return {
            id: entry.player.id,
            name: entry.player.name,
            tickets: entry.player.tickets.length,
            m3: entry.m3,
            m2: entry.m2,
            m1: entry.m1,
            won
        };
    });
    const claimers = new Set(jackpotWinners.map((entry)=>entry.player.name));
    log(room, room.day, "lotto", `Lotto #${round + 1} drew ${draw.join("-")} — ` + (winnerTickets > 0 ? `${claimers.size} crew${claimers.size === 1 ? "" : "s"} split the $${jackpotPot} jackpot at $${share} per winning ticket` : `nothing matched three, jackpot rolls up to $${Math.min(LOTTO_JACKPOT_MAX, room.jackpot + LOTTO_JACKPOT_STEP)}`) + `; lower pot $${lowerPot.toLocaleString()} paid ${Math.round(multiplier * 100)}% of odds.`, now, {
        round: round + 1,
        draw,
        jackpotPot,
        winners: claimers.size,
        share,
        lowerPot,
        multiplier
    });
    room.eventQueue.push({
        kind: "lotto-result",
        round,
        data: {
            draw,
            jackpotPot,
            share,
            jackpotWinnerCount: claimers.size,
            lowerPot,
            multiplier,
            paid2,
            paid1,
            events
        }
    });
    // Rollover: claimed resets to $500; unclaimed escalates $500 → $750 → $1000.
    room.jackpot = winnerTickets > 0 ? LOTTO_JACKPOT_START : Math.min(LOTTO_JACKPOT_MAX, room.jackpot + LOTTO_JACKPOT_STEP);
    room.lottoTotal += 1;
    room.players.forEach((player)=>{
        player.tickets = [];
    });
}
function resolveChoice(room, now) {
    const event = room.event;
    if (!event) return;
    const pick = (player)=>room.choices[player.id];
    switch(event.kind){
        case "lotto-choice":
            {
                resolveLotto(room, event.round ?? 0, now);
                break;
            }
        case "hire":
            {
                const buyers = room.players.filter((player)=>player.hiredThisEvent).map((player)=>({
                        name: player.name,
                        count: player.hiredThisEvent ?? 0
                    }));
                log(room, room.day, "hire", buyers.length > 0 ? `The elf market closed: ${buyers.map((buyer)=>`${buyer.name} +${buyer.count}`).join(", ")}.` : "The elf market closed with no takers.", now, {
                    buyers
                });
                room.players.forEach((player)=>{
                    player.hiredThisEvent = 0;
                });
                break;
            }
        case "break":
            {
                const wave = event.wave ?? 0;
                const given = room.players.filter((player)=>pick(player) === "given");
                given.forEach((player)=>{
                    player.breaksGiven = wave + 1;
                    if (!player.busyDays.includes(room.day + 1)) player.busyDays.push(room.day + 1);
                });
                room.players.filter((player)=>pick(player) !== "given").forEach((player)=>{
                    player.deniedBreaks += 1;
                });
                log(room, room.day, "break", `Break demand: ${given.length} granted a day off, ${room.players.length - given.length} refused the crew's request.`, now, {
                    wave,
                    givenCount: given.length,
                    refusedCount: room.players.length - given.length
                });
                break;
            }
        case "tax":
            {
                const wave = event.wave ?? 0;
                const rate = TAX_PAY_RATES[wave];
                const paid = room.players.filter((player)=>pick(player) === "paid");
                paid.forEach((player)=>{
                    player.cash -= Math.floor(player.cash * rate);
                    player.tax[wave] = {
                        evaded: false,
                        caught: player.tax[wave].caught
                    };
                });
                room.players.filter((player)=>pick(player) !== "paid").forEach((player)=>{
                    player.tax[wave] = {
                        evaded: true,
                        caught: player.tax[wave].caught
                    };
                });
                log(room, room.day, "tax", `Taxman wave ${wave + 1}: ${paid.length} paid their dues at ${Math.round(rate * 100)}%, ${room.players.length - paid.length} told him to get a warrant.`, now, {
                    wave,
                    rate,
                    paidCount: paid.length,
                    evadedCount: room.players.length - paid.length
                });
                break;
            }
        case "bonus":
            {
                const given = room.players.filter((player)=>pick(player) === "given");
                const paidOut = [];
                given.forEach((player)=>{
                    const amount = BONUS_GIVE_COST * player.elves;
                    // Generosity is honoured even past the till: the crews take what a bonus is worth, and
                    // the boss eats the debt. Bankruptcy is a legitimate end-of-season business strategy.
                    player.cash -= amount;
                    if (amount > 0) paidOut.push({
                        name: player.name,
                        amount
                    });
                });
                const refusers = room.players.filter((player)=>pick(player) !== "given");
                const robbedSet = new Set();
                const robbed = [];
                refusers.forEach((player)=>{
                    const threshold = ROB_THRESHOLDS[Math.min(player.breaksGiven, 2)] ?? 0;
                    if (room.rolls.rob < threshold) {
                        // The crews take the full rate — the till, the float, and the boss's credit line.
                        const amount = BONUS_ROB_PER_ELF * player.elves;
                        player.cash -= amount;
                        robbedSet.add(player.id);
                        robbed.push({
                            id: player.id,
                            name: player.name,
                            amount,
                            breaks: player.breaksGiven
                        });
                    }
                });
                log(room, room.day, "bonus", `Christmas bonus: ${given.length} crew${given.length === 1 ? "" : "s"} paid, ${robbed.length} of ${refusers.length} refusers were robbed ($${robbed.reduce((sum, entry)=>sum + entry.amount, 0).toLocaleString()} total).`, now, {
                    givenCount: given.length,
                    givenTotal: paidOut.reduce((sum, entry)=>sum + entry.amount, 0),
                    robbedCount: robbed.length,
                    robbedTotal: robbed.reduce((sum, entry)=>sum + entry.amount, 0),
                    robRoll: room.rolls.rob
                });
                awardAchievements(room, refusers, robbedSet);
                room.stage = "results";
                room.phase = "event-notice";
                room.event = {
                    kind: "bonus",
                    data: {
                        given: paidOut,
                        robbed,
                        final: true
                    }
                };
                room.eventQueue = [];
                log(room, DAYS, "end", "The books are closed. The winner takes the sleigh; the rest unionise.", now, {
                    winner: rankPlayers(room)[0]?.name ?? null
                });
                return;
            }
        default:
            break;
    }
}
function awardAchievements(room, refusers, robbedSet) {
    const mostDeaths = Math.max(0, ...room.players.map((player)=>player.lostElves));
    const mostHires = Math.max(0, ...room.players.map((player)=>player.hiredTotal));
    room.players.forEach((player)=>{
        const earned = [];
        if (player.everZero) earned.push("elf_annihilator");
        if (player.trees === 500) earned.push("trees_500");
        if (player.tax[0].evaded && player.tax[1].evaded && !player.tax[0].caught && !player.tax[1].caught) earned.push("true_tax_evader");
        const deniedBonus = refusers.some((refuser)=>refuser.id === player.id) && !robbedSet.has(player.id);
        // "Turns out class war prioritises the bourgeoisie" in its literal reading: refused both
        // break demands, denied the Christmas bonus as well, and still walked clean — a 5% life
        // for the zero-break crews now that their robbery odds sit at 95%.
        if (player.deniedBreaks === 2 && deniedBonus) earned.push("class_war_bourgeoisie");
        if (player.strikesHit === 2 && robbedSet.has(player.id)) earned.push("nothing_but_chains");
        if (player.cash < 0) earned.push("bankruptcy");
        if (mostDeaths > 0 && player.lostElves === mostDeaths) earned.push("disposable_workers");
        if (mostHires > 0 && player.hiredTotal === mostHires) earned.push("scaling_upwards");
        if (earned.length > 0) room.achievements[player.id] = earned;
    });
}
// ── the phase machine ────────────────────────────────────────────────────────
function nextStep(room, now) {
    const next = room.eventQueue.shift();
    if (!next) return false;
    room.event = next;
    room.choices = {};
    if (isChoiceStep(next)) {
        room.phase = "event-choice";
        room.deadline = now + TURN_MS;
        room.players.forEach((player)=>{
            player.locked = false;
        });
    } else {
        room.phase = "event-notice";
        room.deadline = now + (next.kind === "lotto-result" ? LOTTO_RESULT_MS : NOTICE_MS);
    }
    if (next.kind === "path") {
        log(room, room.day, "path", "The mountain path has opened — from tomorrow the peak pays $50 a head, and a blizzard takes every climber.", now);
    }
    return true;
}
function nextDay(room, now) {
    room.rankSnapshot = Object.fromEntries(rankPlayers(room).map((row)=>[
            row.id,
            row.rank
        ]));
    if (room.day >= DAYS) {
        room.stage = "results";
        room.phase = "event-notice";
        room.event = null;
        room.eventQueue = [];
        room.deadline = Number.POSITIVE_INFINITY;
        log(room, DAYS, "end", "The books are closed. The winner takes the sleigh; the rest unionise.", now);
        return;
    }
    beginDay(room, room.day + 1, now);
}
// The bonus resolution flips room.stage to "results" mid-loop; TS narrowing can't see that
// mutation, so the loops check via this helper instead of the narrowed property.
function stageIsResults(room) {
    return room.stage === "results";
}
function advanceElfRoom(room, now) {
    if (room.stage !== "running") return false;
    let changed = false;
    let guard = 0;
    while(guard < 64){
        guard += 1;
        if (stageIsResults(room)) break;
        const due = room.deadline <= now;
        const lockableEarly = (room.phase === "allocate" || room.phase === "event-choice") && room.players.length > 0 && room.players.every((player)=>player.locked);
        if (!due && !lockableEarly) break;
        changed = true;
        switch(room.phase){
            case "allocate":
                {
                    finalizeAllocations(room, room.day);
                    room.phase = "send";
                    room.deadline = now + ANIM_SEND_MS;
                    break;
                }
            case "send":
                {
                    computeDay(room);
                    room.phase = "weather";
                    room.deadline = now + ANIM_WEATHER_MS;
                    break;
                }
            case "weather":
                {
                    room.phase = "settle";
                    room.deadline = now + ANIM_SETTLE_MS;
                    break;
                }
            case "settle":
                {
                    applyMoney(room);
                    room.eventQueue = [];
                    queueScheduledEvent(room, room.day, now);
                    if (!nextStep(room, now)) {
                        nextDay(room, now);
                        break;
                    }
                    break;
                }
            case "event-choice":
                {
                    if (!room.event) {
                        nextDay(room, now);
                        break;
                    }
                    resolveChoice(room, now);
                    if (stageIsResults(room)) break; // the bonus resolves straight into the finale
                    if (!nextStep(room, now)) nextDay(room, now);
                    break;
                }
            case "event-notice":
                {
                    room.event = null;
                    room.choices = {};
                    if (!nextStep(room, now)) {
                        nextDay(room, now);
                        break;
                    }
                    break;
                }
            default:
                {
                    nextDay(room, now);
                    break;
                }
        }
        if (stageIsResults(room)) break;
    }
    if (changed) {
        touch(room);
        saveRooms();
    }
    return changed;
}
// ── actions ──────────────────────────────────────────────────────────────────
function checkAllocation(elves, allocation) {
    const { w, f, m } = allocation;
    if (![
        w,
        f,
        m
    ].every((value)=>Number.isInteger(value) && value >= 0)) throw new Error("Whole elves only.");
    if (w + f + m > elves) throw new Error(`There are only ${elves} elf${elves === 1 ? "" : "s"} on payroll.`);
}
function lottoComboValid(combo) {
    return Array.isArray(combo) && combo.length === 3 && combo.every((number)=>Number.isInteger(number) && number >= 1 && number <= 9) && new Set(combo).size === 3;
}
const comboKey = (combo)=>[
        ...combo
    ].sort((a, b)=>a - b).join("-");
function applyElfAction(room, playerId, action) {
    const isHost = room.hostId === playerId;
    const player = findPlayer(room, playerId);
    const isSpectator = room.spectators.some((member)=>member.id === playerId);
    if (!isHost && !player && !isSpectator) throw new Error("You are not in this workshop.");
    if (action.type === "start") {
        if (!isHost) throw new Error("Only the host blows the morning whistle.");
        if (room.stage !== "lobby") throw new Error("The whistle has already gone.");
        if (room.players.length === 0) throw new Error("Nobody is in the workshop yet.");
        if (!room.players.some((entry)=>entry.isJoe)) room.players.push(makePlayer(JOE_ID, JOE_NAME, true));
        room.players.forEach((entry)=>{
            const fresh = makePlayer(entry.id, entry.name, entry.isJoe);
            entry.cash = fresh.cash;
            entry.elves = fresh.elves;
            entry.lostElves = fresh.lostElves;
            entry.allocation = fresh.allocation;
            entry.locked = fresh.locked;
            entry.busyDays = fresh.busyDays;
            entry.breaksGiven = fresh.breaksGiven;
            entry.tax = fresh.tax;
            entry.tickets = fresh.tickets;
            entry.lottoRounds = fresh.lottoRounds;
            entry.lastReturn = fresh.lastReturn;
            entry.earnedToday = fresh.earnedToday;
            entry.trees = fresh.trees;
            entry.hiredTotal = fresh.hiredTotal;
            entry.everZero = fresh.everZero;
            entry.deniedBreaks = fresh.deniedBreaks;
            entry.strikesHit = fresh.strikesHit;
        });
        room.history = [];
        room.achievements = {};
        room.jackpot = LOTTO_JACKPOT_START;
        room.lottoRevenue = 0;
        room.lottoTotal = 0;
        room.rankSnapshot = {};
        room.stage = "running";
        log(room, 0, "start", `The whistle blows — ${room.players.length} crews (Random Joe Incorporated included) open the 24-day season.`, Date.now());
        beginDay(room, 1, Date.now());
        touch(room);
        saveRooms();
        return;
    }
    if (!player) {
        if (action.type === "leave" && isSpectator) {
            room.spectators = room.spectators.filter((member)=>member.id !== playerId);
            touch(room);
            saveRooms();
            return;
        }
        throw new Error("Only players run a crew here.");
    }
    if (action.type === "leave") {
        if (room.stage !== "lobby") throw new Error("No walkouts mid-season — close the tab and your elves default to safe wages.");
        room.players = room.players.filter((entry)=>entry.id !== playerId);
        touch(room);
        saveRooms();
        return;
    }
    if (room.stage !== "running") throw new Error("The season is not running.");
    switch(action.type){
        case "allocate":
            {
                if (room.phase !== "allocate") throw new Error("The crew is already out.");
                if (player.locked) throw new Error("Today's plan is locked in.");
                if (busyOnDay(player, room.day)) throw new Error("Your elves are off today.");
                checkAllocation(player.elves, action);
                player.allocation = {
                    w: action.w,
                    f: action.f,
                    m: action.m
                };
                touch(room);
                saveRooms();
                return;
            }
        case "lock":
            {
                const lockAllowed = room.phase === "allocate" && !busyOnDay(player, room.day) || room.phase === "event-choice" && (room.event?.kind === "lotto-choice" || room.event?.kind === "hire");
                if (!lockAllowed) throw new Error("There is nothing to lock right now.");
                player.locked = true;
                touch(room);
                saveRooms();
                return;
            }
        case "tickets":
            {
                if (room.phase !== "event-choice" || room.event?.kind !== "lotto-choice") throw new Error("The lotto window is closed.");
                if (player.locked) throw new Error("You have left the lotto window.");
                const combos = action.combos ?? [];
                if (combos.some((combo)=>!lottoComboValid(combo))) throw new Error("A ticket is three different numbers from 1 to 9.");
                const seen = new Set();
                const unique = [];
                combos.forEach((combo)=>{
                    const key = comboKey(combo);
                    if (seen.has(key)) throw new Error("One player, one copy of each ticket — no duplicates.");
                    seen.add(key);
                    unique.push([
                        ...combo
                    ].sort((a, b)=>a - b));
                });
                if (unique.length > MAX_TICKETS) throw new Error(`The lotto caps a player at ${MAX_TICKETS} tickets.`);
                const delta = (unique.length - player.tickets.length) * TICKET_COST;
                if (delta > player.cash) throw new Error(`${delta > 0 ? `$${delta} more` : "That many tickets"} needs $${Math.abs(delta)} in cash — you have $${player.cash}.`);
                player.cash -= delta;
                player.tickets = unique;
                touch(room);
                saveRooms();
                return;
            }
        case "hire":
            {
                if (room.phase !== "event-choice" || room.event?.kind !== "hire") throw new Error("The elf market is closed.");
                if (player.locked) throw new Error("You have left the elf market.");
                const count = action.count ?? 0;
                if (!Number.isInteger(count) || count < 0) throw new Error("That is not an order.");
                const cost = count * HIRE_COST;
                if (cost > player.cash) throw new Error(`Hiring ${count} elf${count === 1 ? "" : "s"} costs $${cost} — you have $${player.cash}.`);
                player.cash -= cost;
                player.elves += count;
                player.hiredTotal += count;
                player.allocation.w += count; // new hires default to the woods tomorrow
                player.hiredThisEvent = (player.hiredThisEvent ?? 0) + count;
                touch(room);
                saveRooms();
                return;
            }
        case "break":
            {
                if (room.phase !== "event-choice" || room.event?.kind !== "break") throw new Error("The break demand has passed.");
                if (player.locked) throw new Error("You have already answered.");
                room.choices[playerId] = action.pick;
                player.locked = true;
                touch(room);
                saveRooms();
                return;
            }
        case "tax":
            {
                if (room.phase !== "event-choice" || room.event?.kind !== "tax") throw new Error("The taxman has been dealt with.");
                if (player.locked) throw new Error("You have already answered.");
                room.choices[playerId] = action.pick;
                player.locked = true;
                touch(room);
                saveRooms();
                return;
            }
        case "bonus":
            {
                if (room.phase !== "event-choice" || room.event?.kind !== "bonus") throw new Error("Too late for the bonus.");
                if (player.locked) throw new Error("You have already answered.");
                // No affordability check: paying the bonus you cannot cover is exactly how a Gilded-Age
                // boss ends the season in debt. Bankruptcy is a scoreable achievement, not an error.
                room.choices[playerId] = action.pick;
                player.locked = true;
                touch(room);
                saveRooms();
                return;
            }
        default:
            throw new Error("Unknown action.");
    }
}
const EVENT_HEADERS = {
    "lotto-choice": "The Lotto",
    "lotto-result": "Lotto results",
    path: "The mountain path opens",
    hire: "Elves for hire",
    break: "The crew demands a break",
    strike: "Strike vote",
    tax: "Taxman at the door",
    inspect: "Taxman inspection",
    bonus: "The Christmas bonus"
};
function eventLabelForStep(step) {
    if (!step) return "";
    return EVENT_HEADERS[step.kind];
}
function scheduleEntries() {
    const entries = [];
    for(let day = 1; day <= DAYS; day += 1)entries.push({
        day,
        label: eventLabelForDay(day)
    });
    return entries;
}
function viewElfRoom(room, playerId) {
    loadRooms();
    const isHost = room.hostId === playerId;
    const isPlayer = room.players.some((entry)=>entry.id === playerId);
    const isSpectator = room.spectators.some((member)=>member.id === playerId);
    if (!isHost && !isPlayer && !isSpectator) throw new Error("You are not in this workshop.");
    const rows = rankPlayers(room);
    const player = isPlayer ? room.players.find((entry)=>entry.id === playerId) ?? null : null;
    const myRow = player ? rows.find((row)=>row.id === playerId) ?? null : null;
    const revealed = room.phase === "weather" || room.phase === "settle";
    const reveal = room.pendingDay && revealed ? {
        weather: room.pendingDay.weather,
        returns: room.players.map((entry)=>{
            const result = room.pendingDay?.returns.get(entry.id);
            return {
                id: entry.id,
                name: entry.name,
                sent: result?.sent ?? {
                    w: 0,
                    f: 0,
                    m: 0
                },
                earned: result?.earned ?? 0,
                dead: result?.dead ?? 0,
                busy: busyOnDay(entry, room.day)
            };
        })
    } : null;
    return {
        code: room.code,
        role: isHost ? "host" : isPlayer ? "player" : "spectator",
        playerName: player?.name ?? room.spectators.find((member)=>member.id === playerId)?.name ?? room.hostName,
        hostName: room.hostName,
        stage: room.stage,
        day: room.day,
        phase: room.phase,
        phaseEndsAt: room.deadline,
        serverNow: Date.now(),
        eventLabel: eventLabelForStep(room.event),
        event: room.event ? {
            ...room.event,
            data: room.event.data ?? null
        } : null,
        players: rows,
        spectators: room.spectators,
        mountainOpen: mountainOpen(room.day),
        me: player ? {
            id: player.id,
            name: player.name,
            cash: player.cash,
            elves: player.elves,
            lostElves: player.lostElves,
            rank: myRow?.rank ?? 0,
            trend: myRow?.trend ?? 0,
            earnedToday: player.earnedToday,
            locked: player.locked,
            busyToday: busyOnDay(player, room.day),
            allocation: room.phase === "allocate" || room.phase === "send" ? {
                ...player.allocation
            } : null,
            prediction: room.phase === "allocate" && !busyOnDay(player, room.day) ? predictionFor(player.allocation) : null,
            busyDays: player.busyDays,
            breaksGiven: player.breaksGiven,
            tax: player.tax.map((entry)=>({
                    ...entry
                })),
            tickets: player.tickets,
            lottoRounds: player.lottoRounds,
            lastReturn: player.lastReturn,
            trees: player.trees,
            hiredTotal: player.hiredTotal,
            deniedBreaks: player.deniedBreaks,
            strikesHit: player.strikesHit,
            everZero: player.everZero,
            myPick: room.choices[player.id] ?? null
        } : null,
        reveal,
        achievements: room.achievements,
        jackpot: room.jackpot,
        lottoRevenue: room.lottoRevenue,
        history: room.history.slice(-40).reverse(),
        schedule: scheduleEntries(),
        updatedAt: room.updatedAt
    };
}
}),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:crypto [external] (node:crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:crypto", () => require("node:crypto"));

module.exports = mod;
}),"[externals]/node:fs [external] (node:fs, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:fs", () => require("node:fs"));

module.exports = mod;
}),"[externals]/node:path [external] (node:path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:path", () => require("node:path"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__119j7caorlzzb._.js.map