(()=>{"use strict";module.exports=["[project]/app/elfClient.ts [app-ssr] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([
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
    "resolveTheme",
    ()=>resolveTheme,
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
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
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
                return `🎲${data.face ?? "?"} ${weather.label} — paid out ${dollars(data.earned ?? 0)}${deaths > 0 ? ` · ${deaths} ${workers} lost at ${theme.topGround}` : ""}`;
            }
        case "lotto":
            {
                const winners = data.winners ?? 0;
                return `Lotto drew ${data.draw?.join(" · ")} — ${winners > 0 ? `${winners} split ${dollars(data.jackpotPot ?? 0)}` : "no jackpot"} · lower pot ${dollars(data.lowerPot ?? 0)} paid ${Math.round((data.multiplier ?? 1) * 100)}% of odds`;
            }
        case "strike":
            {
                const die = `🎲${data.face ?? "?"}${(data.face ?? 1) % 2 === 0 ? "" : " (odds)"}`;
                if (data.passed) return `🪧 ${die} Strike — days ${data.busyFrom}–${data.busyTo} lost for ${data.names.join(", ")}`;
                return `🤝 ${die} Strike wave ${data.wave + 1} fails — the ${workers} infight`;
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
                return caught ? `🚨 🎲${data.face ?? "?"} Inspection wave ${data.wave + 1}: the taxman caught the evaders` : `🕶️ 🎲${data.face ?? "?"} Inspection wave ${data.wave + 1}: every evader beat the IRS`;
            }
        case "hire":
            {
                const buyers = data.buyers ?? [];
                return `🧝 Market closed${buyers.length ? `: ${buyers.map((buyer)=>`${buyer.name} +${buyer.count}`).join(", ")}` : " — no takers"}`;
            }
        case "bonus":
            {
                return `🎄 Bonus: 🎲${data.theftFace ?? "?"} — ${data.givenCount ?? 0} paid · ${data.robbedCount ?? 0} crews robbed of ${dollars(data.robbedTotal ?? 0)}`;
            }
        case "path":
            {
                return `🪵 ${theme.grounds[2].name} opens — top pay, and a ${theme.hazardNoun} takes everyone there`;
            }
        case "rest":
            {
                return `😴 ${data.names?.length ?? ""} ${theme.workerPlural} sat the day out`.replace("  ", " ");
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
function resolveTheme(mode, fallback) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["THEMES"][mode ?? ""] ?? fallback;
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
/** The browser's seat at (role, code) — or, with no code given, its most recent seat of the role. */ // Seats are memoized per token: the pages key effects off the seat object, so a fresh object
// every render would tear down and re-open the live wire each tick (and exhaust Safari's
// per-host connection cap, freezing every button). One object per seat, always.
const emittedSeats = new Map();
function stableSeat(seat) {
    const key = `${seat.code}|${seat.token}`;
    const hit = emittedSeats.get(key);
    if (hit) return hit;
    emittedSeats.set(key, seat);
    return seat;
}
function useSeat(role, code, playerName) {
    const seatPresent = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, ()=>{
        const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
        return `${key}:${key in readBucket(role) ? "1" : "0"}`;
    }, ()=>"none");
    void seatPresent;
    const bucket = readBucket(role);
    const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
    const found = bucket[key];
    return found ? stableSeat(found) : null;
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
    const [staleBuild, setStaleBuild] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [streamError, setStreamError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const startedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])("");
    const offsetRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    // The wire is keyed on the seat's identity fields only: object identity may churn every
    // render (polls, timers, server frames) and the stream must not.
    const seatCode = session?.code ?? "";
    const seatToken = session?.token ?? "";
    const serverNow = ()=>Date.now() + offsetRef.current;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!seatCode || !seatToken) return;
        if (startedRef.current === `${seatCode}:${seatToken}`) return;
        startedRef.current = `${seatCode}:${seatToken}`;
        const baseUrl = `/api/elf/room?code=${encodeURIComponent(seatCode)}&playerToken=${encodeURIComponent(seatToken)}`;
        const readOnce = async ()=>{
            try {
                const response = await fetch(baseUrl, {
                    cache: "no-store"
                });
                if (!response.ok) return;
                const next = await response.json();
                offsetRef.current = next.serverNow - Date.now();
                setView(next);
                setStaleBuild(typeof next.build === "number" && next.build > __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GAME_BUILD"]);
            } catch  {
            // A missed poll is harmless; the next one is a second away.
            }
        };
        void readOnce();
        // The poller: every browser, every 800ms. Server-Sent Events were retired client-side —
        // one long-lived connection per tab gave Safari'ssix-socket pool a stranglehold on every
        // button; the 1-second poll carries the whole season without one.
        const poller = setInterval(()=>void readOnce(), 800);
        return ()=>{
            clearInterval(poller);
        };
    }, [
        seatCode,
        seatToken
    ]);
    return {
        view,
        streamError: streamError,
        serverNow,
        setView,
        staleBuild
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
}),"[project]/app/elfPlayerPortal.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "PlayerJoinPanel",
    ()=>PlayerJoinPanel,
    "PlayerPortal",
    ()=>PlayerPortal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/app/elfClient.ts [app-ssr] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-ssr] (ecmascript) <export GAME_BUILD as BUILD>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfCosts.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfDie$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/app/elfDie.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
