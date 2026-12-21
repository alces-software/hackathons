(()=>{"use strict";module.exports=["[project]/app/elfClient.ts [app-ssr] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([
    "BUILD",
    ()=>BUILD,
    "KIND_TITLES",
    ()=>KIND_TITLES,
    "PHASE_LABEL",
    ()=>PHASE_LABEL,
    "achievementName",
    ()=>achievementName,
    "applySeatFromUrl",
    ()=>applySeatFromUrl,
    "clearSeat",
    ()=>clearSeat,
    "dollars",
    ()=>dollars,
    "feedLine",
    ()=>feedLine,
    "postElf",
    ()=>postElf,
    "rankRowsForRail",
    ()=>rankRowsForRail,
    "saveSeat",
    ()=>saveSeat,
    "seatKey",
    ()=>seatKey,
    "secondsLeft",
    ()=>secondsLeft,
    "trendIcon",
    ()=>trendIcon,
    "useAnySeatCode",
    ()=>useAnySeatCode,
    "useBeat",
    ()=>useBeat,
    "useBoardTheme",
    ()=>useBoardTheme,
    "useElfStream",
    ()=>useElfStream,
    "useMove",
    ()=>useMove,
    "usePlayerSeats",
    ()=>usePlayerSeats,
    "useSeat",
    ()=>useSeat
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/app/elfTheme.ts [app-ssr] (ecmascript)");
"use client";
;
;
const BUILD = 5;
;
// The board's skin: an explicit ?mode= wins, an explicit saved mode comes next, otherwise the
// calendar rules — December 1st–25th is Christmas, the rest of the year is Gilded-Age coal.
function useExternalString(get) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(()=>()=>{}, get, ()=>"");
}
function useBoardTheme() {
    // Two immutable-per-load reads, no state and no clock read on the server: an explicit
    // ?mode= beats the calendar (Christmas through December 25th, Gilded-Age coal the rest of
    // the year). The calendar lives in a client-only snapshot so prerenders never touch the
    // wall clock, and no mode is remembered across visits — it is a per-link explicit choice.
    const param = useExternalString(()=>new URLSearchParams(window.location.search).get("mode") ?? "");
    const seasonal = useExternalString(()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["seasonDefault"])());
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useThemeFromMode"])(param || seasonal || null, "coal");
}
function renderFeedEntry(entry, theme) {
    const workers = theme.workerPlural;
    const data = entry.data ?? {};
    switch(entry.kind){
        case "day":
            {
                const weather = data.weather === "blast" || data.weather === "blizzard" ? theme.weather.blast : theme.weather.clear;
                const deaths = data.dead ?? 0;
                return `${weather.icon} ${weather.label} — paid out ${dollars(data.earned ?? 0)}${deaths > 0 ? ` · ${deaths} ${workers} lost at ${theme.topGround}` : ""}`;
            }
        case "lotto":
            {
                const winners = data.winners ?? 0;
                return `Lotto drew ${data.draw?.join(" · ")} — ${winners > 0 ? `${winners} split ${dollars(data.jackpotPot ?? 0)}` : "no jackpot"} · lower pot ${dollars(data.lowerPot ?? 0)} paid ${Math.round((data.multiplier ?? 1) * 100)}% of odds`;
            }
        case "strike":
            {
                if (data.passed) return `🪧 Strike wave ${data.wave + 1} passed — days ${data.busyFrom}–${data.busyTo} lost for ${data.names.join(", ")}`;
                return `🤝 Strike wave ${data.wave + 1} failed — the ${workers} infight`;
            }
        case "break":
            {
                return `☕ Break demand: ${data.givenCount ?? 0} granted, ${data.refusedCount ?? 0} refused`;
            }
        case "tax":
            {
                return `💼 Taxman wave ${data.wave + 1}: ${data.paidCount ?? 0} paid, ${data.evadedCount ?? 0} evaded`;
            }
        case "inspect":
            {
                const caught = Boolean(data.caught);
                return caught ? `🚨 Inspection wave ${data.wave + 1}: evaders caught and fined` : `🕶️ Inspection wave ${data.wave + 1}: every evader beat the IRS`;
            }
        case "hire":
            {
                const buyers = data.buyers ?? [];
                return `🧝 Market closed${buyers.length ? `: ${buyers.map((buyer)=>`${buyer.name} +${buyer.count}`).join(", ")}` : " — no takers"}`;
            }
        case "bonus":
            {
                return `🎄 Bonus: ${data.givenCount ?? 0} paid · ${data.robbedCount ?? 0} of their crews robbed of ${dollars(data.robbedTotal ?? 0)}`;
            }
        case "path":
            {
                return `🪵 ${theme.grounds[2].name} opens — top pay, and a ${theme.hazardNoun} takes everyone there`;
            }
        case "rest":
            {
                return `😴 ${data.names?.length ?? "workers"} sat the day out`;
            }
        case "end":
            {
                return `🏁 The books close${data.winner ? ` — ${data.winner} takes it` : ""}`;
            }
        default:
            {
                // Engine fallback text, lightly reskinned.
                return entry.text.replace(/elves/g, workers).replace(/elf /g, `${theme.workerSingular} `).replace(/Christmas/g, theme.id === "christmas" ? "Christmas" : "holiday").replace(/Blizzard/g, theme.weather.blast.label).replace(/blizzard/g, theme.hazardNoun).replace(/mountain/g, theme.topGround.replace(/^the /, "the ")).replace(/Mountain/g, theme.grounds[2].name);
            }
    }
}
function feedLine(entry, theme) {
    return renderFeedEntry(entry, theme);
}
function achievementName(id, theme) {
    return theme.achievementNames[id] ?? id;
}
const BUCKET_KEY = {
    host: "elfSeatsHost",
    player: "elfSeatsPlayer",
    spectator: "elfSeatsSpectator"
};
const RECENT_KEY = "elfRecentSeat";
const LEGACY_KEYS = [
    "elfCode",
    "elfToken",
    "elfName",
    "elfRole"
];
function seatKey(role, code, name) {
    return role === "player" ? `${code}::${name ?? ""}` : code;
}
// Same-tab writes don't raise the storage event, so the writers poke the store manually.
const sessionListeners = new Set();
function notifySession() {
    sessionListeners.forEach((listener)=>listener());
}
const sessionSubscribe = (onStoreChange)=>{
    window.addEventListener("storage", onStoreChange);
    sessionListeners.add(onStoreChange);
    return ()=>{
        window.removeEventListener("storage", onStoreChange);
        sessionListeners.delete(onStoreChange);
    };
};
function readBucket(role) {
    try {
        // One-time migration from the pre-coded-URL single-seat storage.
        const legacyCode = localStorage.getItem("elfCode");
        const legacyRole = localStorage.getItem("elfRole") ?? "";
        const bucket = JSON.parse(localStorage.getItem(BUCKET_KEY[role]) ?? "{}");
        if (legacyCode && legacyRole === role) {
            const legacyName = localStorage.getItem("elfName") ?? "";
            bucket[seatKey(role, legacyCode, legacyName)] ??= {
                code: legacyCode,
                token: localStorage.getItem("elfToken") ?? "",
                name: legacyName
            };
            LEGACY_KEYS.forEach((key)=>localStorage.removeItem(key));
        }
        return bucket;
    } catch  {
        return {};
    }
}
function writeBucket(role, bucket) {
    try {
        localStorage.setItem(BUCKET_KEY[role], JSON.stringify(bucket));
    } catch  {
    // Storage blocked: seats live for this visit only.
    }
    notifySession();
}
function saveSeat(role, code, token, name) {
    const bucket = readBucket(role);
    bucket[seatKey(role, code, name)] = {
        code,
        token,
        name
    };
    writeBucket(role, bucket);
    try {
        const recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "{}");
        recent[role] = seatKey(role, code, name);
        localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch  {
    // Recent hints are a nicety.
    }
}
function clearSeat(role, code, name) {
    const bucket = readBucket(role);
    const key = seatKey(role, code, name);
    if (bucket[key]) {
        delete bucket[key];
        writeBucket(role, bucket);
    }
}
function recentSeatKey(role) {
    try {
        const recent = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "{}");
        return recent[role] ?? null;
    } catch  {
        return null;
    }
}
function usePlayerSeats(code) {
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, ()=>JSON.stringify(listPlayerSeats(code)), ()=>"[]");
    return JSON.parse(snapshot);
}
function listPlayerSeats(code) {
    const bucket = readBucket("player");
    if (!code) {
        const recent = recentSeatKey("player");
        const seat = recent ? bucket[recent] : Object.values(bucket)[0];
        return seat ? [
            seat
        ] : [];
    }
    const wanted = code.toUpperCase();
    return Object.values(bucket).filter((seat)=>seat.code.toUpperCase() === wanted);
}
function anySeatCodeSync(role) {
    const bucket = readBucket(role);
    const recent = recentSeatKey(role);
    if (recent && bucket[recent]) return bucket[recent].code.toUpperCase();
    const first = Object.keys(bucket)[0];
    return first ? bucket[first].code.toUpperCase() : null;
}
function useAnySeatCode(role) {
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, ()=>anySeatCodeSync(role) ?? "", ()=>"");
    return snapshot || null;
}
function useSeat(role, code, playerName) {
    const seatPresent = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, ()=>{
        const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
        return `${key}:${key in readBucket(role) ? "1" : "0"}`;
    }, ()=>"none");
    void seatPresent;
    const bucket = readBucket(role);
    const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
    return bucket[key] ?? null;
}
function applySeatFromUrl() {
    if ("TURBOPACK compile-time truthy", 1) return;
    //TURBOPACK unreachable
    ;
    const params = undefined;
    const role = undefined;
    const code = undefined;
    const token = undefined;
}
async function postElf(input) {
    const response = await fetch("/api/elf/room", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(input)
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "The workshop refused that.");
    return payload;
}
const dollars = (amount)=>`$${Math.round(amount).toLocaleString()}`;
function useBeat(intervalMs = 250) {
    const [, setTick] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const timer = setInterval(()=>setTick((value)=>value + 1), intervalMs);
        return ()=>clearInterval(timer);
    }, [
        intervalMs
    ]);
}
function useElfStream(session) {
    const [view, setView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [streamError, setStreamError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const startedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])("");
    const offsetRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    const serverNow = ()=>Date.now() + offsetRef.current;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!session || !session.code || !session.token) return;
        if (startedRef.current === `${session.code}:${session.token}`) return;
        startedRef.current = `${session.code}:${session.token}`;
        // Seed the bootstrapping view with a plain read so the portal paints before the stream's
        // first frame (and recovers instantly if the wire wobbles on the way in).
        const seed = async ()=>{
            try {
                const response = await fetch(`/api/elf/room?code=${encodeURIComponent(session.code)}&playerToken=${encodeURIComponent(session.token)}`, {
                    cache: "no-store"
                });
                if (!response.ok) return;
                const next = await response.json();
                offsetRef.current = next.serverNow - Date.now();
                setView(next);
            } catch  {
            // The stream will carry the state anyway.
            }
        };
        void seed();
        const url = `/api/elf/room?events=1&code=${encodeURIComponent(session.code)}&playerToken=${encodeURIComponent(session.token)}`;
        const source = new EventSource(url);
        source.onmessage = (event)=>{
            try {
                const next = JSON.parse(event.data);
                offsetRef.current = next.serverNow - Date.now();
                setView(next);
                setStreamError(null);
            } catch  {
            // A malformed frame is skipped; the stream self-heals.
            }
        };
        source.onerror = ()=>setStreamError("Lost the wire to the workshop — reconnecting…");
        return ()=>source.close();
    }, [
        session
    ]);
    return {
        view,
        streamError,
        serverNow,
        setView
    };
}
function useMove(code, token, applyView) {
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [notice, setNotice] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const send = async (move)=>{
        if (busy) return false;
        setBusy(true);
        try {
            const payload = await postElf({
                action: "move",
                code,
                playerToken: token,
                move
            });
            if (payload.day !== undefined && applyView) applyView(payload);
            setNotice(null);
            return true;
        } catch (caught) {
            setNotice(caught instanceof Error ? caught.message : "The foreman waved that off.");
            return false;
        } finally{
            setBusy(false);
        }
    };
    return {
        send,
        busy,
        notice,
        clearNotice: ()=>setNotice(null)
    };
}
const PHASE_LABEL = {
    allocate: "Crew allocation",
    send: "Elves march out",
    weather: "Weather report",
    settle: "Pay & returns",
    "event-choice": "Event",
    "event-notice": "Bulletin"
};
const KIND_TITLES = {
    "lotto-choice": "🎰 The Lotto",
    "lotto-result": "🎰 Lotto results",
    path: "🪵 The mountain path opens",
    hire: "🧝 Elves for hire",
    break: "☕ The crew demands a break",
    strike: "🪧 Strike vote",
    tax: "💼 The Taxman at the door",
    inspect: "🔍 Taxman inspection",
    bonus: "🎄 The Christmas bonus"
};
const secondsLeft = (phaseEndsAt, serverNow)=>Math.max(0, Math.ceil((phaseEndsAt - serverNow()) / 1000));
function rankRowsForRail(view) {
    // The standings rail: your row with the neighbours above and below, and first place held
    // apart at the top — unless you already sit in the top three, where it stays continuous.
    const rows = view.players;
    const me = view.me;
    const index = me ? rows.findIndex((row)=>row.id === me.id) : -1;
    if (index === -1) return {
        top: rows.slice(0, Math.min(5, rows.length)),
        gap: false,
        middle: []
    };
    const myRank = me?.rank ?? 0;
    if (myRank <= 3) {
        const top = rows.slice(0, Math.min(rows.length, Math.max(index + 2, 3)));
        return {
            top,
            gap: false,
            middle: []
        };
    }
    const first = rows[0];
    const start = Math.max(1, index - 1);
    const middle = rows.slice(start, Math.min(rows.length, index + 2));
    return {
        top: [
            first
        ],
        gap: true,
        middle: middle
    };
}
function trendIcon(trend) {
    if (trend > 0) return "▲";
    if (trend < 0) return "▼";
    return "—";
}
}),"[project]/app/elfTheme.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


