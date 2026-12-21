(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,(()=>{"use strict";return["[project]/app/elfClient.ts [app-client] (ecmascript) <locals>",((__turbopack_context__) => {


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
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/app/elfTheme.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature(), _s3 = __turbopack_context__.k.signature(), _s4 = __turbopack_context__.k.signature(), _s5 = __turbopack_context__.k.signature(), _s6 = __turbopack_context__.k.signature(), _s7 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
;
// The board's skin: an explicit ?mode= wins, an explicit saved mode comes next, otherwise the
// calendar rules — December 1st–25th is Christmas, the rest of the year is Gilded-Age coal.
function useExternalString(get) {
    _s();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])({
        "useExternalString.useSyncExternalStore": ()=>({
                "useExternalString.useSyncExternalStore": ()=>{}
            })["useExternalString.useSyncExternalStore"]
    }["useExternalString.useSyncExternalStore"], get, {
        "useExternalString.useSyncExternalStore": ()=>""
    }["useExternalString.useSyncExternalStore"]);
}
_s(useExternalString, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function useBoardTheme() {
    _s1();
    // Two immutable-per-load reads, no state and no clock read on the server: an explicit
    // ?mode= beats the calendar (Christmas through December 25th, Gilded-Age coal the rest of
    // the year). The calendar lives in a client-only snapshot so prerenders never touch the
    // wall clock, and no mode is remembered across visits — it is a per-link explicit choice.
    const param = useExternalString({
        "useBoardTheme.useExternalString[param]": ()=>new URLSearchParams(window.location.search).get("mode") ?? ""
    }["useBoardTheme.useExternalString[param]"]);
    const seasonal = useExternalString({
        "useBoardTheme.useExternalString[seasonal]": ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["seasonDefault"])()
    }["useBoardTheme.useExternalString[seasonal]"]);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useThemeFromMode"])(param || seasonal || null, "coal");
}
_s1(useBoardTheme, "59zqsm1urRbVaR+4p+te0o6h0Wo=", false, function() {
    return [
        useExternalString,
        useExternalString,
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useThemeFromMode"]
    ];
});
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
    return __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THEMES"][mode ?? ""] ?? fallback;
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
    _s2();
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, {
        "usePlayerSeats.useSyncExternalStore[snapshot]": ()=>JSON.stringify(listPlayerSeats(code))
    }["usePlayerSeats.useSyncExternalStore[snapshot]"], {
        "usePlayerSeats.useSyncExternalStore[snapshot]": ()=>"[]"
    }["usePlayerSeats.useSyncExternalStore[snapshot]"]);
    return JSON.parse(snapshot);
}
_s2(usePlayerSeats, "OyuchrIPNo1DXZH22thPVfdCTYs=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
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
    _s3();
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, {
        "useAnySeatCode.useSyncExternalStore[snapshot]": ()=>anySeatCodeSync(role) ?? ""
    }["useAnySeatCode.useSyncExternalStore[snapshot]"], {
        "useAnySeatCode.useSyncExternalStore[snapshot]": ()=>""
    }["useAnySeatCode.useSyncExternalStore[snapshot]"]);
    return snapshot || null;
}
_s3(useAnySeatCode, "OyuchrIPNo1DXZH22thPVfdCTYs=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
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
    _s4();
    const seatPresent = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, {
        "useSeat.useSyncExternalStore[seatPresent]": ()=>{
            const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
            return `${key}:${key in readBucket(role) ? "1" : "0"}`;
        }
    }["useSeat.useSyncExternalStore[seatPresent]"], {
        "useSeat.useSyncExternalStore[seatPresent]": ()=>"none"
    }["useSeat.useSyncExternalStore[seatPresent]"]);
    void seatPresent;
    const bucket = readBucket(role);
    const key = code ? seatKey(role, code.toUpperCase(), playerName ?? null) : recentSeatKey(role) ?? "";
    const found = bucket[key];
    return found ? stableSeat(found) : null;
}
_s4(useSeat, "8kZfN/kJ5hDJeH7YjmmjXFzm+QI=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function applySeatFromUrl() {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const params = new URLSearchParams(window.location.search);
    const role = params.get("role") ?? "";
    const code = params.get("code") ?? "";
    const token = params.get("token") ?? "";
    if (code && token && (role === "host" || role === "player" || role === "spectator")) {
        saveSeat(role, code, token, params.get("name") ?? role);
        window.history.replaceState(null, "", window.location.pathname);
    }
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
    _s5();
    const [, setTick] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useBeat.useEffect": ()=>{
            const timer = setInterval({
                "useBeat.useEffect.timer": ()=>setTick({
                        "useBeat.useEffect.timer": (value)=>value + 1
                    }["useBeat.useEffect.timer"])
            }["useBeat.useEffect.timer"], intervalMs);
            return ({
                "useBeat.useEffect": ()=>clearInterval(timer)
            })["useBeat.useEffect"];
        }
    }["useBeat.useEffect"], [
        intervalMs
    ]);
}
_s5(useBeat, "/BsGHtAT6SHgLOdnp4Vgh6P3EWk=");
function useElfStream(session) {
    _s6();
    const [view, setView] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [staleBuild, setStaleBuild] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [streamError, setStreamError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const startedRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])("");
    const offsetRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(0);
    // The wire is keyed on the seat's identity fields only: object identity may churn every
    // render (polls, timers, server frames) and the stream must not.
    const seatCode = session?.code ?? "";
    const seatToken = session?.token ?? "";
    const serverNow = ()=>Date.now() + offsetRef.current;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useElfStream.useEffect": ()=>{
            if (!seatCode || !seatToken) return;
            if (startedRef.current === `${seatCode}:${seatToken}`) return;
            startedRef.current = `${seatCode}:${seatToken}`;
            const baseUrl = `/api/elf/room?code=${encodeURIComponent(seatCode)}&playerToken=${encodeURIComponent(seatToken)}`;
            const readOnce = {
                "useElfStream.useEffect.readOnce": async ()=>{
                    try {
                        const response = await fetch(baseUrl, {
                            cache: "no-store"
                        });
                        if (!response.ok) return;
                        const next = await response.json();
                        offsetRef.current = next.serverNow - Date.now();
                        setView(next);
                        setStaleBuild(typeof next.build === "number" && next.build > __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAME_BUILD"]);
                    } catch  {
                    // A missed poll is harmless; the next one is a second away.
                    }
                }
            }["useElfStream.useEffect.readOnce"];
            void readOnce();
            // The poller: every browser, every 800ms. Server-Sent Events were retired client-side —
            // one long-lived connection per tab gave Safari'ssix-socket pool a stranglehold on every
            // button; the 1-second poll carries the whole season without one.
            const poller = setInterval({
                "useElfStream.useEffect.poller": ()=>void readOnce()
            }["useElfStream.useEffect.poller"], 800);
            return ({
                "useElfStream.useEffect": ()=>{
                    clearInterval(poller);
                }
            })["useElfStream.useEffect"];
        }
    }["useElfStream.useEffect"], [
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
_s6(useElfStream, "/n9Pg67TyDJp7TQ8AllpG1SHZy0=");
function useMove(code, token, applyView) {
    _s7();
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [notice, setNotice] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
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
_s7(useMove, "9k6S3pE2ft0okdXk6t/siBLOS3o=");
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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/app/elfTheme.ts [app-client] (ecmascript)",((__turbopack_context__) => {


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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/app/elfTracker.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ElfTracker",
    ()=>ElfTracker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/app/elfClient.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-client] (ecmascript) <export GAME_BUILD as BUILD>");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
// One tracker component, two worlds: hosts get the whistle and the controls; spectators get the
// exact same board with every control removed — a different portal and a different seat, so one
// can never dim the other.
function TimerChip({ view, serverNow }) {
    _s();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBeat"])(250);
    const left = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["secondsLeft"])(view.phaseEndsAt, serverNow);
    const stuck = view.phaseEndsAt > 8640000000000000; // results stage: no clock
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: "chip text-[--color-gold]",
        children: stuck ? "Season closed" : `${left}s · ${__TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["PHASE_LABEL"][view.phase] ?? view.phase}`
    }, void 0, false, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 37,
        columnNumber: 5
    }, this);
}
_s(TimerChip, "6DYRtoZbX1veW7axei0Co0nt/2Y=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBeat"]
    ];
});
_c = TimerChip;
function StatTile({ label, value, accent }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "panel-raised px-4 py-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "text-[0.7rem] font-bold uppercase tracking-widest text-[--color-muted]",
                children: label
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 46,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `mt-1 text-2xl font-black tabular-nums ${accent ?? "text-[--color-snow]"}`,
                children: value
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 47,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 45,
        columnNumber: 5
    }, this);
}
_c1 = StatTile;
function LeaderboardRow({ row, theme, highlight }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `grid grid-cols-[2.2rem_1.3rem_1fr_auto] items-center gap-2 rounded-lg border px-3 py-2 sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem] ${highlight ? "border-[--color-gold]" : "border-[--color-line]"}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-sm font-black tabular-nums text-[--color-muted]",
                children: [
                    "#",
                    row.rank
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 55,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: `text-center text-xs ${row.trend > 0 ? "text-[--color-beryl]" : row.trend < 0 ? "text-[--color-danger]" : "text-[--color-muted]"}`,
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["trendIcon"])(row.trend)
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 56,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "truncate text-sm font-semibold",
                children: [
                    row.name,
                    row.isJoe ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "chip ml-2 text-[0.6rem] text-[--color-frost]",
                        children: "AFK"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 59,
                        columnNumber: 22
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 57,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "text-right text-sm font-bold tabular-nums text-[--color-gold]",
                children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(row.cash)
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 61,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums text-[--color-beryl] sm:block",
                children: row.earnedToday ? `+${row.earnedToday}` : "—"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 62,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums sm:block",
                children: [
                    theme.workerIcon,
                    " ",
                    row.elves
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 63,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                className: "hidden text-right text-xs tabular-nums text-[--color-danger] sm:block",
                children: row.lostElves ? `💀 ${row.lostElves}` : "—"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 64,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 54,
        columnNumber: 5
    }, this);
}
_c2 = LeaderboardRow;
function ElfTracker({ kind, code }) {
    _s1();
    const recentCode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useAnySeatCode"])(kind); // must stay hook-order stable; used only when no code is given
    const effectiveCode = code ?? recentCode ?? null;
    const seat = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useSeat"])(kind, effectiveCode);
    const { view, streamError, serverNow, setView, staleBuild } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useElfStream"])(seat);
    const boardTheme = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"])();
    const theme = view ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["resolveTheme"])(view.theme, boardTheme) : boardTheme;
    const { send, busy, notice } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useMove"])(seat?.code ?? "", seat?.token ?? "", {
        "ElfTracker.useMove": (next)=>setView(next)
    }["ElfTracker.useMove"]);
    const [copied, setCopied] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [confirmedKick, setConfirmedKick] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ElfTracker.useEffect": ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["applySeatFromUrl"])()
    }["ElfTracker.useEffect"], []);
    const kick = async (target)=>{
        if (busy) return;
        setConfirmedKick(null);
        await send({
            type: "kick",
            target
        });
    };
    const stats = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "ElfTracker.useMemo[stats]": ()=>{
            if (!view) return null;
            const active = view.players.reduce({
                "ElfTracker.useMemo[stats].active": (sum, row)=>sum + row.elves
            }["ElfTracker.useMemo[stats].active"], 0);
            const lost = view.players.reduce({
                "ElfTracker.useMemo[stats].lost": (sum, row)=>sum + row.lostElves
            }["ElfTracker.useMemo[stats].lost"], 0);
            return {
                active,
                lost
            };
        }
    }["ElfTracker.useMemo[stats]"], [
        view
    ]);
    if (streamError && !view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto w-full max-w-6xl px-4 py-16",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel border-[--color-holly] p-6 text-center text-[--color-danger]",
                    children: streamError
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 98,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    className: "btn-festive mt-4 block px-4 py-3 text-center font-bold",
                    href: "/",
                    children: "Back to the day-book"
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 99,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfTracker.tsx",
            lineNumber: 97,
            columnNumber: 7
        }, this);
    }
    if (!view) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "relative z-10 mx-auto w-full max-w-6xl px-4 py-16 text-center",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "panel p-6 text-[--color-muted]",
                    children: seat ? "Booting the tracker…" : `No ${kind} seat${effectiveCode ? ` at ${effectiveCode}` : ""} in this browser.`
                }, void 0, false, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 109,
                    columnNumber: 9
                }, this),
                !seat ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "panel-raised mt-4 flex flex-col gap-3 p-5 text-sm",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-[--color-muted]",
                            children: kind === "host" ? "Open your own workshop, or if this game belongs to someone else, ride along as a spectator." : "Take a spectator seat for this game — name optional."
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 112,
                            columnNumber: 13
                        }, this),
                        kind === "spectator" && effectiveCode ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(SpectateInline, {
                            code: effectiveCode
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 117,
                            columnNumber: 54
                        }, this) : null,
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            className: "btn-festive block px-4 py-3 text-center font-bold",
                            href: "/",
                            children: "To the day-book"
                        }, void 0, false, {
                            fileName: "[project]/app/elfTracker.tsx",
                            lineNumber: 118,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/elfTracker.tsx",
                    lineNumber: 111,
                    columnNumber: 11
                }, this) : null
            ]
        }, void 0, true, {
            fileName: "[project]/app/elfTracker.tsx",
            lineNumber: 108,
            columnNumber: 7
        }, this);
    }
    const isHost = view.role === "host";
    const canStart = isHost && view.stage === "lobby";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "relative z-10 mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6",
        children: [
            staleBuild ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel fixed inset-x-3 top-2 z-50 flex flex-wrap items-center justify-center gap-3 border-[--color-gold] px-4 py-2 text-sm text-[--color-gold]",
                children: [
                    "⚠️ The workshop has updated past this page.",
                    " ",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-3 py-1 text-xs font-bold",
                        onClick: ()=>location.reload(),
                        children: "Reload for the fixes"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 135,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 133,
                columnNumber: 9
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "panel flex flex-wrap items-center gap-3 p-4",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex-1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center gap-2 text-xs uppercase tracking-widest text-[--color-muted]",
                                children: [
                                    kind === "host" ? "🛰️ Host tracker" : "👀 Spectator feed",
                                    " of ",
                                    view.hostName,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "chip",
                                        children: [
                                            view.spectators.length,
                                            " spectating · ",
                                            view.players.length,
                                            " players"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 145,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 143,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "mt-1 text-3xl font-black tracking-[0.3em] text-[--color-gold]",
                                onClick: ()=>{
                                    navigator.clipboard?.writeText(view.code).then(()=>setCopied(true)).catch(()=>setCopied(false));
                                    setTimeout(()=>setCopied(false), 1200);
                                },
                                title: "Copy the workshop code",
                                children: view.code
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 147,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-[0.6rem] text-[--color-muted]",
                                children: [
                                    "build ",
                                    __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__["BUILD"]
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 157,
                                columnNumber: 11
                            }, this),
                            copied ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-beryl]",
                                children: "copied ✓"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 158,
                                columnNumber: 21
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 142,
                        columnNumber: 9
                    }, this),
                    view.stage === "running" || view.stage === "results" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(TimerChip, {
                        view: view,
                        serverNow: serverNow
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 160,
                        columnNumber: 65
                    }, this) : null,
                    canStart ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "btn-festive px-6 py-3 text-lg font-black disabled:opacity-60",
                        disabled: busy,
                        onClick: ()=>send({
                                type: "start"
                            }),
                        children: "Blow the whistle 📣"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 162,
                        columnNumber: 11
                    }, this) : null,
                    isHost ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: `chip px-4 py-2 font-bold ${view.manualDice ? "text-[--color-gold]" : "text-[--color-muted]"}`,
                        disabled: busy,
                        title: "Wait for real dice at the table instead of the house rolls (the lotto keeps its bag)",
                        onClick: ()=>send({
                                type: "manualDice",
                                on: !view.manualDice
                            }),
                        children: [
                            "🎲 real dice ",
                            view.manualDice ? "on" : "off"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 167,
                        columnNumber: 11
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 141,
                columnNumber: 7
            }, this),
            notice ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel-raised border-[--color-holly] px-4 py-2 text-sm text-[--color-danger]",
                children: notice
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 178,
                columnNumber: 17
            }, this) : null,
            view.awaitingDice && isHost ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "panel border-[--color-gold] p-4 text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-lg font-black text-[--color-gold]",
                        children: [
                            "🎲 The table is waiting — roll for ",
                            view.awaitingDice.kind === "weather" ? `the weather on day ${view.awaitingDice.day}` : view.awaitingDice.kind === "strike" ? `strike wave ${view.awaitingDice.wave + 1}` : view.awaitingDice.kind === "tax" ? `the taxman inspection, wave ${view.awaitingDice.wave + 1}` : "the Christmas theft"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 182,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-3 flex justify-center gap-2",
                        children: [
                            1,
                            2,
                            3,
                            4,
                            5,
                            6
                        ].map((face)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "panel-raised h-14 w-14 text-2xl font-black",
                                disabled: busy,
                                onClick: ()=>send({
                                        type: "dice",
                                        face
                                    }),
                                children: face
                            }, face, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 187,
                                columnNumber: 15
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 185,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        className: "mt-3 text-xs uppercase tracking-widest text-[--color-muted]",
                        disabled: busy,
                        onClick: ()=>send({
                                type: "dice",
                                face: 0
                            }),
                        children: "(let the house roll instead)"
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 192,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 181,
                columnNumber: 9
            }, this) : null,
            view.stage === "lobby" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "panel p-6 text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                        className: "text-2xl font-black",
                        children: [
                            "Workshop ",
                            view.code,
                            " is open"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 200,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mx-auto mt-2 max-w-xl text-sm text-[--color-muted]",
                        children: [
                            "Hand the code around — players clock on with ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("code", {
                                children: [
                                    "/player/",
                                    view.code
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 202,
                                columnNumber: 58
                            }, this),
                            " and a name; this feed is view-only unless you are the host. Random Joe Incorporated joins as player 256 the moment the whistle blows."
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 201,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-4 flex flex-wrap justify-center gap-2",
                        children: [
                            view.players.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "chip",
                                    children: row.name
                                }, row.id, false, {
                                    fileName: "[project]/app/elfTracker.tsx",
                                    lineNumber: 208,
                                    columnNumber: 15
                                }, this)),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "chip text-[--color-frost]",
                                children: "+ Random Joe Incorporated (on start)"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 210,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 206,
                        columnNumber: 11
                    }, this),
                    !isHost && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-4 text-xs text-[--color-muted]",
                        children: "Waiting for the host to start the season."
                    }, void 0, false, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 212,
                        columnNumber: 23
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 199,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                children: [
                    view.stage === "results" && Boolean(view.event?.data?.revolution) ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "panel p-6 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-6xl",
                                children: "🚩"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 218,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "mt-2 text-3xl font-black text-[--color-frost]",
                                children: "Communist revolution destroys capitalist enterprise"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 219,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mx-auto mt-2 max-w-xl text-sm text-[--color-muted]",
                                children: "The crew list is empty and the means of production have been seized. The board closes with no winner."
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 220,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 217,
                        columnNumber: 13
                    }, this) : view.stage === "results" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "panel p-6 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "text-5xl",
                                children: "🏆"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 226,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "mt-2 text-3xl font-black",
                                children: view.players[0]?.isJoe ? "The machine wins" : theme.winnerLine(view.players[0]?.name ?? "", (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["dollars"])(view.players[0]?.cash ?? 0))
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 227,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-1 text-sm text-[--color-muted]",
                                children: theme.resultsSub
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 230,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-3 flex flex-wrap justify-center gap-1",
                                children: view.players.flatMap((row)=>(view.achievements[row.id] ?? []).map((badge)=>`${row.name}: ${theme.achievementNames[badge] ?? badge}`)).map((line, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "chip text-[--color-frost]",
                                        children: [
                                            "🏆 ",
                                            line
                                        ]
                                    }, index, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 235,
                                        columnNumber: 19
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 231,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 225,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: "Day",
                                value: `${view.day} / 24`
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 242,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: `${theme.workerCaps} active`,
                                value: stats?.active.toLocaleString() ?? "0",
                                accent: "text-[--color-beryl]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 243,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: `${theme.workerCaps} lost overall`,
                                value: stats?.lost.toLocaleString() ?? "0",
                                accent: "text-[--color-danger]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 244,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(StatTile, {
                                label: "Phase",
                                value: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["PHASE_LABEL"][view.phase] ?? view.phase,
                                accent: "text-[--color-frost]"
                            }, void 0, false, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 245,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 241,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid gap-4 lg:grid-cols-[1fr_360px]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                className: "panel p-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mb-3 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                        children: "Live board"
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 250,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "hidden gap-2 px-3 pb-1 text-[0.65rem] font-bold uppercase tracking-widest text-[--color-muted] sm:grid sm:grid-cols-[2.2rem_1.3rem_1fr_auto_4.5rem_4.5rem_4.5rem]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: "#"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 252,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {}, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 253,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: "crew"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 254,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "cash"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 255,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "today"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 256,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: theme.workerCaps
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 257,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-right",
                                                children: "lost"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 258,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 251,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex flex-col gap-2",
                                        children: view.players.map((row)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "flex items-start gap-1",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                        className: "flex-1",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(LeaderboardRow, {
                                                            row: row,
                                                            theme: theme,
                                                            highlight: row.trend !== 0
                                                        }, void 0, false, {
                                                            fileName: "[project]/app/elfTracker.tsx",
                                                            lineNumber: 264,
                                                            columnNumber: 23
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 263,
                                                        columnNumber: 21
                                                    }, this),
                                                    isHost && view.stage !== "results" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                        className: "mt-1 shrink-0 px-1 text-[0.62rem] font-bold uppercase tracking-wider text-[--color-danger]",
                                                        title: "Fire this crew",
                                                        onClick: ()=>kick(row.id),
                                                        children: "kick"
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 267,
                                                        columnNumber: 23
                                                    }, this) : null
                                                ]
                                            }, row.id, true, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 262,
                                                columnNumber: 19
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 260,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 249,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                                className: "flex flex-col gap-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "panel p-4",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                className: "mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                                children: "Board news"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 282,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                                className: "flex max-h-72 flex-col gap-2 overflow-y-auto text-xs leading-snug",
                                                children: [
                                                    view.history.map((entry, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                            className: "panel-raised px-3 py-2",
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "font-bold text-[--color-beryl]",
                                                                    children: [
                                                                        "D",
                                                                        entry.day
                                                                    ]
                                                                }, void 0, true, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 286,
                                                                    columnNumber: 23
                                                                }, this),
                                                                " ",
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "font-bold",
                                                                    children: __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["KIND_TITLES"][entry.kind] ?? entry.kind
                                                                }, void 0, false, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 287,
                                                                    columnNumber: 23
                                                                }, this),
                                                                " ",
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                                    className: "text-[--color-muted]",
                                                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["feedLine"])(entry, theme)
                                                                }, void 0, false, {
                                                                    fileName: "[project]/app/elfTracker.tsx",
                                                                    lineNumber: 288,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, `${entry.at}-${index}`, true, {
                                                            fileName: "[project]/app/elfTracker.tsx",
                                                            lineNumber: 285,
                                                            columnNumber: 21
                                                        }, this)),
                                                    view.history.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        className: "text-[--color-muted]",
                                                        children: "Quiet so far."
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 291,
                                                        columnNumber: 48
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 283,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 281,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                                        className: "panel p-4",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                                className: "mb-2 text-sm font-bold uppercase tracking-widest text-[--color-muted]",
                                                children: "The 24-day card"
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 295,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("ol", {
                                                className: "grid grid-cols-6 gap-1 text-center text-[0.62rem]",
                                                children: view.schedule.map((entry)=>{
                                                    const isToday = entry.day === view.day && view.stage !== "results";
                                                    const past = entry.day < view.day && view.stage !== "results";
                                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                        className: `rounded-md border px-1 py-1 ${isToday ? "border-[--color-gold] font-bold text-[--color-gold]" : past ? "border-none bg-black/30 text-[--color-muted]" : "border-[--color-line]"}`,
                                                        title: entry.label || "plain day",
                                                        children: [
                                                            entry.day,
                                                            entry.label ? "*" : ""
                                                        ]
                                                    }, entry.day, true, {
                                                        fileName: "[project]/app/elfTracker.tsx",
                                                        lineNumber: 301,
                                                        columnNumber: 23
                                                    }, this);
                                                })
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 296,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "mt-2 text-[0.65rem] text-[--color-muted]",
                                                children: "* event day — lotto, market, break, taxman, strike, or the bonus."
                                            }, void 0, false, {
                                                fileName: "[project]/app/elfTracker.tsx",
                                                lineNumber: 312,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/elfTracker.tsx",
                                        lineNumber: 294,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/elfTracker.tsx",
                                lineNumber: 280,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/elfTracker.tsx",
                        lineNumber: 248,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 215,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 131,
        columnNumber: 5
    }, this);
}
_s1(ElfTracker, "ijX9HeXJuQsMAp3r4r6Ou1t2tM0=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useAnySeatCode"],
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useSeat"],
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useElfStream"],
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"],
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useMove"]
    ];
});
_c3 = ElfTracker;
function SpectateInline({ code }) {
    _s2();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const [name, setName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const spectate = async ()=>{
        setBusy(true);
        setError(null);
        try {
            const payload = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["postElf"])({
                action: "spectate",
                code,
                name: name.trim() || "Spectator"
            });
            if (!payload.playerToken) throw new Error("The tracker did not hand back a seat.");
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["saveSeat"])("spectator", code, payload.playerToken, name.trim() || "Spectator");
            router.push(`/spectator/${code}`);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "That did not go through.");
            setBusy(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex gap-2",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                className: "panel-raised w-full px-3 py-2 outline-none placeholder:text-[--color-muted]",
                placeholder: "Spectator name (optional)",
                value: name,
                onChange: (event)=>setName(event.target.value),
                maxLength: 24
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 342,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "btn-green shrink-0 px-4 py-2 font-bold disabled:opacity-60",
                disabled: busy,
                onClick: spectate,
                children: "Ride along 👀"
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 349,
                columnNumber: 7
            }, this),
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "text-xs text-[--color-danger]",
                children: error
            }, void 0, false, {
                fileName: "[project]/app/elfTracker.tsx",
                lineNumber: 352,
                columnNumber: 16
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfTracker.tsx",
        lineNumber: 341,
        columnNumber: 5
    }, this);
}
_s2(SpectateInline, "oF+hvOL9GA7Gd4neviwQVtv7q6E=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c4 = SpectateInline;
var _c, _c1, _c2, _c3, _c4;
__turbopack_context__.k.register(_c, "TimerChip");
__turbopack_context__.k.register(_c1, "StatTile");
__turbopack_context__.k.register(_c2, "LeaderboardRow");
__turbopack_context__.k.register(_c3, "ElfTracker");
__turbopack_context__.k.register(_c4, "SpectateInline");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/lib/elfBuild.ts [app-client] (ecmascript)",((__turbopack_context__) => {


// The workshop's serial. Bumped with every client-facing change so pages running an older copy
// can identify themselves; kept dependency-free so both the engine and the browser can hold it.
__turbopack_context__.s([
    "GAME_BUILD",
    ()=>GAME_BUILD
]);
const GAME_BUILD = 21;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/lib/elfBuild.ts [app-client] (ecmascript) <export GAME_BUILD as BUILD>",((__turbopack_context__) => {


__turbopack_context__.s([
    "BUILD",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAME_BUILD"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-client] (ecmascript)");
}),"[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


Object.defineProperty(exports, "__esModule", {
    value: true
});
0 && (module.exports = {
    default: null,
    useLinkStatus: null
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
    });
}
_export(exports, {
    /**
 * A React component that extends the HTML `<a>` element to provide
 * [prefetching](https://nextjs.org/docs/app/building-your-application/routing/linking-and-navigating#2-prefetching)
 * and client-side navigation. This is the primary way to navigate between routes in Next.js.
 *
 * @remarks
 * - Prefetching is only enabled in production.
 *
 * @see https://nextjs.org/docs/app/api-reference/components/link
 */ default: function() {
        return LinkComponent;
    },
    useLinkStatus: function() {
        return useLinkStatus;
    }
});
const _interop_require_wildcard = __turbopack_context__.r("[project]/node_modules/@swc/helpers/cjs/_interop_require_wildcard.cjs [app-client] (ecmascript)");
const _jsxruntime = __turbopack_context__.r("[project]/node_modules/next/dist/compiled/react/jsx-runtime.js [app-client] (ecmascript)");
const _react = /*#__PURE__*/ _interop_require_wildcard._(__turbopack_context__.r("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)"));
const _formaturl = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/router/utils/format-url.js [app-client] (ecmascript)");
const _approutercontextsharedruntime = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/app-router-context.shared-runtime.js [app-client] (ecmascript)");
const _usemergedref = __turbopack_context__.r("[project]/node_modules/next/dist/client/use-merged-ref.js [app-client] (ecmascript)");
const _utils = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/utils.js [app-client] (ecmascript)");
const _addbasepath = __turbopack_context__.r("[project]/node_modules/next/dist/client/add-base-path.js [app-client] (ecmascript)");
const _routerreducertypes = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/router-reducer/router-reducer-types.js [app-client] (ecmascript)");
const _links = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/links.js [app-client] (ecmascript)");
const _islocalurl = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/router/utils/is-local-url.js [app-client] (ecmascript)");
const _types = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/segment-cache/types.js [app-client] (ecmascript)");
function isModifiedEvent(event) {
    const eventTarget = event.currentTarget;
    const target = eventTarget.getAttribute('target');
    return target && target !== '_self' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || // triggers resource download
    event.nativeEvent && event.nativeEvent.which === 2;
}
function linkClicked(e, href, linkInstanceRef, replace, scroll, onNavigate, transitionTypes, prefetchIntent = 'none') {
    if (typeof window !== 'undefined') {
        const { nodeName } = e.currentTarget;
        // anchors inside an svg have a lowercase nodeName
        const isAnchorNodeName = nodeName.toUpperCase() === 'A';
        if (isAnchorNodeName && isModifiedEvent(e) || e.currentTarget.hasAttribute('download')) {
            // ignore click for browser’s default behavior
            return;
        }
        if (!(0, _islocalurl.isLocalURL)(href)) {
            if (replace) {
                // browser default behavior does not replace the history state
                // so we need to do it manually
                e.preventDefault();
                location.replace(href);
            }
            // ignore click for browser’s default behavior
            return;
        }
        e.preventDefault();
        if (onNavigate) {
            let isDefaultPrevented = false;
            onNavigate({
                preventDefault: ()=>{
                    isDefaultPrevented = true;
                }
            });
            if (isDefaultPrevented) {
                return;
            }
        }
        const { navigate } = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/navigator.js [app-client] (ecmascript)");
        navigate(href, replace ? 'replace' : 'push', scroll === false ? _routerreducertypes.ScrollBehavior.NoScroll : _routerreducertypes.ScrollBehavior.Default, linkInstanceRef.current, transitionTypes, prefetchIntent);
    }
}
function formatStringOrUrl(urlObjOrString) {
    if (typeof urlObjOrString === 'string') {
        return urlObjOrString;
    }
    return (0, _formaturl.formatUrl)(urlObjOrString);
}
function LinkComponent(props) {
    const [linkStatus, setOptimisticLinkStatus] = (0, _react.useOptimistic)(_links.IDLE_LINK_STATUS);
    let children;
    const linkInstanceRef = (0, _react.useRef)(null);
    const { href: hrefProp, as: asProp, children: childrenProp, prefetch: prefetchProp = null, passHref, replace, shallow, scroll, onClick, onMouseEnter: onMouseEnterProp, onTouchStart: onTouchStartProp, legacyBehavior = false, onNavigate, transitionTypes, ref: forwardedRef, unstable_dynamicOnHover, ...restProps } = props;
    children = childrenProp;
    if (legacyBehavior && (typeof children === 'string' || typeof children === 'number')) {
        children = /*#__PURE__*/ (0, _jsxruntime.jsx)("a", {
            children: children
        });
    }
    const router = _react.default.useContext(_approutercontextsharedruntime.AppRouterContext);
    const prefetchEnabled = prefetchProp !== false;
    // TODO: it makes no sense to assign a stage when prefetching is disabled.
    let prefetchStage;
    switch(prefetchProp){
        case true:
        case 'prefetch':
            prefetchStage = _types.AppStage.Prefetch;
            break;
        case 'navigation':
            prefetchStage = _types.AppStage.Navigation;
            break;
        case false:
        case 'auto':
        case 'shell':
        case null:
        default:
            prefetchStage = _types.AppStage.Shell;
            break;
    }
    if ("TURBOPACK compile-time truthy", 1) {
        function createPropError(args) {
            return new Error(`Failed prop type: The prop \`${args.key}\` expects a ${args.expected} in \`<Link>\`, but got \`${args.actual}\` instead.` + (typeof window !== 'undefined' ? "\nOpen your browser's console to view the Component stack trace." : ''));
        }
        // TypeScript trick for type-guarding:
        const requiredPropsGuard = {
            href: true
        };
        const requiredProps = Object.keys(requiredPropsGuard);
        requiredProps.forEach((key)=>{
            if (key === 'href') {
                if (props[key] == null || typeof props[key] !== 'string' && typeof props[key] !== 'object') {
                    throw createPropError({
                        key,
                        expected: '`string` or `object`',
                        actual: props[key] === null ? 'null' : typeof props[key]
                    });
                }
            } else {
                // TypeScript trick for type-guarding:
                const _ = key;
            }
        });
        // TypeScript trick for type-guarding:
        const optionalPropsGuard = {
            as: true,
            replace: true,
            scroll: true,
            shallow: true,
            passHref: true,
            prefetch: true,
            unstable_dynamicOnHover: true,
            onClick: true,
            onMouseEnter: true,
            onTouchStart: true,
            legacyBehavior: true,
            onNavigate: true,
            transitionTypes: true
        };
        const optionalProps = Object.keys(optionalPropsGuard);
        optionalProps.forEach((key)=>{
            const valType = typeof props[key];
            if (key === 'as') {
                if (props[key] && valType !== 'string' && valType !== 'object') {
                    throw createPropError({
                        key,
                        expected: '`string` or `object`',
                        actual: valType
                    });
                }
            } else if (key === 'onClick' || key === 'onMouseEnter' || key === 'onTouchStart' || key === 'onNavigate') {
                if (props[key] && valType !== 'function') {
                    throw createPropError({
                        key,
                        expected: '`function`',
                        actual: valType
                    });
                }
            } else if (key === 'replace' || key === 'scroll' || key === 'shallow' || key === 'passHref' || key === 'legacyBehavior' || key === 'unstable_dynamicOnHover') {
                if (props[key] != null && valType !== 'boolean') {
                    throw createPropError({
                        key,
                        expected: '`boolean`',
                        actual: valType
                    });
                }
            } else if (key === 'prefetch') {
                if (props[key] != null && valType !== 'boolean' && props[key] !== 'auto' && props[key] !== 'shell' && props[key] !== 'prefetch' && props[key] !== 'navigation') {
                    throw createPropError({
                        key,
                        expected: '`boolean | "auto" | "shell" | "prefetch" | "navigation"`',
                        actual: valType
                    });
                }
            } else if (key === 'transitionTypes') {
                if (props[key] != null && !Array.isArray(props[key])) {
                    throw createPropError({
                        key,
                        expected: '`string[]`',
                        actual: valType
                    });
                }
            } else {
                // TypeScript trick for type-guarding:
                const _ = key;
            }
        });
    }
    const resolvedHref = asProp || hrefProp;
    const formattedHref = formatStringOrUrl(resolvedHref);
    if ("TURBOPACK compile-time truthy", 1) {
        const { warnOnce } = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/utils/warn-once.js [app-client] (ecmascript)");
        if (props.locale) {
            warnOnce('The `locale` prop is not supported in `next/link` while using the `app` router. Read more about app router internalization: https://nextjs.org/docs/app/building-your-application/routing/internationalization');
        }
        if (!asProp) {
            let href;
            if (typeof resolvedHref === 'string') {
                href = resolvedHref;
            } else if (typeof resolvedHref === 'object' && typeof resolvedHref.pathname === 'string') {
                href = resolvedHref.pathname;
            }
            if (href) {
                const hasDynamicSegment = href.split('/').some((segment)=>segment.startsWith('[') && segment.endsWith(']'));
                if (hasDynamicSegment) {
                    throw new Error(`Dynamic href \`${href}\` found in <Link> while using the \`/app\` router, this is not supported. Read more: https://nextjs.org/docs/messages/app-dir-dynamic-href`);
                }
            }
        }
    }
    // This will return the first child, if multiple are provided it will throw an error
    let child;
    if (legacyBehavior) {
        // TODO(as-any): pre-existing cast, not yet reviewed
        // eslint-disable-next-line @next/internal/no-as-any
        if (children?.$$typeof === Symbol.for('react.lazy')) {
            throw new Error(`\`<Link legacyBehavior>\` received a direct child that is either a Server Component, or JSX that was loaded with React.lazy(). This is not supported. Either remove legacyBehavior, or make the direct child a Client Component that renders the Link's \`<a>\` tag.`);
        }
        if ("TURBOPACK compile-time truthy", 1) {
            if (onClick) {
                console.warn(`"onClick" was passed to <Link> with \`href\` of \`${formattedHref}\` but "legacyBehavior" was set. The legacy behavior requires onClick be set on the child of next/link`);
            }
            if (onMouseEnterProp) {
                console.warn(`"onMouseEnter" was passed to <Link> with \`href\` of \`${formattedHref}\` but "legacyBehavior" was set. The legacy behavior requires onMouseEnter be set on the child of next/link`);
            }
            try {
                child = _react.default.Children.only(children);
            } catch (err) {
                if (!children) {
                    throw new Error(`No children were passed to <Link> with \`href\` of \`${formattedHref}\` but one child is required https://nextjs.org/docs/messages/link-no-children`);
                }
                throw new Error(`Multiple children were passed to <Link> with \`href\` of \`${formattedHref}\` but only one child is supported https://nextjs.org/docs/messages/link-multiple-children` + (typeof window !== 'undefined' ? " \nOpen your browser's console to view the Component stack trace." : ''));
            }
        } else //TURBOPACK unreachable
        ;
    } else {
        if ("TURBOPACK compile-time truthy", 1) {
            // TODO(as-any): pre-existing cast, not yet reviewed
            // eslint-disable-next-line @next/internal/no-as-any
            if (children?.type === 'a') {
                throw new Error('Invalid <Link> with <a> child. Please remove <a> or use <Link legacyBehavior>.\nLearn more: https://nextjs.org/docs/messages/invalid-new-link-with-extra-anchor');
            }
        }
    }
    const childRef = legacyBehavior ? child && typeof child === 'object' && child.ref : forwardedRef;
    // Capture the Owner Stack during render so dev-only warnings emitted later
    // at navigation time can be associated with the JSX that created
    // this <Link>.
    const ownerStack = ("TURBOPACK compile-time truthy", 1) ? _react.default.useMemo({
        "LinkComponent.useMemo": ()=>{
            // Only capture when a warning might actually need it. Otherwise leave
            // it `undefined` so consumers can detect the opt-out and degrade
            // gracefully.
            if (prefetchStage !== _types.AppStage.Shell) {
                return _react.default.captureOwnerStack();
            }
            return undefined;
        }
    }["LinkComponent.useMemo"], [
        prefetchStage
    ]) : "TURBOPACK unreachable";
    // Use a callback ref to attach an IntersectionObserver to the anchor tag on
    // mount. In the future we will also use this to keep track of all the
    // currently mounted <Link> instances, e.g. so we can re-prefetch them after
    // a revalidation or refresh.
    const observeLinkVisibilityOnMount = _react.default.useCallback({
        "LinkComponent.useCallback[observeLinkVisibilityOnMount]": (element)=>{
            if (router !== null) {
                linkInstanceRef.current = (0, _links.mountLinkInstance)(element, formattedHref, router, prefetchStage, prefetchEnabled, setOptimisticLinkStatus, ownerStack);
            }
            return ({
                "LinkComponent.useCallback[observeLinkVisibilityOnMount]": ()=>{
                    if (linkInstanceRef.current) {
                        (0, _links.unmountLinkForCurrentNavigation)(linkInstanceRef.current);
                        linkInstanceRef.current = null;
                    }
                    (0, _links.unmountPrefetchableInstance)(element);
                }
            })["LinkComponent.useCallback[observeLinkVisibilityOnMount]"];
        }
    }["LinkComponent.useCallback[observeLinkVisibilityOnMount]"], [
        prefetchEnabled,
        formattedHref,
        router,
        prefetchStage,
        setOptimisticLinkStatus,
        ownerStack
    ]);
    const mergedRef = (0, _usemergedref.useMergedRef)(observeLinkVisibilityOnMount, childRef);
    const childProps = {
        ref: mergedRef,
        onClick (e) {
            if ("TURBOPACK compile-time truthy", 1) {
                if (!e) {
                    throw new Error(`Component rendered inside next/link has to pass click event to "onClick" prop.`);
                }
            }
            if (!legacyBehavior && typeof onClick === 'function') {
                onClick(e);
            }
            if (legacyBehavior && child.props && typeof child.props.onClick === 'function') {
                child.props.onClick(e);
            }
            if (!router) {
                return;
            }
            if (e.defaultPrevented) {
                return;
            }
            // This is only reported to `onRouterTransitionStart`, which is public
            // API, so every value that asks for more than the shell is reported as
            // `'full'`.
            const prefetchIntent = prefetchProp === false ? 'none' : prefetchProp === true || prefetchProp === 'prefetch' || prefetchProp === 'navigation' ? 'full' : 'auto';
            linkClicked(e, formattedHref, linkInstanceRef, replace, scroll, onNavigate, transitionTypes, prefetchIntent);
        },
        onMouseEnter (e) {
            if (!legacyBehavior && typeof onMouseEnterProp === 'function') {
                onMouseEnterProp(e);
            }
            if (legacyBehavior && child.props && typeof child.props.onMouseEnter === 'function') {
                child.props.onMouseEnter(e);
            }
            if (!router) {
                return;
            }
            if ("TURBOPACK compile-time truthy", 1) {
                return;
            }
            //TURBOPACK unreachable
            ;
            const upgradeToDynamicPrefetch = undefined;
        },
        onTouchStart: ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : function onTouchStart(e) {
            if (!legacyBehavior && typeof onTouchStartProp === 'function') {
                onTouchStartProp(e);
            }
            if (legacyBehavior && child.props && typeof child.props.onTouchStart === 'function') {
                child.props.onTouchStart(e);
            }
            if (!router) {
                return;
            }
            if (!prefetchEnabled) {
                return;
            }
            const upgradeToDynamicPrefetch = unstable_dynamicOnHover === true;
            (0, _links.onNavigationIntent)(e.currentTarget, upgradeToDynamicPrefetch);
        }
    };
    // If the url is absolute, we can bypass the logic to prepend the basePath.
    if ((0, _utils.isAbsoluteUrl)(formattedHref)) {
        childProps.href = formattedHref;
    } else if (!legacyBehavior || passHref || child.type === 'a' && !('href' in child.props)) {
        childProps.href = (0, _addbasepath.addBasePath)(formattedHref);
    }
    let link;
    if (legacyBehavior) {
        if ("TURBOPACK compile-time truthy", 1) {
            const { errorOnce } = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/utils/error-once.js [app-client] (ecmascript)");
            errorOnce('`legacyBehavior` is deprecated and will be removed in a future ' + 'release. A codemod is available to upgrade your components:\n\n' + 'npx @next/codemod@latest new-link .\n\n' + 'Learn more: https://nextjs.org/docs/app/building-your-application/upgrading/codemods#remove-a-tags-from-link-components');
        }
        link = /*#__PURE__*/ _react.default.cloneElement(child, childProps);
    } else {
        link = /*#__PURE__*/ (0, _jsxruntime.jsx)("a", {
            ...restProps,
            ...childProps,
            children: children
        });
    }
    return /*#__PURE__*/ (0, _jsxruntime.jsx)(LinkStatusContext.Provider, {
        value: linkStatus,
        children: link
    });
}
const LinkStatusContext = /*#__PURE__*/ (0, _react.createContext)(_links.IDLE_LINK_STATUS);
const useLinkStatus = ()=>{
    return (0, _react.useContext)(LinkStatusContext);
};
if ((typeof exports.default === 'function' || typeof exports.default === 'object' && exports.default !== null) && typeof exports.default.__esModule === 'undefined') {
    Object.defineProperty(exports.default, '__esModule', {
        value: true
    });
    Object.assign(exports.default, exports);
    module.exports = exports.default;
}
}),"[project]/node_modules/next/dist/client/use-merged-ref.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "useMergedRef", {
    enumerable: true,
    get: function() {
        return useMergedRef;
    }
});
const _react = __turbopack_context__.r("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
function useMergedRef(refA, refB) {
    const cleanupA = (0, _react.useRef)(null);
    const cleanupB = (0, _react.useRef)(null);
    // NOTE: In theory, we could skip the wrapping if only one of the refs is non-null.
    // (this happens often if the user doesn't pass a ref to Link/Form/Image)
    // But this can cause us to leak a cleanup-ref into user code (previously via `<Link legacyBehavior>`),
    // and the user might pass that ref into ref-merging library that doesn't support cleanup refs
    // (because it hasn't been updated for React 19)
    // which can then cause things to blow up, because a cleanup-returning ref gets called with `null`.
    // So in practice, it's safer to be defensive and always wrap the ref, even on React 19.
    return (0, _react.useCallback)((current)=>{
        if (current === null) {
            const cleanupFnA = cleanupA.current;
            if (cleanupFnA) {
                cleanupA.current = null;
                cleanupFnA();
            }
            const cleanupFnB = cleanupB.current;
            if (cleanupFnB) {
                cleanupB.current = null;
                cleanupFnB();
            }
        } else {
            if (refA) {
                cleanupA.current = applyRef(refA, current);
            }
            if (refB) {
                cleanupB.current = applyRef(refB, current);
            }
        }
    }, [
        refA,
        refB
    ]);
}
function applyRef(refA, current) {
    if (typeof refA === 'function') {
        const cleanup = refA(current);
        if (typeof cleanup === 'function') {
            return cleanup;
        } else {
            return ()=>refA(null);
        }
    } else {
        refA.current = current;
        return ()=>{
            refA.current = null;
        };
    }
}
if ((typeof exports.default === 'function' || typeof exports.default === 'object' && exports.default !== null) && typeof exports.default.__esModule === 'undefined') {
    Object.defineProperty(exports.default, '__esModule', {
        value: true
    });
    Object.assign(exports.default, exports);
    module.exports = exports.default;
}
}),"[project]/node_modules/next/dist/shared/lib/router/utils/format-url.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