// ── small shared bits ────────────────────────────────────────────────────────
function TimerBar({ view, serverNow, totalMs }) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBeat"])(200);
    const left = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["secondsLeft"])(view.phaseEndsAt, serverNow);
    const pct = Math.max(0, Math.min(100, left * 1000 / totalMs * 100));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex items-center gap-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "chip shrink-0 text-[--color-gold]",
                children: [
                    left,
                    "s"
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 37,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "timer-track flex-1",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "timer-fill",
                    style: {
                        width: `${Math.round(pct)}%`
                    }
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 39,
                    columnNumber: 9
                }, this)
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 38,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 36,
        columnNumber: 5
    }, this);
}
function RankRow({ row, highlight }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `flex items-center gap-2 rounded-lg border px-3 py-2 ${highlight ? "border-[--color-gold] bg-[rgba(244,201,93,0.08)]" : "border-[--color-line] bg-black/20"}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "w-8 text-center text-sm font-black text-[--color-muted]",
                children: [
                    "#",
                    row.rank
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 47,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "w-5 text-center text-xs text-[--color-muted]",
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["trendIcon"])(row.trend)
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 48,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "flex-1 truncate text-sm font-semibold",
                children: [
                    row.name,
                    row.isJoe ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip ml-2 text-[0.65rem] text-[--color-frost]",
                        children: "AFK default"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 51,
                        columnNumber: 22
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 49,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-sm font-bold tabular-nums text-[--color-gold]",
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(row.cash)
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 53,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 46,
        columnNumber: 5
    }, this);
}
function StandingsRail({ view, theme }) {
    const rail = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["rankRowsForRail"])(view);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
        className: "panel flex flex-col gap-3 p-4",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                children: "The board"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 61,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-col gap-2",
                children: [
                    rail.top.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RankRow, {
                            row: row,
                            highlight: row.id === view.me?.id
                        }, row.id, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 64,
                            columnNumber: 11
                        }, this)),
                    rail.gap && rail.top.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "text-center text-xs text-[--color-muted]",
                        children: "· · ·"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 66,
                        columnNumber: 44
                    }, this) : null,
                    rail.middle.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RankRow, {
                            row: row,
                            highlight: row.id === view.me?.id
                        }, row.id, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 68,
                            columnNumber: 11
                        }, this))
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 62,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-2 border-t border-[--color-line] pt-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: "text-xs font-bold uppercase tracking-widest text-[--color-muted]",
                        children: "Workshop wire"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 72,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "mt-2 flex max-h-44 flex-col gap-2 overflow-y-auto text-[0.72rem] leading-snug text-[--color-muted]",
                        children: view.history.slice(0, 6).map((entry, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[--color-beryl]",
                                        children: [
                                            "D",
                                            entry.day
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 76,
                                        columnNumber: 15
                                    }, this),
                                    " ",
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["feedLine"])(entry, theme)
                                ]
                            }, `${entry.at}-${index}`, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 75,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 73,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 71,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 60,
        columnNumber: 5
    }, this);
}
function Header({ view, theme, serverNow, totalMs }) {
    const phaseLabel = {
        allocate: "Allocation",
        send: "Marching out",
        weather: "Weather",
        settle: "Pay & returns",
        "event-choice": __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["KIND_TITLES"][view.event?.kind ?? ""] ?? "Event",
        "event-notice": __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["KIND_TITLES"][view.event?.kind ?? ""] ?? "Bulletin"
    };
    const nextEvent = view.schedule.find((entry)=>entry.day > view.day && entry.label);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "panel flex flex-wrap items-center gap-3 p-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-xl",
                children: "🧝"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 96,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "text-xs uppercase tracking-widest text-[--color-muted]",
                        children: [
                            "Day ",
                            view.day,
                            " of 24 · ",
                            phaseLabel[view.phase] ?? view.phase
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 98,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-baseline gap-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-2xl font-black tabular-nums text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.me?.cash ?? 0)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 100,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-sm text-[--color-muted]",
                                children: [
                                    theme.workerIcon,
                                    " ",
                                    view.me?.elves ?? 0,
                                    " ",
                                    theme.workerPlural
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 101,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-sm text-[--color-muted]",
                                children: [
                                    "rank #",
                                    view.me?.rank ?? "–"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 102,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 99,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 97,
                columnNumber: 7
            }, this),
            nextEvent ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "chip text-[--color-frost]",
                children: [
                    "Next: ",
                    nextEvent.label,
                    " (day ",
                    nextEvent.day,
                    ")"
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 105,
                columnNumber: 20
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "min-w-40 flex-1",
                children: view.stage === "running" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(TimerBar, {
                    view: view,
                    serverNow: serverNow,
                    totalMs: totalMs
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 107,
                    columnNumber: 37
                }, this) : null
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 106,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 95,
        columnNumber: 5
    }, this);
}
// ── animation stages ─────────────────────────────────────────────────────────
function MarchStage({ view, theme }) {
    const allocation = view.me?.allocation ?? {
        w: 0,
        f: 0,
        m: 0
    };
    const zones = theme.grounds.map((ground, index)=>({
            key: [
                "w",
                "f",
                "m"
            ][index],
            label: ground.name.replace(/^The /, ""),
            icon: ground.icon,
            crew: [
                allocation.w,
                allocation.f,
                allocation.m
            ][index],
            note: [
                3,
                4,
                5
            ][index] === 3 ? "$10 each" : [
                3,
                4,
                5
            ][index] === 4 ? "$20 each" : "$50 each"
        }));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel relative overflow-hidden p-6",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-center text-lg font-bold",
                children: [
                    "🥾 The ",
                    theme.workerPlural,
                    " march out…"
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 124,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-3 sm:grid-cols-3",
                children: zones.map((zone)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel-raised relative overflow-hidden p-4 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-3xl",
                                children: zone.icon
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 128,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-1 text-sm font-bold",
                                children: zone.label
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 129,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 text-2xl font-black tabular-nums",
                                children: zone.crew
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 130,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-xs text-[--color-muted]",
                                children: zone.crew > 0 ? zone.note : "nobody sent"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 131,
                                columnNumber: 13
                            }, this),
                            zone.crew > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "elf-march-dot absolute top-1/2 left-6 text-lg",
                                children: [
                                    theme.workerIcon,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "ml-1",
                                        children: theme.workerIcon
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 135,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "ml-1",
                                        children: theme.workerIcon
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 136,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 133,
                                columnNumber: 15
                            }, this) : null
                        ]
                    }, zone.key, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 127,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 125,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 123,
        columnNumber: 5
    }, this);
}
function WeatherStage({ view, theme }) {
    const weather = view.reveal?.weather ?? "clear";
    const face = view.reveal?.face ?? 1;
    const report = weather === "clear" ? theme.weather.clear : theme.weather.blast;
    const [landing, setLanding] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const timer = setTimeout(()=>setLanding(false), 700);
        return ()=>clearTimeout(timer);
    }, [
        view.day
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-6 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: "📡 Weather report"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 156,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "weather-card mt-4 rounded-2xl border border-[--color-line] p-8",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-center gap-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-7xl",
                                children: report.icon
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 159,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfDie$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ElfDie"], {
                                face: face
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 160,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 158,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-3 text-3xl font-black",
                        style: {
                            color: weather === "clear" ? "var(--color-gold)" : "var(--color-frost)",
                            opacity: landing ? 0.35 : 1
                        },
                        children: report.label
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 162,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                        style: {
                            opacity: landing ? 0.3 : 1
                        },
                        children: report.note
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 165,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 157,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 155,
        columnNumber: 5
    }, this);
}
function SettleStage({ view, theme }) {
    const reveal = view.reveal;
    const mine = reveal?.returns.find((entry)=>entry.id === view.me?.id);
    const busy = view.me?.busyToday ?? false;
    const weather = reveal?.weather ?? "clear";
    const clear = weather === "clear";
    const sent = mine?.sent ?? {
        w: 0,
        f: 0,
        m: 0
    };
    const zones = [
        {
            key: "w",
            label: theme.grounds[0].name,
            icon: theme.grounds[0].icon,
            crew: sent.w,
            hauls: Math.ceil(sent.w / 3),
            pay: sent.w * 10,
            line: "every " + theme.workerSingular + " hauls something, whatever the sky does"
        },
        {
            key: "f",
            label: theme.grounds[1].name,
            icon: theme.grounds[1].icon,
            crew: sent.f,
            hauls: sent.f * 2,
            pay: clear ? sent.f * 20 : 0,
            line: clear ? theme.hazards.clearMidLine : theme.hazards.blastMidLine,
            lost: 0
        },
        {
            key: "m",
            label: theme.grounds[2].name,
            icon: theme.grounds[2].icon,
            crew: sent.m,
            hauls: sent.m,
            pay: clear ? sent.m * 50 : 0,
            line: clear ? theme.hazards.clearTopLine : theme.hazards.deathLine,
            lost: !clear ? sent.m : 0
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "relative panel p-6",
        children: [
            sent.m > 0 && !clear ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "whiteout-fog",
                "aria-hidden": true
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 202,
                columnNumber: 31
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-center text-lg font-bold",
                children: busy ? `😴 Your ${theme.workerPlural} sat this day out — no wages, no risk` : clear ? `🛻 The ${theme.haulNoun} come back in` : `🌨️ The walk home is quiet`
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 203,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-3 sm:grid-cols-3",
                children: zones.map((zone)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel-raised relative overflow-hidden p-4 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-sm font-bold",
                                children: zone.label
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 211,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 flex min-h-14 items-center justify-center gap-1 text-xl",
                                children: zone.crew === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-xs text-[--color-muted]",
                                    children: "nobody sent"
                                }, void 0, false, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 214,
                                    columnNumber: 17
                                }, this) : Array.from({
                                    length: Math.min(zone.hauls, 10)
                                }, (_, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: zone.key === "m" && !clear ? "lost-elf" : "tree-haul",
                                        style: {
                                            animationDelay: `${index * 90}ms`
                                        },
                                        children: zone.key === "m" && !clear ? theme.workerIcon : zone.key === "m" ? theme.grounds[2].icon : zone.key === "f" ? theme.grounds[1].icon : theme.grounds[0].icon
                                    }, index, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 217,
                                        columnNumber: 19
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 212,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 text-xs text-[--color-muted]",
                                children: zone.line
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 227,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: `mt-1 text-lg font-bold tabular-nums ${zone.pay > 0 ? "text-[--color-beryl]" : "text-[--color-danger]"}`,
                                children: zone.crew > 0 ? `${zone.pay > 0 ? "+" : ""}${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(zone.pay)}` : "—"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 228,
                                columnNumber: 13
                            }, this),
                            !clear && zone.key === "m" && zone.crew > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-xs font-bold text-[--color-danger]",
                                children: [
                                    zone.crew,
                                    " ",
                                    zone.crew === 1 ? theme.workerSingular : theme.workerPlural,
                                    " ",
                                    theme.hazards.deathLine,
                                    " 💀"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 232,
                                columnNumber: 15
                            }, this) : null,
                            !clear && zone.key === "f" && zone.crew > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-xs text-[--color-frost]",
                                children: "they came back empty-handed"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 236,
                                columnNumber: 60
                            }, this) : null
                        ]
                    }, zone.key, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 210,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 208,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 text-center text-sm text-[--color-muted]",
                children: [
                    "Rest of the room: ",
                    reveal?.returns.filter((entry)=>entry.id !== view.me?.id).slice(0, 4).map((entry)=>`${entry.name} ${entry.busy ? "(off)" : entry.dead > 0 ? `−${entry.dead}💀` : `+$${entry.earned}`}`).join(" · ") || "—"
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 240,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 201,
        columnNumber: 5
    }, this);
}
// ── events ───────────────────────────────────────────────────────────────────
function LottoPanel({ view, send, busy }) {
    const [picks, setPicks] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [tickets, setTickets] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(view.me?.tickets ?? []);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const cash = view.me?.cash ?? 0;
    const locked = view.me?.locked ?? false;
    const sync = async (next)=>{
        const ok = await send({
            type: "tickets",
            combos: next
        });
        if (!ok) return false;
        setTickets(next);
        return true;
    };
    const addTicket = async ()=>{
        if (picks.length !== 3) return;
        setError(null);
        if (tickets.some((ticket)=>ticket.join(",") === [
                ...picks
            ].sort((a, b)=>a - b).join(","))) {
            setError("One player, one copy of each ticket.");
            return;
        }
        if ((tickets.length + 1) * __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TICKET_COST"] > cash) {
            setError("The ticket till says no — not that much cash.");
            return;
        }
        if (tickets.length + 1 > __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_TICKETS"]) {
            setError(`${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_TICKETS"]} tickets to a crew — that&rsquo;s the window.`);
            return;
        }
        const merged = [
            ...tickets,
            [
                ...picks
            ].sort((a, b)=>a - b)
        ];
        if (await sync(merged)) setPicks([]);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: "🎰 The Lotto"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 279,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-xs text-[--color-muted]",
                children: [
                    "Pick 3 of 1–9 per ticket, ",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_TICKETS"],
                    " a crew. Room draw tonight: 3 from the bag. 1 match pays $",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["LOTTO_MATCH1_PAY"],
                    " · 2 match $",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["LOTTO_MATCH2_PAY"],
                    " · match all 3 and split the jackpot. Every crew hears the same draw."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 280,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-3 flex flex-wrap gap-3 text-sm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Jackpot now: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.jackpot)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 285,
                                columnNumber: 45
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 285,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Lower pot: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(300 + view.lottoRevenue)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 286,
                                columnNumber: 43
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 286,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Your cash: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cash)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 287,
                                columnNumber: 43
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 287,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 284,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid grid-cols-3 gap-2 sm:w-64",
                children: [
                    1,
                    2,
                    3,
                    4,
                    5,
                    6,
                    7,
                    8,
                    9
                ].map((number)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: `py-3 text-lg font-black transition-colors ${picks.includes(number) ? "border-4 border-[--color-gold] bg-[rgba(244,201,93,0.28)] text-[--color-gold]" : "panel-raised text-[--color-snow]"}`,
                        onClick: ()=>setPicks((current)=>current.includes(number) ? current.filter((entry)=>entry !== number) : current.length < 3 ? [
                                    ...current,
                                    number
                                ].sort((a, b)=>a - b) : current),
                        children: number
                    }, number, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 291,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 289,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-3 flex flex-wrap items-center gap-3",
                children: [
                    locked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip text-[--color-beryl]",
                        children: "🔒 Your tickets are set — the draw is tonight"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 306,
                        columnNumber: 11
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: picks.length === 3 ? "btn-green px-4 py-2 font-bold" : "panel-raised px-4 py-2 font-bold text-[--color-muted]",
                        disabled: busy || picks.length !== 3,
                        onClick: addTicket,
                        children: picks.length === 3 ? `Add ticket (${__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TICKET_COST"]})` : `Pick ${3 - picks.length} more number${3 - picks.length === 1 ? "" : "s"}…`
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 308,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Tickets: ",
                            tickets.length,
                            "/",
                            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MAX_TICKETS"],
                            " · staked ",
                            (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(tickets.length * __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["TICKET_COST"])
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 316,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 304,
                columnNumber: 7
            }, this),
            tickets.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                className: "mt-3 flex flex-wrap gap-2 text-sm",
                children: tickets.map((ticket, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                        children: locked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "chip",
                            children: ticket.join(" · ")
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 323,
                            columnNumber: 17
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            className: "chip text-[--color-danger]",
                            disabled: busy,
                            onClick: ()=>{
                                const next = tickets.filter((_, position)=>position !== index);
                                sync(next);
                            },
                            children: [
                                ticket.join(" · "),
                                " ✕"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 325,
                            columnNumber: 17
                        }, this)
                    }, index, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 321,
                        columnNumber: 13
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 319,
                columnNumber: 9
            }, this) : null,
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-[--color-danger]",
                children: error
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 340,
                columnNumber: 16
            }, this) : null,
            locked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "panel-raised mt-4 w-full px-4 py-3 text-lg font-bold opacity-70",
                disabled: true,
                children: "Locked in — waiting for tonight’s draw 🎰"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 342,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "btn-festive mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60",
                disabled: busy,
                onClick: ()=>send({
                        type: "lock"
                    }),
                children: "Done shopping — lock the lotto window 🔒"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 346,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 278,
        columnNumber: 5
    }, this);
}
function HirePanel({ view, theme, send, busy }) {
    const locked = view.me?.locked ?? false;
    const [count, setCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const cash = view.me?.cash ?? 0;
    const cost = count * __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["HIRE_COST"];
    const tooRich = cost > cash;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: [
                    "🧝 ",
                    theme.marketName
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 365,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-xs text-[--color-muted]",
                children: [
                    "The market (which is totally not a slave trade) sells ",
                    theme.workerPlural,
                    " at $",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["HIRE_COST"],
                    " each. New hires join tomorrow’s ",
                    theme.crewName,
                    " and default to ",
                    theme.grounds[0].name.toLowerCase(),
                    "."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 366,
                columnNumber: 7
            }, this),
            locked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-[--color-muted]",
                children: "🔒 You have left the market. New hires are on tomorrow’s crew."
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 371,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 flex flex-wrap items-center gap-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "panel-raised px-4 py-2 text-xl font-black",
                        disabled: busy || count <= 0,
                        onClick: ()=>setCount(Math.max(0, count - 1)),
                        children: "−"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 374,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "min-w-16 text-center text-2xl font-black tabular-nums",
                        children: count
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 377,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "panel-raised px-4 py-2 text-xl font-black",
                        disabled: busy || cost + 25 > cash,
                        onClick: ()=>setCount(count + 1),
                        children: "+"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 378,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "chip disabled:opacity-50",
                        disabled: busy || cost + 125 > cash,
                        onClick: ()=>setCount(count + 5),
                        children: "+5"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 381,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "chip disabled:opacity-50",
                        disabled: busy || cost + 250 > cash,
                        onClick: ()=>setCount(count + 10),
                        children: "+10"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 384,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Cost: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: tooRich ? "text-[--color-danger]" : "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cost)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 387,
                                columnNumber: 40
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 387,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "You have: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cash)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 388,
                                columnNumber: 44
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 388,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 373,
                columnNumber: 9
            }, this),
            locked ? null : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-green mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60",
                        disabled: busy || count <= 0 || tooRich,
                        onClick: ()=>send({
                                type: "hire",
                                count
                            }).then((ok)=>ok ? setCount(0) : null),
                        children: [
                            "Sign ",
                            count || "the",
                            " ",
                            theme.workerSingular,
                            count === 1 ? "" : "s"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 393,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "panel-raised mt-2 w-full px-4 py-3 font-bold disabled:opacity-60",
                        disabled: busy,
                        onClick: ()=>send({
                                type: "lock"
                            }),
                        children: "Leave the market 🔒"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 400,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 392,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 364,
        columnNumber: 5
    }, this);
}
function BreakPanel({ view, theme, send, busy }) {
    const picked = view.me?.myPick ?? undefined;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: "☕ The crew demands a break"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 413,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-xs text-[--color-muted]",
                children: [
                    "“Too long without a day off,” says the shop steward. Grant it and the whole ",
                    theme.crewName,
                    " rests tomorrow (one lost day). Refuse and the ",
                    theme.workerPlural,
                    " vote on a strike: pass and you lose two days."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 414,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-3 sm:grid-cols-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-green px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "break",
                                pick: "given"
                            }),
                        children: "Grant the day off ☕"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 419,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "break",
                                pick: "refused"
                            }),
                        children: "Refuse — back to work 🧱 (50% strike vote)"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 422,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 418,
                columnNumber: 7
            }, this),
            picked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-center text-sm text-[--color-muted]",
                children: [
                    "You said: ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: picked === "given" ? "grant it" : "refuse"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 430,
                        columnNumber: 88
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 430,
                columnNumber: 17
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 412,
        columnNumber: 5
    }, this);
}
function TaxPanel({ view, theme, send, busy }) {
    const picked = view.me?.myPick ?? undefined;
    const rate = view.event?.wave === 0 ? 0.1 : 0.2;
    const cash = view.me?.cash ?? 0;
    const due = Math.floor(cash * rate);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: [
                    "💼 ",
                    theme.taxmanName,
                    " is coming"
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 441,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-xs text-[--color-muted]",
                children: [
                    "Pay ",
                    rate === 0.1 ? "10%" : "20%",
                    " of everything you hold right now and the inspector goes home. Refuse and an inspection may follow — a shared 33% catch roll for every evader in the room."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 442,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 flex flex-wrap gap-3 text-sm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Paying means: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-danger]",
                                children: [
                                    "−",
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(due)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 447,
                                columnNumber: 46
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 447,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "You hold: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cash)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 448,
                                columnNumber: 42
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 448,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 446,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-3 sm:grid-cols-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-green px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "tax",
                                pick: "paid"
                            }),
                        children: "Pay the man ✅"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 451,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "tax",
                                pick: "evaded"
                            }),
                        children: "Evade 🕶️ (roll for the inspector)"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 454,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 450,
                columnNumber: 7
            }, this),
            picked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-center text-sm text-[--color-muted]",
                children: [
                    "You said: ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: picked === "paid" ? "pay up" : "evade"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 458,
                        columnNumber: 88
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 458,
                columnNumber: 17
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 440,
        columnNumber: 5
    }, this);
}
function BonusPanel({ view, theme, send, busy }) {
    const picked = view.me?.myPick ?? undefined;
    const elves = view.me?.elves ?? 0;
    const cash = view.me?.cash ?? 0;
    const cost = elves * __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BONUS_GIVE_COST"];
    const breaks = view.me?.breaksGiven ?? 0;
    const robChance = breaks === 0 ? "95%" : breaks === 1 ? "50%" : "10%";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-lg font-bold",
                children: [
                    "🎄 ",
                    theme.bonusName.replace(/^the /, "The ")
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 471,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-xs text-[--color-muted]",
                children: [
                    "The ",
                    theme.workerPlural,
                    " want ",
                    theme.bonusName,
                    ". Pay $",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BONUS_GIVE_COST"],
                    " per living ",
                    theme.workerSingular,
                    " and nobody lifts your till tonight. Deny it and the public theft die decides: your odds of being robbed of $",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfCosts$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BONUS_ROB_PER_ELF"],
                    " per",
                    " ",
                    theme.workerSingular,
                    " sit at",
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        className: "text-[--color-danger]",
                        children: robChance
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 476,
                        columnNumber: 9
                    }, this),
                    " (you granted ",
                    breaks,
                    " of 2 breaks this season)."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 472,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 flex flex-wrap gap-3 text-sm",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Giving costs: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: cost > cash ? "text-[--color-danger]" : "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cost)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 479,
                                columnNumber: 46
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 479,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "You hold: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cash)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 480,
                                columnNumber: 42
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 480,
                        columnNumber: 9
                    }, this),
                    cost > cash ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip text-[--color-danger]",
                        children: "generosity now comes with a debt load — the receivers are standing by"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 481,
                        columnNumber: 24
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 478,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-3 sm:grid-cols-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-green px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "bonus",
                                pick: "given"
                            }),
                        children: cost > cash ? `Pay anyway — into debt 🎅 (${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(cost)} owing)` : "Pay the bonus 🎅"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 484,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-4 py-4 text-lg font-bold disabled:opacity-60",
                        disabled: busy || picked !== undefined,
                        onClick: ()=>send({
                                type: "bonus",
                                pick: "refused"
                            }),
                        children: "Deny them entirely 👑 (roll the dice)"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 487,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 483,
                columnNumber: 7
            }, this),
            picked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-center text-sm text-[--color-muted]",
                children: [
                    "You said: ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: picked === "given" ? "pay the bonus" : "deny it all"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 491,
                        columnNumber: 88
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 491,
                columnNumber: 17
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 470,
        columnNumber: 5
    }, this);
}
function NoticeScreen({ view, theme }) {
    const event = view.event;
    const data = event?.data ?? {};
    if (event?.kind === "lotto-result") {
        const draw = data.draw ?? [];
        const events = data.events ?? [];
        const mine = events.find((entry)=>entry.id === view.me?.id);
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "panel p-5 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "text-lg font-bold",
                    children: [
                        "🎰 Lottery draw: ",
                        draw.join(" · ")
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 504,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-3 flex justify-center gap-2",
                    children: draw.map((number)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "panel-raised text-3xl font-black tabular-nums",
                            children: number
                        }, number, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 507,
                            columnNumber: 13
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 505,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-4 grid gap-2 text-left text-sm sm:grid-cols-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            children: [
                                "Bag numbers: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: draw.join(", ")
                                }, void 0, false, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 512,
                                    columnNumber: 26
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 511,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            children: [
                                "Lower pot: ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(data.lowerPot ?? 0)
                                }, void 0, false, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 515,
                                    columnNumber: 24
                                }, this),
                                " · odds paid",
                                " ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                    children: [
                                        Math.round((data.multiplier ?? 1) * 100),
                                        "%"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 516,
                                    columnNumber: 13
                                }, this),
                                " ($50 → ",
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(data.paid2 ?? 0),
                                ", $15 →",
                                " ",
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(data.paid1 ?? 0),
                                ")"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 514,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 510,
                    columnNumber: 9
                }, this),
                mine ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "panel-raised mt-4 p-3 text-sm",
                    children: [
                        "Your ",
                        mine.tickets,
                        " tickets: ",
                        mine.m3,
                        "× 3-match · ",
                        mine.m2,
                        "× 2-match · ",
                        mine.m1,
                        "× 1-match →",
                        " ",
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                            className: "text-[--color-gold]",
                            children: mine.won > 0 ? `+${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(mine.won)}` : "nothing"
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 523,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 521,
                    columnNumber: 11
                }, this) : null,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                    className: "mt-3 max-h-40 overflow-y-auto text-left text-xs text-[--color-muted]",
                    children: events.filter((entry)=>entry.won > 0).map((entry)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                            children: [
                                entry.name,
                                ": +",
                                (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(entry.won),
                                " (",
                                entry.m3,
                                "×3, ",
                                entry.m2,
                                "×2, ",
                                entry.m1,
                                "×1)"
                            ]
                        }, entry.id, true, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 530,
                            columnNumber: 15
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 526,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 503,
            columnNumber: 7
        }, this);
    }
    if (event?.kind === "strike") {
        const passed = Boolean(data.passed);
        const face = data.face ?? 1;
        const minePicked = data.picks?.[view.me?.id ?? ""];
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "panel p-5 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex justify-center",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfDie$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ElfDie"], {
                        face: face,
                        size: "h-16 w-16"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 544,
                        columnNumber: 46
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 544,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "mt-2 text-2xl font-black",
                    children: passed ? "The strike vote passes" : "The elves infight"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 545,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                    children: minePicked === "given" ? `🎲${face} — ${passed ? `the strike was real: days ${data.busyFrom}–${data.busyTo} lost for the refusers. Your crew was already resting — nicely held.` : "the walkout stalled: you could have held your ground — refusing would have been free this time."}` : passed ? `Days ${data.busyFrom}–${data.busyTo} are lost: ${data.players}. No wages, no risk — the picket line is peaceful but expensive.` : `The walkout stalls in committee. ${data.players} keep working through to the next event — the grudge is banked for the finale.`
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 546,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 543,
            columnNumber: 7
        }, this);
    }
    if (event?.kind === "inspect") {
        const caught = Boolean(data.caught);
        const face = data.face ?? 3;
        const minePicked = data.picks?.[view.me?.id ?? ""];
        const outcomes = data.outcomes ?? [];
        const mine = view.me ? outcomes.find((entry)=>entry.name === view.me?.name) : undefined;
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "panel p-5 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex justify-center",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfDie$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ElfDie"], {
                        face: face,
                        size: "h-16 w-16"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 564,
                        columnNumber: 46
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 564,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "mt-2 text-2xl font-black",
                    children: caught ? "Caught evading" : "You beat the IRS"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 565,
                    columnNumber: 9
                }, this),
                caught ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-sm text-[--color-muted]",
                            children: mine ? `The taxman took ${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(mine.fined)} (fine at ${Math.round((mine.rate ?? 0) * 100)}%).` : "The taxman caught the evaders in the room."
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 568,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                            className: "mt-2 text-left text-xs text-[--color-muted]",
                            children: outcomes.map((entry, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                    children: [
                                        entry.name,
                                        ": −",
                                        (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(entry.fined)
                                    ]
                                }, index, true, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 573,
                                    columnNumber: 17
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 571,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 567,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-sm text-[--color-muted]",
                    children: minePicked === "paid" ? `🎲${face} — he never came. You could have held your ground with the cash you folded away.` : "The inspector left with a receipt and no evidence. Every evader keeps their cash — the satire writes itself."
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 578,
                    columnNumber: 11
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 563,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-6xl",
                children: event?.kind === "path" ? "🥾" : "📣"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 589,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "mt-2 text-2xl font-black",
                children: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["KIND_TITLES"][event?.kind ?? ""] ?? "Bulletin"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 590,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                children: event?.kind === "path" ? `${theme.grounds[2].name} opens tomorrow — top pay in fine weather, and a ${theme.hazardNoun} takes every single ${theme.workerSingular} up there. Choose carefully.` : "Hold tight…"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 591,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 588,
        columnNumber: 5
    }, this);
}
// ── results ──────────────────────────────────────────────────────────────────
function ResultsScreen({ view, theme }) {
    const rows = view.players;
    const medal = [
        "🥇",
        "🥈",
        "🥉"
    ];
    const data = view.event?.data ?? {};
    const winner = rows[0];
    if (data.revolution) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
            className: "panel p-6 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "text-6xl",
                    children: "🚩"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 608,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                    className: "mt-2 text-4xl font-black text-[--color-frost]",
                    children: "Communist revolution destroys capitalist enterprise"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 609,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "mx-auto mt-3 max-w-md text-sm text-[--color-muted]",
                    children: "Every crew was fired and the means of production seized. Nobody wins; nobody loses; everybody pays — according to their needs. The elves unionise at dawn and demand the woods."
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 610,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 607,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-6 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "text-3xl font-black",
                children: theme.resultsTitle
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 619,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-1 text-sm text-[--color-muted]",
                children: theme.resultsSub
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 620,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-5 grid gap-3 sm:grid-cols-3",
                children: rows.slice(0, 3).map((row, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "podium-step panel-raised p-4",
                        style: {
                            animationDelay: `${index * 140}ms`
                        },
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-4xl",
                                children: medal[index]
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 624,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-1 text-lg font-black",
                                children: [
                                    row.name,
                                    row.isJoe ? " (AFK)" : ""
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 625,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-xl font-black tabular-nums text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(row.cash)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 626,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-xs text-[--color-muted]",
                                children: [
                                    row.elves,
                                    " ",
                                    theme.workerPlural,
                                    " survived · ",
                                    row.lostElves,
                                    " ",
                                    theme.haulIcon ? "lost" : "lost"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 627,
                                columnNumber: 13
                            }, this)
                        ]
                    }, row.id, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 623,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 621,
                columnNumber: 7
            }, this),
            winner?.isJoe ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm font-bold text-[--color-frost]",
                children: theme.joeWinsLine
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 631,
                columnNumber: 24
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-sm text-[--color-muted]",
                children: [
                    "Winner: ",
                    winner?.name
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 631,
                columnNumber: 109
            }, this),
            (data.robbed?.length ?? 0) > 0 || (data.given?.length ?? 0) > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "panel-raised mt-4 p-3 text-left text-xs",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                        children: "Christmas Eve ledger."
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 634,
                        columnNumber: 11
                    }, this),
                    " ",
                    data.given?.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                        children: [
                            "Paid bonuses: ",
                            data.given.map((entry)=>`${entry.name} (${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(-entry.amount)})`).join(", "),
                            ". "
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 635,
                        columnNumber: 33
                    }, this) : null,
                    data.robbed?.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                        children: [
                            "Robbed: ",
                            data.robbed.map((entry)=>`${entry.name} (${(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(-entry.amount)}${entry.breaks !== undefined ? `, ${entry.breaks} breaks` : ""})`).join(", ")
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 636,
                        columnNumber: 34
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 633,
                columnNumber: 9
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 flex flex-col gap-2",
                children: rows.map((row)=>{
                    const badges = view.achievements[row.id] ?? [];
                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(RankRow, {
                                row: row,
                                highlight: row.id === view.me?.id
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 644,
                                columnNumber: 15
                            }, this),
                            badges.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-1 flex flex-wrap gap-1 pl-10 text-[0.68rem]",
                                children: badges.map((badge)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "chip text-[--color-frost]",
                                        children: [
                                            "🏆 ",
                                            (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["achievementName"])(badge, theme)
                                        ]
                                    }, badge, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 648,
                                        columnNumber: 21
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 646,
                                columnNumber: 17
                            }, this) : null
                        ]
                    }, row.id, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 643,
                        columnNumber: 13
                    }, this);
                })
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 639,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 618,
        columnNumber: 5
    }, this);
}
// ── allocation board ─────────────────────────────────────────────────────────
const MAX_MOUNTAIN_DAY = 6;
function AllocationBoard({ view, theme, send, busy }) {
    const me = view.me;
    const total = me?.elves ?? 0;
    const mountainOpen = view.day >= MAX_MOUNTAIN_DAY;
    // The parent mounts this component once per day/lock state (keyed there), so the seed
    // only ever reads the allocation that opened the step. Edits stay local until posted.
    const [allocation, setAllocation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(()=>{
        const source = me?.allocation ?? {
            w: 0,
            f: 0,
            m: 0
        };
        return {
            w: source.w,
            f: source.f,
            m: mountainOpen ? source.m : 0
        };
    });
    const assigned = allocation.w + allocation.f + allocation.m;
    const clearPay = allocation.w * 10 + allocation.f * 20 + allocation.m * 50;
    const blizzardPay = allocation.w * 10;
    const zones = theme.grounds.map((ground, index)=>({
            key: [
                "w",
                "f",
                "m"
            ][index],
            icon: ground.icon,
            label: ground.name,
            rate: [
                3,
                4,
                5
            ][index] === 3 ? "$10 each" : [
                3,
                4,
                5
            ][index] === 4 ? "$20 each" : "$50 each",
            note: ground.blurb
        }));
    const push = async (next)=>{
        setAllocation(next);
        await send({
            type: "allocate",
            ...next
        });
    };
    const adjust = (key, delta)=>{
        const room = total - assigned;
        if (delta > 0 && room <= 0) return;
        const next = {
            ...allocation,
            [key]: Math.max(0, allocation[key] + delta)
        };
        if (next.w + next.f + next.m > total) return;
        push(next);
    };
    const allTo = (key)=>{
        const next = key === "m" && !mountainOpen ? {
            w: total,
            f: 0,
            m: 0
        } : key === "w" ? {
            w: total,
            f: 0,
            m: 0
        } : key === "f" ? {
            w: 0,
            f: total,
            m: 0
        } : {
            w: 0,
            f: 0,
            m: total
        };
        push(next);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-5",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-wrap items-center justify-between gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-lg font-bold",
                        children: [
                            "🧭 Send your ",
                            theme.workerPlural,
                            " (",
                            total,
                            ")"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 699,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip",
                                children: [
                                    "Assigned ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                        className: assigned === total ? "text-[--color-beryl]" : "text-[--color-gold]",
                                        children: [
                                            assigned,
                                            "/",
                                            total
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 702,
                                        columnNumber: 22
                                    }, this),
                                    total - assigned > 0 ? ` · ${total - assigned} default to ${theme.grounds[0].name.toLowerCase()}` : ""
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 701,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "chip disabled:opacity-50",
                                disabled: busy || assigned === 0,
                                onClick: ()=>push({
                                        w: 0,
                                        f: 0,
                                        m: 0
                                    }),
                                children: "Clear ✕"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 705,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 700,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 698,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-4",
                children: zones.map((zone)=>{
                    const disabled = zone.key === "m" && !mountainOpen;
                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: `ground-card panel-raised p-4 ${!disabled && allocation[zone.key] > 0 ? "active" : ""}`,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-3xl",
                                        children: zone.icon
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 720,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex-1",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "font-bold",
                                                children: zone.label
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 722,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "text-xs text-[--color-muted]",
                                                children: disabled ? `${zone.label} opens after day 5.` : zone.note
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 723,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 721,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "text-right",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "text-2xl font-black tabular-nums",
                                                children: allocation[zone.key]
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 726,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "text-xs text-[--color-muted]",
                                                children: zone.rate
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 727,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 725,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 719,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-3 flex items-center gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "panel-raised h-12 flex-1 text-2xl font-black disabled:opacity-50",
                                        disabled: busy || allocation[zone.key] <= 0 || disabled,
                                        onClick: ()=>adjust(zone.key, -1),
                                        children: "−"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 731,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "panel-raised h-12 flex-1 text-2xl font-black disabled:opacity-50",
                                        disabled: busy || disabled || assigned >= total,
                                        onClick: ()=>adjust(zone.key, +1),
                                        children: "+"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 734,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "chip h-12 px-4 text-sm font-bold disabled:opacity-50",
                                        disabled: busy || disabled || assigned >= total,
                                        onClick: ()=>allTo(zone.key),
                                        children: "All in"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 737,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 730,
                                columnNumber: 15
                            }, this)
                        ]
                    }, zone.key, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 718,
                        columnNumber: 13
                    }, this);
                })
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 714,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-4 grid gap-2 text-sm sm:grid-cols-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel-raised flex items-center gap-3 px-4 py-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: [
                                    theme.weather.clear.icon,
                                    " ",
                                    theme.weather.clear.label
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 747,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "ml-auto text-[--color-gold]",
                                children: [
                                    "+",
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(clearPay)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 748,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 746,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel-raised flex items-center gap-3 px-4 py-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: [
                                    theme.weather.blast.icon,
                                    " ",
                                    theme.weather.blast.label
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 751,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "ml-auto text-[--color-gold]",
                                children: [
                                    "+",
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(blizzardPay)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 752,
                                columnNumber: 11
                            }, this),
                            allocation.m > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-danger]",
                                children: [
                                    allocation.m,
                                    " lost at ",
                                    theme.topGround
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 753,
                                columnNumber: 31
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 750,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 745,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "btn-festive mt-4 w-full px-4 py-4 text-lg font-bold disabled:opacity-60",
                disabled: busy || me?.locked || assigned < total,
                onClick: ()=>send({
                        type: "lock"
                    }),
                children: me?.locked ? `Locked in — the ${theme.crewName} waits for the bell` : assigned < total ? `Assign ${total - assigned} more to lock…` : `Lock in & march the ${theme.crewName} 🔔`
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 756,
                columnNumber: 7
            }, this),
            me?.locked ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-2 text-center text-xs text-[--color-muted]",
                children: "Plan locked. Weather decides the rest."
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 767,
                columnNumber: 21
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 697,
        columnNumber: 5
    }, this);
}
function BusyDayCard({ view, theme }) {
    const strike = (view.me?.busyDays ?? []).includes(view.day);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "panel p-6 text-center",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-6xl",
                children: strike ? "🪧" : "☕"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 775,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                className: "mt-2 text-2xl font-black",
                children: strike ? `Your ${theme.crewName} is on the picket line` : `Your ${theme.workerPlural} have the day off`
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 776,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                children: strike ? "No work today — day granted, strike called, the board decides. No income, no risk." : "The break you granted earlier covers today. No income, no risk."
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 777,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-3 flex flex-wrap justify-center gap-2 text-xs",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Cash: ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.me?.cash ?? 0)
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 783,
                                columnNumber: 38
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 783,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip",
                        children: [
                            "Elves: ",
                            view.me?.elves ?? 0
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 784,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 782,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 774,
        columnNumber: 5
    }, this);
}
// ── the page ─────────────────────────────────────────────────────────────────
function safeDecode(playerId) {
    if (!playerId) return null;
    try {
        return decodeURIComponent(playerId);
    } catch  {
        return playerId;
    }
}
const DWELL = {
    allocate: 30000,
    "event-choice": 30000,
    "event-notice": 6000,
    send: 1600,
    weather: 2400,
    settle: 3600
};
function nextMarketDay(day, schedule) {
    const next = schedule.find((entry)=>entry.day > day && entry.label.includes("market"));
    return next ? `day ${next.day}` : "never again";
}
function PlayerPortal({ code, playerId }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const playerName = safeDecode(playerId);
    const seat = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useSeat"])("player", code, playerName);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["applySeatFromUrl"])(), []);
    // A fresh browser with a named player link clocks itself on while the lobby is open. One
    // attempt per (game, name); the result surfaces through the seat store and the error state.
    const [joinError, setJoinError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [joinDone, setJoinDone] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const attemptedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const target = code && playerName ? `${code}:${playerName}` : null;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!target || attemptedRef.current === target || seat) return;
        attemptedRef.current = target;
        (async ()=>{
            try {
                const payload = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["postElf"])({
                    action: "join",
                    code,
                    name: playerName
                });
                if (!payload.playerToken) throw new Error("The workshop did not hand back a seat.");
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["saveSeat"])("player", code, payload.playerToken, playerName);
            } catch (caught) {
                setJoinError(caught instanceof Error ? caught.message : "Could not clock on.");
            } finally{
                setJoinDone(true);
            }
        })();
    }, [
        target,
        seat,
        code,
        playerName
    ]);
    const { view, streamError, serverNow, setView, staleBuild } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useElfStream"])(seat);
    const boardTheme = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"])();
    const theme = view ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["resolveTheme"])(view.theme, boardTheme) : boardTheme;
    // The stream carries most updates; moves re-apply immediately so locks feel instant.
    const apply = (next)=>setView(next);
    const { send, busy, notice } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useMove"])(seat?.code ?? "", seat?.token ?? "", apply);
    if (joinError !== null && !view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto w-full max-w-5xl px-4 py-16",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel border-[--color-holly] p-6 text-center text-[--color-danger]",
                    children: joinError ?? "Could not clock on."
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 839,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-4 grid gap-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            className: "btn-green block px-4 py-3 text-center font-bold",
                            href: `/spectator/${code ?? ""}`,
                            children: "Ride along as a spectator 👀"
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 841,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            className: "panel-raised block px-4 py-3 text-center font-bold",
                            href: "/",
                            children: "Back to the day-book"
                        }, void 0, false, {
                            fileName: "[project]/app/elfPlayerPortal.tsx",
                            lineNumber: 844,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 840,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 838,
            columnNumber: 7
        }, this);
    }
    if (!view && target && joinDone && joinError === null) {
        // attempted but the seat store still shows nothing: the join was refused earlier in the run
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto w-full max-w-5xl px-4 py-16 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel p-6 text-[--color-muted]",
                    children: [
                        "Clocks are closed at ",
                        code,
                        " — the game may be running. Watch instead:"
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 855,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                    className: "btn-green mt-4 block px-4 py-3 text-center font-bold",
                    href: `/spectator/${code}`,
                    children: "Spectator feed 👀"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 858,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 854,
            columnNumber: 7
        }, this);
    }
    if (!view && target) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16 text-center",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel p-6 text-[--color-muted]",
                children: playerName ? `Clocking ${playerName} on… 🧝` : "Warming up the workshop…"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 867,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 866,
            columnNumber: 7
        }, this);
    }
    if (!view && streamError) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-4 px-4 py-16",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel p-6 text-center text-[--color-danger]",
                    children: streamError
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 874,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                    className: "btn-festive px-4 py-3 text-center font-bold",
                    href: "/",
                    children: "Back to the day-book"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 875,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 873,
            columnNumber: 7
        }, this);
    }
    if (!view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16 text-center",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel p-6 text-[--color-muted]",
                children: "Warming up the workshop… 🧝"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 884,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 883,
            columnNumber: 7
        }, this);
    }
    if (!view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16 text-center",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel p-6 text-[--color-muted]",
                children: "Warming up the workshop… 🧝"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 891,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 890,
            columnNumber: 7
        }, this);
    }
    if (view.role !== "player") {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto max-w-md px-4 py-16",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel p-6 text-center",
                    children: [
                        "This seat is a ",
                        view.role === "host" ? "host" : "spectator",
                        " seat — the tracker lives here:"
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 898,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                    className: "btn-festive mt-4 block px-4 py-3 text-center font-bold",
                    href: "/host",
                    children: "Open the tracker"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 901,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    className: "panel-raised mt-3 w-full px-4 py-3",
                    onClick: ()=>{
                        if (seat) (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["clearSeat"])("player", seat.code, seat.name);
                        router.push("/");
                    },
                    children: "Sign out"
                }, void 0, false, {
                    fileName: "[project]/app/elfPlayerPortal.tsx",
                    lineNumber: 904,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfPlayerPortal.tsx",
            lineNumber: 897,
            columnNumber: 7
        }, this);
    }
    const isFinale = view.stage === "results";
    const event = view.event;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "relative z-10 mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6",
        children: [
            staleBuild ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel fixed inset-x-3 top-2 z-50 flex flex-wrap items-center justify-center gap-3 border-[--color-gold] px-4 py-2 text-sm text-[--color-gold]",
                children: [
                    "⚠️ The workshop has updated past this page.",
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-3 py-1 text-xs font-bold",
                        onClick: ()=>location.reload(),
                        children: "Reload for the fixes"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 923,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 921,
                columnNumber: 9
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(Header, {
                view: view,
                theme: theme,
                serverNow: serverNow,
                totalMs: DWELL[view.phase] ?? 30000
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 929,
                columnNumber: 7
            }, this),
            view.awaitingDice ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel-raised px-4 py-2 text-center text-sm text-[--color-gold]",
                children: [
                    "🎲 The shop floor is holding — the host is rolling real dice for the ",
                    view.awaitingDice.kind === "weather" ? "weather" : view.awaitingDice.kind,
                    "."
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 931,
                columnNumber: 9
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "text-center text-[0.6rem] text-[--color-muted]",
                children: [
                    "build ",
                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__["BUILD"]
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 935,
                columnNumber: 7
            }, this),
            notice ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel-raised border-[--color-holly] px-4 py-2 text-sm text-[--color-danger]",
                children: notice
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 937,
                columnNumber: 9
            }, this) : null,
            isFinale ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(ResultsScreen, {
                view: view,
                theme: theme
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 940,
                columnNumber: 9
            }, this) : view.stage === "lobby" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "panel p-6 text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-2xl font-black",
                        children: [
                            "Welcome, ",
                            view.playerName,
                            " 🧝"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 943,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-2 text-sm text-[--color-muted]",
                        children: [
                            "In the workshop. Code ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                className: "text-[--color-gold]",
                                children: view.code
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 945,
                                columnNumber: 35
                            }, this),
                            ". The boss (",
                            view.hostName,
                            ") blows the whistle when everyone is in. Random Joe Incorporated joins automatically and never lifts a finger above the default — the shareholders love him for it."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 944,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-4 flex flex-wrap justify-center gap-2",
                        children: [
                            view.players.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "chip",
                                    children: row.name
                                }, row.id, false, {
                                    fileName: "[project]/app/elfPlayerPortal.tsx",
                                    lineNumber: 951,
                                    columnNumber: 15
                                }, this)),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-frost]",
                                children: "+ Random Joe Incorporated"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 953,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 949,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 942,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "grid gap-4 lg:grid-cols-[1fr_300px]",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-col gap-4",
                        children: [
                            view.phase === "allocate" && (view.me?.elves ?? 0) === 0 && !view.me?.busyToday ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                className: "panel p-6 text-center",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "text-6xl",
                                        children: "💀"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 961,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mt-2 text-2xl font-black",
                                        children: "Your workforce is gone"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 962,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                                        children: [
                                            "Not a ",
                                            theme.workerSingular,
                                            " left on payroll — ",
                                            theme.grounds[0].name.toLowerCase(),
                                            " pay still needs ",
                                            theme.workerPlural,
                                            ". The market is your only hope; the revolution is your only friend."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 963,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mt-3 flex flex-wrap justify-center gap-2 text-xs",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "chip",
                                                children: [
                                                    "Cash: ",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                        className: "text-[--color-gold]",
                                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.me?.cash ?? 0)
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                                        lineNumber: 968,
                                                        columnNumber: 48
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 968,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "chip",
                                                children: [
                                                    "Next market: ",
                                                    nextMarketDay(view.day, view.schedule)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 969,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 967,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 960,
                                columnNumber: 15
                            }, this) : view.phase === "allocate" ? view.me?.busyToday ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(BusyDayCard, {
                                view: view,
                                theme: theme
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 974,
                                columnNumber: 17
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(AllocationBoard, {
                                view: view,
                                theme: theme,
                                send: send,
                                busy: busy
                            }, `${view.day}:${view.me?.locked ? "locked" : "open"}`, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 976,
                                columnNumber: 17
                            }, this) : null,
                            view.phase === "send" ? view.me?.busyToday ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                className: "panel p-6 text-center",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "text-6xl",
                                        children: "😴"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 988,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mt-2 text-2xl font-black",
                                        children: "The crew is off the clock"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 989,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "mx-auto mt-2 max-w-md text-sm text-[--color-muted]",
                                        children: [
                                            "Your ",
                                            theme.workerPlural,
                                            " stay in this morning — no wages, no risk while the day runs without them."
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 990,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mt-3 flex flex-wrap justify-center gap-2 text-xs",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "chip",
                                                children: [
                                                    theme.workerIcon,
                                                    " ",
                                                    view.me?.elves ?? 0,
                                                    " at home"
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 994,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "chip",
                                                children: [
                                                    "Cash: ",
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("b", {
                                                        className: "text-[--color-gold]",
                                                        children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.me?.cash ?? 0)
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                                        lineNumber: 995,
                                                        columnNumber: 50
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                                lineNumber: 995,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 993,
                                        columnNumber: 19
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 987,
                                columnNumber: 17
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(MarchStage, {
                                view: view,
                                theme: theme
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 999,
                                columnNumber: 17
                            }, this) : null,
                            view.phase === "weather" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(WeatherStage, {
                                view: view,
                                theme: theme
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1002,
                                columnNumber: 41
                            }, this) : null,
                            view.phase === "settle" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(SettleStage, {
                                view: view,
                                theme: theme
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1003,
                                columnNumber: 40
                            }, this) : null,
                            view.phase === "event-choice" && event ? event.kind === "lotto-choice" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(LottoPanel, {
                                view: view,
                                send: send,
                                busy: busy
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1005,
                                columnNumber: 47
                            }, this) : event.kind === "hire" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(HirePanel, {
                                view: view,
                                theme: theme,
                                send: send,
                                busy: busy
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1006,
                                columnNumber: 39
                            }, this) : event.kind === "break" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(BreakPanel, {
                                view: view,
                                theme: theme,
                                send: send,
                                busy: busy
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1007,
                                columnNumber: 40
                            }, this) : event.kind === "tax" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(TaxPanel, {
                                view: view,
                                theme: theme,
                                send: send,
                                busy: busy
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1008,
                                columnNumber: 38
                            }, this) : event.kind === "bonus" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(BonusPanel, {
                                view: view,
                                theme: theme,
                                send: send,
                                busy: busy
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1009,
                                columnNumber: 40
                            }, this) : null : null,
                            view.phase === "event-notice" && event ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(NoticeScreen, {
                                view: view,
                                theme: theme
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1011,
                                columnNumber: 55
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 958,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(StandingsRail, {
                        view: view,
                        theme: theme
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1013,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 957,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("footer", {
                className: "pb-6 text-center text-[0.7rem] text-[--color-muted]",
                children: seat?.name ? `Clocked on as ${seat.name}` : null
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 1016,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 919,
        columnNumber: 5
    }, this);
}
function PlayerJoinPanel({ code }) {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [name, setName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const seated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$locals$3e$__["usePlayerSeats"])(code);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "relative z-10 mx-auto max-w-md px-4 py-16",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "panel p-6 text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-2xl font-black",
                        children: [
                            "Clock on at ",
                            code
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1029,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-2 text-sm text-[--color-muted]",
                        children: "Your name becomes your seat on this browser."
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1030,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        className: "panel-raised mt-4 w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]",
                        placeholder: "Crew name",
                        value: name,
                        onChange: (event)=>setName(event.target.value),
                        maxLength: 24
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1031,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-green mt-3 w-full px-4 py-3 text-lg font-bold disabled:opacity-60",
                        disabled: !name.trim(),
                        onClick: ()=>name.trim() && router.push(`/player/${code}/${encodeURIComponent(name.trim())}`),
                        children: "Clock on 🧝"
                    }, void 0, false, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1038,
                        columnNumber: 9
                    }, this),
                    seated.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-4 border-t border-[--color-line] pt-3 text-left text-sm",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs uppercase tracking-widest text-[--color-muted]",
                                children: "Seats on this browser"
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1047,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-2 flex flex-wrap gap-2",
                                children: seated.map((entry)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "chip",
                                        onClick: ()=>router.push(`/player/${code}/${encodeURIComponent(entry.name)}`),
                                        children: entry.name
                                    }, entry.name, false, {
                                        fileName: "[project]/app/elfPlayerPortal.tsx",
                                        lineNumber: 1050,
                                        columnNumber: 17
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/elfPlayerPortal.tsx",
                                lineNumber: 1048,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfPlayerPortal.tsx",
                        lineNumber: 1046,
                        columnNumber: 11
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 1028,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                className: "panel-raised mt-4 block px-4 py-3 text-center font-bold",
                href: "/",
                children: "Back to the day-book"
            }, void 0, false, {
                fileName: "[project]/app/elfPlayerPortal.tsx",
                lineNumber: 1058,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfPlayerPortal.tsx",
        lineNumber: 1027,
        columnNumber: 5
    }, this);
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
}),"[project]/lib/elfBuild.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


// The workshop's serial. Bumped with every client-facing change so pages running an older copy
// can identify themselves; kept dependency-free so both the engine and the browser can hold it.
__turbopack_context__.s([
    "GAME_BUILD",
    ()=>GAME_BUILD
]);
const GAME_BUILD = 21;
}),"[project]/lib/elfBuild.ts [app-ssr] (ecmascript) <export GAME_BUILD as BUILD>",((__turbopack_context__) => {


__turbopack_context__.s([
    "BUILD",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["GAME_BUILD"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-ssr] (ecmascript)");
}),"[project]/lib/elfCosts.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


// The tuning constants, dependency-free so both the engine and the browser hold them. Every
// client panel prices from here — the engine was rebalanced and a hardcoded $25 in a panel
// let crews sign elves at a price the till refused; one source, everywhere.
__turbopack_context__.s([
    "BONUS_GIVE_COST",
    ()=>BONUS_GIVE_COST,
    "BONUS_ROB_PER_ELF",
    ()=>BONUS_ROB_PER_ELF,
    "BONUS_THEFT_FACES",
    ()=>BONUS_THEFT_FACES,
    "FOREST_PAY",
    ()=>FOREST_PAY,
    "HIRE_COST",
    ()=>HIRE_COST,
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
    "MAX_TICKETS",
    ()=>MAX_TICKETS,
    "MOUNTAIN_PAY",
    ()=>MOUNTAIN_PAY,
    "TAX_FINE_RATES",
    ()=>TAX_FINE_RATES,
    "TAX_PAY_RATES",
    ()=>TAX_PAY_RATES,
    "TICKET_COST",
    ()=>TICKET_COST,
    "WOOD_PAY",
    ()=>WOOD_PAY
]);
const WOOD_PAY = 10;
const FOREST_PAY = 20;
const MOUNTAIN_PAY = 50;
const HIRE_COST = 75; // per elf at the market
const TICKET_COST = 5;
const MAX_TICKETS = 5; // per crew
const LOTTO_LOWER_POT_BASE = 300;
const LOTTO_MATCH1_PAY = 15;
const LOTTO_MATCH2_PAY = 50;
const LOTTO_JACKPOT_START = 500;
const LOTTO_JACKPOT_STEP = 250;
const LOTTO_JACKPOT_MAX = 1000;
const BONUS_GIVE_COST = 100; // per living elf
const BONUS_ROB_PER_ELF = 250; // per living elf, only on a denied bonus
const BONUS_THEFT_FACES = [
    5,
    3,
    1
]; // by breaks granted: none / one / both
const TAX_PAY_RATES = [
    0.1,
    0.2
];
const TAX_FINE_RATES = {
    firstCatch: 0.25,
    cleanSecond: 0.4,
    repeatSecond: 0.6
};
})];})()

//# sourceMappingURL=_08qm8dngy1p15._.js.map