// Theming: three full skins for the same 24-day machine.
//
// - christmas: the default in December 1st–25th (or ?mode=Christmas) — elves, trees, blizzards.
// - alces: ?mode=Alces — the Lodge Christmas: moose elves keep HPC clusters from exploding.
// - coal: ?mode=Coal or outside the festive window — Gilded-Age coal mining, no elves, and
//   blizzards become earthquakes.
//
// Mechanics never change with the theme: only nouns, hazards, weather names, satire and icons.
__turbopack_context__.s([
    "ALCES",
    ()=>ALCES,
    "CHRISTMAS",
    ()=>CHRISTMAS,
    "COAL",
    ()=>COAL,
    "THEMES",
    ()=>THEMES,
    "seasonDefault",
    ()=>seasonDefault,
    "useThemeFromMode",
    ()=>useThemeFromMode
]);
const ACHIEVEMENTS_DEFAULT = {
    elf_annihilator: "Elf Annihilator",
    disposable_workers: "Disposable Workers",
    scaling_upwards: "Scaling Upwards",
    true_tax_evader: "True Tax Evader",
    trees_500: "500 Christmas Trees",
    class_war_bourgeoisie: "Turns Out Class War Prioritises The Bourgeoisie",
    nothing_but_chains: "Nothing Left To Lose But Our Chains",
    bankruptcy: "Bankruptcy"
};
const CHRISTMAS = {
    id: "christmas",
    workerSingular: "elf",
    workerPlural: "elves",
    workerCaps: "Elves",
    workerIcon: "🧝",
    crewName: "crew",
    grounds: [
        {
            name: "The Woods",
            icon: "🌲",
            blurb: "Safe as houses, rain or snow."
        },
        {
            name: "The Forest",
            icon: "🌳",
            blurb: "A blizzard wipes the day's pay."
        },
        {
            name: "The Mountain",
            icon: "🏔️",
            blurb: "A blizzard kills every climber."
        }
    ],
    weather: {
        clear: {
            label: "Clear skies",
            icon: "☀️",
            note: "Full pay everywhere."
        },
        blast: {
            label: "Blizzard!",
            icon: "❄️",
            note: "The woods still pay. The forest pays nothing today."
        }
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
        clearTopLine: "every elf hauls a whole tree"
    },
    resultsTitle: "Santa is a capitalist 🎅💼",
    resultsSub: "The books close after 24 days. Cash is the only score that ever counted.",
    winnerLine: (name, cash)=>`Winner: ${name} — ${cash} of other families' joy.`,
    joeWinsLine: "Random Joe Incorporated wins by doing absolutely nothing. Let that one sink in.",
    landingTagline: "Twenty-four days. Twelve elves. Three grounds, one taxman, and a workforce with a long memory. Send crews, court the blizzard, and finish the season richer than everyone else — the elves themselves were never the point.",
    weatherReport: {
        clear: "Full pay everywhere. The mountain is open business — enjoy it while it lasts.",
        blast: "The woods still pay. The forest pays nothing today. Whatever crew was sent up the mountain…"
    },
    achievementNames: ACHIEVEMENTS_DEFAULT
};
const ALCES = {
    ...CHRISTMAS,
    id: "alces",
    workerSingular: "moose elf",
    workerPlural: "moose elves",
    workerCaps: "Moose elves",
    workerIcon: "🐂",
    grounds: [
        {
            name: "Small Jobs",
            icon: "🖥️",
            blurb: "Plods along in any weather."
        },
        {
            name: "Medium Jobs",
            icon: "📊",
            blurb: "An overheat fails the run, every time."
        },
        {
            name: "Large Jobs",
            icon: "🧨",
            blurb: "One overheat and the cluster explodes."
        }
    ],
    weather: {
        clear: {
            label: "Normal",
            icon: "✅",
            note: "Every queue runs at full pay."
        },
        blast: {
            label: "Overheat!",
            icon: "🔥",
            note: "Small jobs keep running. Medium jobs fail today."
        }
    },
    hazards: {
        deathLine: "caught in the explosion",
        blastMidLine: "the run failed — nothing to ship today",
        clearMidLine: "every moose elf ships the batch",
        clearTopLine: "every moose elf lands the whole job"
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
    winnerLine: (name, cash)=>`Winner: ${name} — ${cash} of shareholder value.`,
    joeWinsLine: "Random Joe Incorporated beat every HPC engineer by shipping zero code. Let that one sink in.",
    weatherReport: {
        clear: "Everything hums. Large jobs pay like a dream — this is exactly how data centres die.",
        blast: "Small jobs keep running. Medium jobs fail today. Whatever crew was waiting on the large jobs queue…"
    },
    achievementNames: {
        ...ACHIEVEMENTS_DEFAULT,
        elf_annihilator: "Moose Annihilator",
        trees_500: "500 Jobs Completed"
    }
};
const COAL = {
    id: "coal",
    landingTagline: "Twenty-four days. Twelve hands. Three workings, one revenue man, and a payroll that never learns. Load the carts, court the quake, and end the season richer than everyone else — the hands themselves were never the point.",
    workerSingular: "hand",
    workerPlural: "hands",
    workerCaps: "Hands",
    workerIcon: "⛏️",
    crewName: "crew",
    grounds: [
        {
            name: "The Outcrop",
            icon: "⛏️",
            blurb: "Safe if slow, in any weather."
        },
        {
            name: "The Deep Seam",
            icon: "🪨",
            blurb: "An earthquake buries the day's wage."
        },
        {
            name: "The Main Shaft",
            icon: "🏚️",
            blurb: "An earthquake takes every hand below."
        }
    ],
    weather: {
        clear: {
            label: "Fair morning",
            icon: "☀️",
            note: "Full wages everywhere."
        },
        blast: {
            label: "Earthquake!",
            icon: "🌍",
            note: "The outcrop still pays. The deep seam pays nothing today."
        }
    },
    hazards: {
        deathLine: "buried in the collapse",
        blastMidLine: "the seam collapsed — nothing out today",
        clearMidLine: "every hand loads two sleds",
        clearTopLine: "every hand brings up a full cart"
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
    winnerLine: (name, cash)=>`Winner: ${name} — ${cash} of somebody else's black lung.`,
    joeWinsLine: "Random Joe Incorporated out-earns every company man by sending no one underground. Let that one sink in.",
    weatherReport: {
        clear: "Full wages everywhere. The main shaft pays like a dream — while the ground holds.",
        blast: "The outcrop still pays. The deep seam pays nothing today. Whatever crew went down the main shaft…"
    },
    achievementNames: {
        ...ACHIEVEMENTS_DEFAULT,
        elf_annihilator: "No Hands Left",
        trees_500: "500 Tons Of Coal"
    }
};
const THEMES = {
    christmas: CHRISTMAS,
    alces: ALCES,
    coal: COAL
};
function seasonDefault(now = new Date()) {
    if (now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 25) return "christmas";
    return "coal";
}
function useThemeFromMode(mode, fallback = seasonDefault()) {
    const lowered = mode?.toLowerCase();
    const id = lowered === "alces" ? "alces" : lowered === "coal" ? "coal" : lowered === "christmas" ? "christmas" : null;
    return THEMES[id ?? fallback];
}
}),"[project]/app/elfTracker.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ElfTracker",
    ()=>ElfTracker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/app/elfClient.ts [app-ssr] (ecmascript) <locals>");