// Format function modified from nodejs
// Copyright Joyent, Inc. and other Node contributors.
//
// Permission is hereby granted, free of charge, to any person obtaining a
// copy of this software and associated documentation files (the
// "Software"), to deal in the Software without restriction, including
// without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the
// following conditions:
//
// The above copyright notice and this permission notice shall be included
// in all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
// OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
// NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
// USE OR OTHER DEALINGS IN THE SOFTWARE.
Object.defineProperty(exports, "__esModule", {
    value: true
});
0 && (module.exports = {
    formatUrl: null,
    formatWithValidation: null,
    urlObjectKeys: null
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
    });
}
_export(exports, {
    formatUrl: function() {
        return formatUrl;
    },
    formatWithValidation: function() {
        return formatWithValidation;
    },
    urlObjectKeys: function() {
        return urlObjectKeys;
    }
});
const _interop_require_wildcard = __turbopack_context__.r("[project]/node_modules/@swc/helpers/cjs/_interop_require_wildcard.cjs [app-client] (ecmascript)");
const _querystring = /*#__PURE__*/ _interop_require_wildcard._(__turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/router/utils/querystring.js [app-client] (ecmascript)"));
const slashedProtocols = /https?|ftp|gopher|file/;
function formatUrl(urlObj) {
    let { auth, hostname } = urlObj;
    let protocol = urlObj.protocol || '';
    let pathname = urlObj.pathname || '';
    let hash = urlObj.hash || '';
    let query = urlObj.query || '';
    let host = false;
    auth = auth ? encodeURIComponent(auth).replace(/%3A/i, ':') + '@' : '';
    if (urlObj.host) {
        host = auth + urlObj.host;
    } else if (hostname) {
        host = auth + (~hostname.indexOf(':') ? `[${hostname}]` : hostname);
        if (urlObj.port) {
            host += ':' + urlObj.port;
        }
    }
    if (query && typeof query === 'object') {
        query = String(_querystring.urlQueryToSearchParams(query));
    }
    let search = urlObj.search || query && `?${query}` || '';
    if (protocol && !protocol.endsWith(':')) protocol += ':';
    if (urlObj.slashes || (!protocol || slashedProtocols.test(protocol)) && host !== false) {
        host = '//' + (host || '');
        if (pathname && pathname[0] !== '/') pathname = '/' + pathname;
    } else if (!host) {
        host = '';
    }
    if (hash && hash[0] !== '#') hash = '#' + hash;
    if (search && search[0] !== '?') search = '?' + search;
    pathname = pathname.replace(/[?#]/g, encodeURIComponent);
    search = search.replace('#', '%23');
    return `${protocol}${host}${pathname}${search}${hash}`;
}
const urlObjectKeys = [
    'auth',
    'hash',
    'host',
    'hostname',
    'href',
    'path',
    'pathname',
    'port',
    'protocol',
    'query',
    'search',
    'slashes'
];
function formatWithValidation(url) {
    if ("TURBOPACK compile-time truthy", 1) {
        if (url !== null && typeof url === 'object') {
            Object.keys(url).forEach((key)=>{
                if (!urlObjectKeys.includes(key)) {
                    console.warn(`Unknown key passed via urlObject into url.format: ${key}`);
                }
            });
        }
    }
    return formatUrl(url);
}
}),"[project]/node_modules/next/dist/shared/lib/router/utils/is-local-url.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "isLocalURL", {
    enumerable: true,
    get: function() {
        return isLocalURL;
    }
});
const _utils = __turbopack_context__.r("[project]/node_modules/next/dist/shared/lib/utils.js [app-client] (ecmascript)");
const _hasbasepath = __turbopack_context__.r("[project]/node_modules/next/dist/client/has-base-path.js [app-client] (ecmascript)");
function isLocalURL(url) {
    // prevent a hydration mismatch on href for url with anchor refs
    if (!(0, _utils.isAbsoluteUrl)(url)) return true;
    try {
        // absolute urls can be local if they are on the same origin
        const locationOrigin = (0, _utils.getLocationOrigin)();
        const resolved = new URL(url, locationOrigin);
        return resolved.origin === locationOrigin && (0, _hasbasepath.hasBasePath)(resolved.pathname);
    } catch (_) {
        return false;
    }
}
}),"[project]/node_modules/next/dist/shared/lib/utils.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


