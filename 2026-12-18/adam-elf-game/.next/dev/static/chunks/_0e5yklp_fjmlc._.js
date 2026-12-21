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
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature(), _s2 = __turbopack_context__.k.signature(), _s3 = __turbopack_context__.k.signature(), _s4 = __turbopack_context__.k.signature(), _s5 = __turbopack_context__.k.signature(), _s6 = __turbopack_context__.k.signature(), _s7 = __turbopack_context__.k.signature(), _s8 = __turbopack_context__.k.signature();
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
const MOUNTED = Symbol.for("elf-mounted");
function useMounted() {
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])({
        "useMounted.useSyncExternalStore": ()=>({
                "useMounted.useSyncExternalStore": ()=>{}
            })["useMounted.useSyncExternalStore"]
    }["useMounted.useSyncExternalStore"], {
        "useMounted.useSyncExternalStore": ()=>"1"
    }["useMounted.useSyncExternalStore"], {
        "useMounted.useSyncExternalStore": ()=>""
    }["useMounted.useSyncExternalStore"]) === "1";
}
_s1(useMounted, "FpwL93IKMLJZuQQXefVtWynbBPQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"]
    ];
});
function useBoardTheme() {
    _s2();
    // Two immutable-per-load reads, no state and no clock read on the server: an explicit
    // ?mode= beats the calendar (Christmas through December 25th, Gilded-Age coal the rest of
    // the year). The calendar lives in a client-only snapshot so prerenders never touch the
    // wall clock, and no mode is remembered across visits — it is a per-link explicit choice.
    const mounted = useMounted();
    const param = useExternalString({
        "useBoardTheme.useExternalString[param]": ()=>new URLSearchParams(window.location.search).get("mode") ?? ""
    }["useBoardTheme.useExternalString[param]"]);
    const seasonal = useExternalString({
        "useBoardTheme.useExternalString[seasonal]": ()=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["seasonDefault"])()
    }["useBoardTheme.useExternalString[seasonal]"]);
    if (!mounted) return __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["THEMES"].christmas; // the prerender shell; the true world lands after hydration
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfTheme$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useThemeFromMode"])(param || seasonal || null, "coal");
}
_s2(useBoardTheme, "ircEeupGZc1A925Tevj63tEhABg=", false, function() {
    return [
        useMounted,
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
    _s3();
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, {
        "usePlayerSeats.useSyncExternalStore[snapshot]": ()=>JSON.stringify(listPlayerSeats(code))
    }["usePlayerSeats.useSyncExternalStore[snapshot]"], {
        "usePlayerSeats.useSyncExternalStore[snapshot]": ()=>"[]"
    }["usePlayerSeats.useSyncExternalStore[snapshot]"]);
    return JSON.parse(snapshot);
}
_s3(usePlayerSeats, "OyuchrIPNo1DXZH22thPVfdCTYs=", false, function() {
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
    _s4();
    const snapshot = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useSyncExternalStore"])(sessionSubscribe, {
        "useAnySeatCode.useSyncExternalStore[snapshot]": ()=>anySeatCodeSync(role) ?? ""
    }["useAnySeatCode.useSyncExternalStore[snapshot]"], {
        "useAnySeatCode.useSyncExternalStore[snapshot]": ()=>""
    }["useAnySeatCode.useSyncExternalStore[snapshot]"]);
    return snapshot || null;
}
_s4(useAnySeatCode, "OyuchrIPNo1DXZH22thPVfdCTYs=", false, function() {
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
    _s5();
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
_s5(useSeat, "8kZfN/kJ5hDJeH7YjmmjXFzm+QI=", false, function() {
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
    _s6();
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
_s6(useBeat, "/BsGHtAT6SHgLOdnp4Vgh6P3EWk=");
function useElfStream(session) {
    _s7();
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
_s7(useElfStream, "/n9Pg67TyDJp7TQ8AllpG1SHZy0=");
function useMove(code, token, applyView) {
    _s8();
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
_s8(useMove, "9k6S3pE2ft0okdXk6t/siBLOS3o=");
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
}),"[project]/app/page.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>Landing
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/app/elfClient.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-client] (ecmascript) <export GAME_BUILD as BUILD>");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
function Landing() {
    _s();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const theme = (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"])();
    const [hostName, setHostName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [joinName, setJoinName] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [joinCode, setJoinCode] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])("");
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const run = async (kind)=>{
        setBusy(kind);
        setError(null);
        try {
            const name = kind === "host" ? hostName : joinName;
            if (!name.trim()) throw new Error("Every boss signs the day-book first.");
            // The host panel's server action is "create"; join/spectate carry their own names.
            const payload = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["postElf"])({
                action: kind === "host" ? "create" : kind,
                name,
                code: joinCode,
                theme: theme.id
            });
            const code = payload.code ?? "";
            const token = payload.hostToken ?? payload.playerToken ?? "";
            const role = kind === "host" ? "host" : kind === "spectate" ? "spectator" : "player";
            if (!code || !token) throw new Error("The workshop did not hand back a seat.");
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["saveSeat"])(role, code, token, name);
            router.push(role === "host" ? `/host/${code}` : role === "player" ? `/player/${code}/${encodeURIComponent(name)}` : `/spectator/${code}`);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "That did not go through.");
            setBusy(null);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "relative z-10 mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "text-center",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "chip mx-auto uppercase tracking-widest text-[--color-gold]",
                        children: [
                            "Elf & Timber Ltd. · ",
                            theme.id === "christmas" ? "Christmas shift" : theme.id === "alces" ? "Alces computing" : "Gilded-age coal",
                            " · build ",
                            __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__GAME_BUILD__as__BUILD$3e$__["BUILD"]
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/page.tsx",
                        lineNumber: 43,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "mt-4 text-5xl font-black tracking-tight sm:text-6xl",
                        children: [
                            "The Elf ",
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-[--color-beryl]",
                                children: "Game"
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 45,
                                columnNumber: 19
                            }, this),
                            " 🎄"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/page.tsx",
                        lineNumber: 44,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mx-auto mt-4 max-w-xl text-[--color-muted]",
                        children: theme.landingTagline
                    }, void 0, false, {
                        fileName: "[project]/app/page.tsx",
                        lineNumber: 47,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/page.tsx",
                lineNumber: 42,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "grid gap-6 sm:grid-cols-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel p-6",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-2xl font-bold",
                                children: "Run the show 🛰️"
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 52,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-2 text-sm text-[--color-muted]",
                                children: "Open the host tracker: live board, event history, worker census, achievements, and the workshop code you hand around the room."
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 53,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                className: "panel-raised mt-4 w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]",
                                placeholder: "Your name (the boss)",
                                value: hostName,
                                onChange: (event)=>setHostName(event.target.value),
                                maxLength: 24
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 57,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                className: "btn-festive mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60",
                                disabled: busy !== null,
                                onClick: ()=>run("host"),
                                children: "Open the workshop"
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 64,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/page.tsx",
                        lineNumber: 51,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "panel p-6",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-2xl font-bold",
                                children: "Join a crew 🧝"
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 70,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-2 text-sm text-[--color-muted]",
                                children: "Bring a name and the workshop code from the host screen — 30 seconds a turn, all rolls shared with the room, and every denial of a break remembered forever."
                            }, void 0, false, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 71,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 grid gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "panel-raised w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]",
                                        placeholder: "Workshop code",
                                        value: joinCode,
                                        onChange: (event)=>setJoinCode(event.target.value.toUpperCase()),
                                        maxLength: 8
                                    }, void 0, false, {
                                        fileName: "[project]/app/page.tsx",
                                        lineNumber: 76,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        className: "panel-raised w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]",
                                        placeholder: "Your crew's name",
                                        value: joinName,
                                        onChange: (event)=>setJoinName(event.target.value),
                                        maxLength: 24
                                    }, void 0, false, {
                                        fileName: "[project]/app/page.tsx",
                                        lineNumber: 83,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 75,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4 grid grid-cols-2 gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "btn-green px-4 py-3 text-lg font-bold disabled:opacity-60",
                                        disabled: busy !== null || !joinCode || !joinName,
                                        onClick: ()=>run("join"),
                                        children: "Clock on"
                                    }, void 0, false, {
                                        fileName: "[project]/app/page.tsx",
                                        lineNumber: 92,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        className: "panel-raised px-4 py-3 text-lg font-bold disabled:opacity-60",
                                        disabled: busy !== null || !joinCode || !joinName,
                                        onClick: ()=>run("spectate"),
                                        children: "Spectate 👀"
                                    }, void 0, false, {
                                        fileName: "[project]/app/page.tsx",
                                        lineNumber: 95,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/page.tsx",
                                lineNumber: 91,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/page.tsx",
                        lineNumber: 69,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/page.tsx",
                lineNumber: 50,
                columnNumber: 7
            }, this),
            error ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "panel-raised border-[--color-holly] px-4 py-3 text-center text-[--color-danger]",
                children: error
            }, void 0, false, {
                fileName: "[project]/app/page.tsx",
                lineNumber: 106,
                columnNumber: 16
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/app/page.tsx",
        lineNumber: 41,
        columnNumber: 5
    }, this);
}
_s(Landing, "1QIBwsxbx6RS3cAodncv40F6LDM=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"],
        __TURBOPACK__imported__module__$5b$project$5d2f$app$2f$elfClient$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["useBoardTheme"]
    ];
});
_c = Landing;
var _c;
__turbopack_context__.k.register(_c, "Landing");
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
const GAME_BUILD = 22;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/lib/elfBuild.ts [app-client] (ecmascript) <export GAME_BUILD as BUILD>",((__turbopack_context__) => {


__turbopack_context__.s([
    "BUILD",
    ()=>__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["GAME_BUILD"]
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$elfBuild$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/elfBuild.ts [app-client] (ecmascript)");
})]})(),"[project]/node_modules/next/navigation.js [app-client] (ecmascript)",((__turbopack_context__, module, exports) => {

module.exports = __turbopack_context__.r("[project]/node_modules/next/dist/client/components/navigation.js [app-client] (ecmascript)");
})]);

//# sourceMappingURL=_0e5yklp_fjmlc._.js.map