"use client";
;
;
;
;
;
// One tracker component, two worlds: hosts get the whistle and the controls; spectators get the
// exact same board with every control removed — a different portal and a different seat, so one
// can never dim the other.
function TimerChip({ view, serverNow }) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBeat"])(250);
    const left = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["secondsLeft"])(view.phaseEndsAt, serverNow);
    const stuck = view.phaseEndsAt > 8640000000000000; // results stage: no clock
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "chip text-[--color-gold]",
        children: stuck ? "Season closed" : `${left}s · ${__TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["PHASE_LABEL"][view.phase] ?? view.phase}`
    }, void 0, false, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 35,
        columnNumber: 5
    }, this);
}
function StatTile({ label, value, accent }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "panel-raised px-4 py-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-[0.7rem] font-bold uppercase tracking-widest text-[--color-muted]",
                children: label
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 44,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `mt-1 text-2xl font-black tabular-nums ${accent ?? "text-[--color-snow]"}`,
                children: value
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 45,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 43,
        columnNumber: 5
    }, this);
}
function LeaderboardRow({ row, theme, highlight }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `grid grid-cols-[2.2rem_1.3rem_1fr_auto] items-center gap-2 rounded-lg border px-3 py-2 sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem] ${highlight ? "border-[--color-gold]" : "border-[--color-line]"}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-sm font-black tabular-nums text-[--color-muted]",
                children: [
                    "#",
                    row.rank
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 53,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: `text-center text-xs ${row.trend > 0 ? "text-[--color-beryl]" : row.trend < 0 ? "text-[--color-danger]" : "text-[--color-muted]"}`,
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["trendIcon"])(row.trend)
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 54,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "truncate text-sm font-semibold",
                children: [
                    row.name,
                    row.isJoe ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip ml-2 text-[0.6rem] text-[--color-frost]",
                        children: "AFK"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 57,
                        columnNumber: 22
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 55,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-right text-sm font-bold tabular-nums text-[--color-gold]",
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(row.cash)
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 59,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums text-[--color-beryl] sm:block",
                children: row.earnedToday ? `+${row.earnedToday}` : "—"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 60,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums sm:block",
                children: [
                    theme.workerIcon,
                    " ",
                    row.elves
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 61,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums text-[--color-danger] sm:block",
                children: row.lostElves ? `💀 ${row.lostElves}` : "—"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 62,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 52,
        columnNumber: 5
    }, this);
}
function ElfTracker({ kind, code }) {
    const recentCode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useAnySeatCode"])(kind); // must stay hook-order stable; used only when no code is given
    const effectiveCode = code ?? recentCode ?? null;
    const seat = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useSeat"])(kind, effectiveCode);
    const theme = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"])();
    const { view, streamError, serverNow, setView } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useElfStream"])(seat ? {
        ...seat
    } : null);
    const { send, busy, notice } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useMove"])(seat?.code ?? "", seat?.token ?? "", (next)=>setView(next));
    const [copied, setCopied] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["applySeatFromUrl"])(), []);
    const stats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useMemo"])(()=>{
        if (!view) return null;
        const active = view.players.reduce((sum, row)=>sum + row.elves, 0);
        const lost = view.players.reduce((sum, row)=>sum + row.lostElves, 0);
        return {
            active,
            lost
        };
    }, [
        view
    ]);
    if (streamError && !view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel border-[--color-holly] p-6 text-center text-[--color-danger]",
                    children: streamError
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 88,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                    className: "btn-festive mt-4 block px-4 py-3 text-center font-bold",
                    href: "/",
                    children: "Back to the day-book"
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 89,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfTracker.tsx",
            lineNumber: 87,
            columnNumber: 7
        }, this);
    }
    if (!view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel p-6 text-[--color-muted]",
                    children: seat ? "Booting the tracker…" : `No ${kind} seat${effectiveCode ? ` at ${effectiveCode}` : ""} in this browser.`
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 99,
                    columnNumber: 9
                }, this),
                !seat ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "panel-raised mt-4 flex flex-col gap-3 p-5 text-sm",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-[--color-muted]",
                            children: kind === "host" ? "Open your own workshop, or if this game belongs to someone else, ride along as a spectator." : "Take a spectator seat for this game — name optional."
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 102,
                            columnNumber: 13
                        }, this),
                        kind === "spectator" && effectiveCode ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SpectateInline, {
                            code: effectiveCode
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 107,
                            columnNumber: 54
                        }, this) : null,
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            className: "btn-festive block px-4 py-3 text-center font-bold",
                            href: "/",
                            children: "To the day-book"
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 108,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 101,
                    columnNumber: 11
                }, this) : null
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfTracker.tsx",
            lineNumber: 98,
            columnNumber: 7
        }, this);
    }
    const isHost = view.role === "host";
    const canStart = isHost && view.stage === "lobby";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "panel flex flex-wrap items-center gap-3 p-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex-1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-2 text-xs uppercase tracking-widest text-[--color-muted]",
                                children: [
                                    kind === "host" ? "🛰️ Host tracker" : "👀 Spectator feed",
                                    " of ",
                                    view.hostName,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "chip",
                                        children: [
                                            view.spectators.length,
                                            " spectating · ",
                                            view.players.length,
                                            " players"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 126,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 124,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mt-1 text-3xl font-black tracking-[0.3em] text-[--color-gold]",
                                onClick: ()=>{
                                    navigator.clipboard?.writeText(view.code).then(()=>setCopied(true)).catch(()=>setCopied(false));
                                    setTimeout(()=>setCopied(false), 1200);
                                },
                                title: "Copy the workshop code",
                                children: view.code
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 128,
                                columnNumber: 11
                            }, this),
                            copied ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-beryl]",
                                children: "copied ✓"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 138,
                                columnNumber: 21
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 123,
                        columnNumber: 9
                    }, this),
                    view.stage === "running" || view.stage === "results" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(TimerChip, {
                        view: view,
                        serverNow: serverNow
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 140,
                        columnNumber: 65
                    }, this) : null,
                    canStart ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-6 py-3 text-lg font-black disabled:opacity-60",
                        disabled: busy,
                        onClick: ()=>send({
                                type: "start"
                            }),
                        children: "Blow the whistle 📣"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 142,
                        columnNumber: 11
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 122,
                columnNumber: 7
            }, this),
            notice ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel-raised border-[--color-holly] px-4 py-2 text-sm text-[--color-danger]",
                children: notice
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 148,
                columnNumber: 17
            }, this) : null,
            view.stage === "lobby" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "panel p-6 text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-2xl font-black",
                        children: [
                            "Workshop ",
                            view.code,
                            " is open"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 152,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mx-auto mt-2 max-w-xl text-sm text-[--color-muted]",
                        children: [
                            "Hand the code around — players clock on with ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("code", {
                                children: [
                                    "/player/",
                                    view.code
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 154,
                                columnNumber: 58
                            }, this),
                            " and a name; this feed is view-only unless you are the host. Random Joe Incorporated joins as player 256 the moment the whistle blows."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 153,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-4 flex flex-wrap justify-center gap-2",
                        children: [
                            view.players.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "chip",
                                    children: row.name
                                }, row.id, false, {
                                    fileName: "[project]/app/elfTracker.tsx",
                                    lineNumber: 160,
                                    columnNumber: 15
                                }, this)),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-frost]",
                                children: "+ Random Joe Incorporated (on start)"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 162,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 158,
                        columnNumber: 11
                    }, this),
                    !isHost && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-4 text-xs text-[--color-muted]",
                        children: "Waiting for the host to start the season."
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 164,
                        columnNumber: 23
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 151,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    view.stage === "results" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "panel p-6 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-5xl",
                                children: "🏆"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 170,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "mt-2 text-3xl font-black",
                                children: view.players[0]?.isJoe ? "The machine wins" : theme.winnerLine(view.players[0]?.name ?? "", (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.players[0]?.cash ?? 0))
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 171,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-1 text-sm text-[--color-muted]",
                                children: theme.resultsSub
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 174,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-3 flex flex-wrap justify-center gap-1",
                                children: view.players.flatMap((row)=>(view.achievements[row.id] ?? []).map((badge)=>`${row.name}: ${theme.achievementNames[badge] ?? badge}`)).map((line, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "chip text-[--color-frost]",
                                        children: [
                                            "🏆 ",
                                            line
                                        ]
                                    }, index, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 179,
                                        columnNumber: 19
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 175,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 169,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: "Day",
                                value: `${view.day} / 24`
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 186,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: `${theme.workerCaps} active`,
                                value: stats?.active.toLocaleString() ?? "0",
                                accent: "text-[--color-beryl]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 187,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: `${theme.workerCaps} lost overall`,
                                value: stats?.lost.toLocaleString() ?? "0",
                                accent: "text-[--color-danger]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 188,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: "Phase",
                                value: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["PHASE_LABEL"][view.phase] ?? view.phase,
                                accent: "text-[--color-frost]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 189,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 185,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid gap-4 lg:grid-cols-[1fr_360px]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                className: "panel p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mb-3 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                        children: "Live board"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 194,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "hidden gap-2 px-3 pb-1 text-[0.65rem] font-bold uppercase tracking-widest text-[--color-muted] sm:grid sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: "#"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 196,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {}, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 197,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: "crew"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 198,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "cash"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 199,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "today"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 200,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: theme.workerCaps
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 201,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "lost"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 202,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 195,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex flex-col gap-2",
                                        children: view.players.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(LeaderboardRow, {
                                                row: row,
                                                theme: theme,
                                                highlight: row.trend !== 0
                                            }, row.id, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 206,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 204,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 193,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                                className: "flex flex-col gap-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "panel p-4",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                className: "mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                                children: "Board news"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 213,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                className: "flex max-h-72 flex-col gap-2 overflow-y-auto text-xs leading-snug",
                                                children: [
                                                    view.history.map((entry, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                            className: "panel-raised px-3 py-2",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "font-bold text-[--color-beryl]",
                                                                    children: [
                                                                        "D",
                                                                        entry.day
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 217,
                                                                    columnNumber: 23
                                                                }, this),
                                                                " ",
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "font-bold",
                                                                    children: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["KIND_TITLES"][entry.kind] ?? entry.kind
                                                                }, void 0, false, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 218,
                                                                    columnNumber: 23
                                                                }, this),
                                                                " ",
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "text-[--color-muted]",
                                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["feedLine"])(entry, theme)
                                                                }, void 0, false, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 219,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, `${entry.at}-${index}`, true, {
                                                            fileName: "[project]/app/elfTracker.tsx",
                                                            lineNumber: 216,
                                                            columnNumber: 21
                                                        }, this)),
                                                    view.history.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        className: "text-[--color-muted]",
                                                        children: "Quiet so far."
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 222,
                                                        columnNumber: 48
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 214,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 212,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "panel p-4",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                className: "mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                                children: "The 24-day card"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 226,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                                                className: "grid grid-cols-6 gap-1 text-center text-[0.62rem]",
                                                children: view.schedule.map((entry)=>{
                                                    const isToday = entry.day === view.day && view.stage !== "results";
                                                    const past = entry.day < view.day && view.stage !== "results";
                                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        className: `rounded-md border px-1 py-1 ${isToday ? "border-[--color-gold] font-bold text-[--color-gold]" : past ? "border-none bg-black/30 text-[--color-muted]" : "border-[--color-line]"}`,
                                                        title: entry.label || "plain day",
                                                        children: [
                                                            entry.day,
                                                            entry.label ? "*" : ""
                                                        ]
                                                    }, entry.day, true, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 232,
                                                        columnNumber: 23
                                                    }, this);
                                                })
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 227,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "mt-2 text-[0.65rem] text-[--color-muted]",
                                                children: "* event day — lotto, market, break, taxman, strike, or the bonus."
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 243,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 225,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 211,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 192,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 167,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 121,
        columnNumber: 5
    }, this);
}
function SpectateInline({ code }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [name, setName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const spectate = async ()=>{
        setBusy(true);
        setError(null);
        try {
            const payload = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["postElf"])({
                action: "spectate",
                code,
                name: name.trim() || "Spectator"
            });
            if (!payload.playerToken) throw new Error("The tracker did not hand back a seat.");
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["saveSeat"])("spectator", code, payload.playerToken, name.trim() || "Spectator");
            router.push(`/spectator/${code}`);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "That did not go through.");
            setBusy(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex gap-2",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                className: "panel-raised w-full px-3 py-2 outline-none placeholder:text-[--color-muted]",
                placeholder: "Spectator name (optional)",
                value: name,
                onChange: (event)=>setName(event.target.value),
                maxLength: 24
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 273,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "btn-green shrink-0 px-4 py-2 font-bold disabled:opacity-60",
                disabled: busy,
                onClick: spectate,
                children: "Ride along 👀"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 280,
                columnNumber: 7
            }, this),
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "text-xs text-[--color-danger]",
                children: error
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 283,
                columnNumber: 16
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 272,
        columnNumber: 5
    }, this);
}
})];})()

//# sourceMappingURL=app_0ttlfs_-iyiki._.js.map