Object.defineProperty(exports, "__esModule", {
    value: true
});
0 && (module.exports = {
    DecodeError: null,
    MiddlewareNotFoundError: null,
    MissingStaticPage: null,
    NormalizeError: null,
    PageNotFoundError: null,
    SP: null,
    ST: null,
    WEB_VITALS: null,
    execOnce: null,
    getDisplayName: null,
    getLocationOrigin: null,
    getURL: null,
    isAbsoluteUrl: null,
    isResSent: null,
    loadGetInitialProps: null,
    normalizeRepeatedSlashes: null,
    stringifyError: null
});
function _export(target, all) {
    for(var name in all)Object.defineProperty(target, name, {
        enumerable: true,
        get: all[name]
    });
}
_export(exports, {
    DecodeError: function() {
        return DecodeError;
    },
    MiddlewareNotFoundError: function() {
        return MiddlewareNotFoundError;
    },
    MissingStaticPage: function() {
        return MissingStaticPage;
    },
    NormalizeError: function() {
        return NormalizeError;
    },
    PageNotFoundError: function() {
        return PageNotFoundError;
    },
    SP: function() {
        return SP;
    },
    ST: function() {
        return ST;
    },
    WEB_VITALS: function() {
        return WEB_VITALS;
    },
    execOnce: function() {
        return execOnce;
    },
    getDisplayName: function() {
        return getDisplayName;
    },
    getLocationOrigin: function() {
        return getLocationOrigin;
    },
    getURL: function() {
        return getURL;
    },
    isAbsoluteUrl: function() {
        return isAbsoluteUrl;
    },
    isResSent: function() {
        return isResSent;
    },
    loadGetInitialProps: function() {
        return loadGetInitialProps;
    },
    normalizeRepeatedSlashes: function() {
        return normalizeRepeatedSlashes;
    },
    stringifyError: function() {
        return stringifyError;
    }
});
const WEB_VITALS = [
    'CLS',
    'FCP',
    'INP',
    'LCP',
    'TTFB'
];
function execOnce(fn) {
    let used = false;
    let result;
    return (...args)=>{
        if (!used) {
            used = true;
            result = fn(...args);
        }
        return result;
    };
}
// Scheme: https://tools.ietf.org/html/rfc3986#section-3.1
// Absolute URL: https://tools.ietf.org/html/rfc3986#section-4.3
const ABSOLUTE_URL_REGEX = /^[a-zA-Z][a-zA-Z\d+\-.]*?:/;
const isAbsoluteUrl = (url)=>{
    // Fast path: an absolute URL must start with a letter (the scheme).
    // Check for a-z and A-Z without the cost of the regex.
    const c = url.charCodeAt(0);
    const isLetter = c >= 65 /* A */  && c <= 90 || c >= 97 /* a */  && c <= 122;
    /* z */ if (!isLetter) {
        return false;
    }
    return ABSOLUTE_URL_REGEX.test(url);
};
function getLocationOrigin() {
    const { protocol, hostname, port } = window.location;
    return `${protocol}//${hostname}${port ? ':' + port : ''}`;
}
function getURL() {
    const { href } = window.location;
    const origin = getLocationOrigin();
    return href.substring(origin.length);
}
function getDisplayName(Component) {
    return typeof Component === 'string' ? Component : Component.displayName || Component.name || 'Unknown';
}
function isResSent(res) {
    return res.finished || res.headersSent;
}
function normalizeRepeatedSlashes(url) {
    const urlParts = url.split('?');
    const urlNoQuery = urlParts[0];
    return urlNoQuery // first we replace any non-encoded backslashes with forward
    // then normalize repeated forward slashes
    .replace(/\\/g, '/').replace(/\/\/+/g, '/') + (urlParts[1] ? `?${urlParts.slice(1).join('?')}` : '');
}
async function loadGetInitialProps(App, ctx) {
    if ("TURBOPACK compile-time truthy", 1) {
        if (App.prototype?.getInitialProps) {
            const message = `"${getDisplayName(App)}.getInitialProps()" is defined as an instance method - visit https://nextjs.org/docs/messages/get-initial-props-as-an-instance-method for more information.`;
            throw new Error(message);
        }
    }
    // when called from _app `ctx` is nested in `ctx`
    const res = ctx.res || ctx.ctx && ctx.ctx.res;
    if (!App.getInitialProps) {
        if (ctx.ctx && ctx.Component) {
            // @ts-ignore pageProps default
            return {
                pageProps: await loadGetInitialProps(ctx.Component, ctx.ctx)
            };
        }
        return {};
    }
    const props = await App.getInitialProps(ctx);
    if (res && isResSent(res)) {
        return props;
    }
    if (!props) {
        const message = `"${getDisplayName(App)}.getInitialProps()" should resolve to an object. But found "${props}" instead.`;
        throw new Error(message);
    }
    if ("TURBOPACK compile-time truthy", 1) {
        if (Object.keys(props).length === 0 && !ctx.ctx) {
            console.warn(`${getDisplayName(App)} returned an empty object from \`getInitialProps\`. This de-optimizes and prevents automatic static optimization. https://nextjs.org/docs/messages/empty-object-getInitialProps`);
        }
    }
    return props;
}
const SP = typeof performance !== 'undefined';
const ST = SP && [
    'mark',
    'measure',
    'getEntriesByName'
].every((method)=>typeof performance[method] === 'function');
class DecodeError extends Error {
}
class NormalizeError extends Error {
}
class PageNotFoundError extends Error {
    constructor(page){
        super();
        this.code = 'ENOENT';
        this.name = 'PageNotFoundError';
        this.message = `Cannot find module for page: ${page}`;
    }
}
class MissingStaticPage extends Error {
    constructor(page, message){
        super();
        this.message = `Failed to load static file for page: ${page} ${message}`;
    }
}
class MiddlewareNotFoundError extends Error {
    constructor(){
        super();
        this.code = 'ENOENT';
        this.message = `Cannot find the middleware module`;
    }
}
function stringifyError(error) {
    return JSON.stringify({
        message: error.message,
        stack: error.stack
    });
}
}),"[project]/node_modules/next/dist/shared/lib/utils/error-once.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {


Object.defineProperty(exports, "__esModule", {
    value: true
});
Object.defineProperty(exports, "errorOnce", {
    enumerable: true,
    get: function() {
        return errorOnce;
    }
});
let errorOnce = (_)=>{};
if ("TURBOPACK compile-time truthy", 1) {
    const errors = new Set();
    errorOnce = (msg)=>{
        if (!errors.has(msg)) {
            console.error(msg);
        }
        errors.add(msg);
    };
}
})]})(),"[project]/node_modules/next/navigation.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {

module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/navigation.js [app-client] (ecmascript)");
})]);

//# sourceMappingURL=_1-gss2q2bxaqk._.js.map