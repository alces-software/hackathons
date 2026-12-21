module.exports=["[project]/app/elfDie.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ElfDie",
    ()=>ElfDie,
    "ElfDieStyles",
    ()=>ElfDieStyles
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
"use client";
;
;
// One public die, dropped in from the casino's craps table: it tumbles, half-way through it
// shows the real result, then lands. The face arrives with the room view — nothing here rolls
// its own outcome.
const PIPS = {
    1: [
        4
    ],
    2: [
        0,
        8
    ],
    3: [
        0,
        4,
        8
    ],
    4: [
        0,
        2,
        6,
        8
    ],
    5: [
        0,
        2,
        4,
        6,
        8
    ],
    6: [
        0,
        2,
        3,
        5,
        6,
        8
    ]
};
const ROLL_MS = 900;
const SWAP_AT_MS = 580;
const FACES = [
    1,
    2,
    3,
    4,
    5,
    6,
    5,
    3,
    6,
    2,
    4,
    1,
    6,
    3,
    5,
    1,
    2,
    4,
    6,
    3
];
function ElfDie({ face, size = "h-20 w-20" }) {
    const [shown, setShown] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(1);
    const [motion, setMotion] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("tumble-a");
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const flip = setInterval(()=>{
            setShown(FACES[Math.floor(Math.random() * FACES.length)]);
        }, 75);
        const swap = setTimeout(()=>{
            clearInterval(flip);
            setShown(face);
            setMotion("land");
        }, SWAP_AT_MS);
        return ()=>{
            clearInterval(flip);
            clearTimeout(swap);
        };
    }, [
        face
    ]);
    const pips = PIPS[shown] ?? PIPS[1];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `relative ${size}`,
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                "aria-hidden": true,
                className: `craps-shadow absolute -bottom-2 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-black/50 blur-md ${motion === "tumble-a" || motion === "tumble-b" ? "craps-shadow-roll" : ""}`
            }, void 0, false, {
                fileName: "[project]/app/elfDie.tsx",
                lineNumber: 44,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                role: "img",
                "aria-label": `Die showing ${face}`,
                className: `elf-die grid h-full w-full grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border border-[--color-gold] bg-gradient-to-br from-white to-slate-300 p-2 shadow-[0_10px_20px_rgba(0,0,0,0.4)] ${motion === "tumble-a" ? "craps-tumble-a" : motion === "tumble-b" ? "craps-tumble-b" : motion === "land" ? "craps-land" : ""}`,
                children: Array.from({
                    length: 9
                }, (_, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "flex items-center justify-center",
                        children: pips.includes(i) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "block h-[76%] w-[76%] rounded-full bg-[--color-holly-deep] shadow-[inset_0_2px_3px_rgba(0,0,0,0.4)]"
                        }, void 0, false, {
                            fileName: "[project]/app/elfDie.tsx",
                            lineNumber: 59,
                            columnNumber: 34
                        }, this)
                    }, i, false, {
                        fileName: "[project]/app/elfDie.tsx",
                        lineNumber: 58,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/elfDie.tsx",
                lineNumber: 50,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/elfDie.tsx",
        lineNumber: 43,
        columnNumber: 5
    }, this);
}
function ElfDieStyles() {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("style", {
        children: `
      @keyframes craps-tumble-a {
        0%   { transform: translate(-90px, -70px) rotate(0deg) scale(0.75); }
        35%  { transform: translate(-30px, 12px) rotate(320deg) scale(1.08); }
        60%  { transform: translate(10px, -26px) rotate(540deg) scale(1.03); }
        100% { transform: translate(0, 0) rotate(700deg) scale(1); }
      }
      @keyframes craps-tumble-b {
        0%   { transform: translate(90px, -80px) rotate(0deg) scale(0.75); }
        35%  { transform: translate(40px, 16px) rotate(-300deg) scale(1.08); }
        60%  { transform: translate(-16px, -30px) rotate(-560deg) scale(1.03); }
        100% { transform: translate(0, 0) rotate(-700deg) scale(1); }
      }
      @keyframes craps-land {
        0%   { transform: translateY(-8px) scale(1.07); }
        55%  { transform: translateY(2px) scale(0.98); }
        100% { transform: translateY(0) scale(1); }
      }
      @keyframes craps-shadow-roll {
        0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.5; }
        35%, 60% { transform: translateX(-50%) scale(0.45); opacity: 0.14; }
      }
      .elf-die-ticker { animation: craps-tumble-a ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-a { animation: craps-tumble-a ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-b { animation: craps-tumble-b ${ROLL_MS}ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-land { animation: craps-land 280ms ease-out both; }
      .craps-shadow-roll { animation: craps-shadow-roll ${ROLL_MS}ms ease-in-out both; }
      @media (prefers-reduced-motion: reduce) {
        .elf-die-ticker, .craps-tumble-a, .craps-tumble-b, .craps-land, .craps-shadow-roll { animation: none !important; }
      }
    `
    }, void 0, false, {
        fileName: "[project]/app/elfDie.tsx",
        lineNumber: 70,
        columnNumber: 5
    }, this);
}
}),"[project]/app/errorTrap.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ErrorTrap
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
"use client";
;
;
function ErrorTrap() {
    const [problem, setProblem] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const onError = (event)=>{
            setProblem(`${event.message}${event.filename ? ` (${event.filename.split("/").pop() ?? ""}:${event.lineno})` : ""}`);
        };
        const onRejection = (event)=>{
            setProblem(`promise: ${String(event.reason?.message ?? event.reason).slice(0, 200)}`);
        };
        window.addEventListener("error", onError);
        window.addEventListener("unhandledrejection", onRejection);
        return ()=>{
            window.removeEventListener("error", onError);
            window.removeEventListener("unhandledrejection", onRejection);
        };
    }, []);
    if (!problem) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-x-2 bottom-2 z-50 panel border-[--color-holly] px-3 py-2 text-xs text-[--color-danger]",
        children: [
            "⚠️ ",
            problem
        ]
    }, void 0, true, {
        fileName: "[project]/app/errorTrap.tsx",
        lineNumber: 29,
        columnNumber: 5
    }, this);
}
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/dynamic-access-async-storage.external.js [external] (next/dist/server/app-render/dynamic-access-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/dynamic-access-async-storage.external.js", () => require("next/dist/server/app-render/dynamic-access-async-storage.external.js"));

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
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__0ti3mi2egcykz._.js.map