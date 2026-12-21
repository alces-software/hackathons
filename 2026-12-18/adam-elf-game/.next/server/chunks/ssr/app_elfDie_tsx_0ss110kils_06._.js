module.exports=[72776,a=>{"use strict";var b=a.i(87924),c=a.i(72131);let d={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]},e=[1,2,3,4,5,6,5,3,6,2,4,1,6,3,5,1,2,4,6,3];a.s(["ElfDie",0,function({face:a,size:f="h-20 w-20"}){let[g,h]=(0,c.useState)(1),[i,j]=(0,c.useState)("tumble-a");(0,c.useEffect)(()=>{let b=setInterval(()=>{h(e[Math.floor(Math.random()*e.length)])},75),c=setTimeout(()=>{clearInterval(b),h(a),j("land")},580);return()=>{clearInterval(b),clearTimeout(c)}},[a]);let k=d[g]??d[1];return(0,b.jsxs)("div",{className:`relative ${f}`,children:[(0,b.jsx)("div",{"aria-hidden":!0,className:`craps-shadow absolute -bottom-2 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-black/50 blur-md ${"tumble-a"===i||"tumble-b"===i?"craps-shadow-roll":""}`}),(0,b.jsx)("div",{role:"img","aria-label":`Die showing ${a}`,className:`elf-die grid h-full w-full grid-cols-3 grid-rows-3 gap-0.5 rounded-xl border border-[--color-gold] bg-gradient-to-br from-white to-slate-300 p-2 shadow-[0_10px_20px_rgba(0,0,0,0.4)] ${"tumble-a"===i?"craps-tumble-a":"tumble-b"===i?"craps-tumble-b":"land"===i?"craps-land":""}`,children:Array.from({length:9},(a,c)=>(0,b.jsx)("span",{className:"flex items-center justify-center",children:k.includes(c)&&(0,b.jsx)("span",{className:"block h-[76%] w-[76%] rounded-full bg-[--color-holly-deep] shadow-[inset_0_2px_3px_rgba(0,0,0,0.4)]"})},c))})]})},"ElfDieStyles",0,function(){return(0,b.jsx)("style",{children:`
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
      .elf-die-ticker { animation: craps-tumble-a 900ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-a { animation: craps-tumble-a 900ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-tumble-b { animation: craps-tumble-b 900ms cubic-bezier(0.3, 0.7, 0.4, 1) both; }
      .craps-land { animation: craps-land 280ms ease-out both; }
      .craps-shadow-roll { animation: craps-shadow-roll 900ms ease-in-out both; }
      @media (prefers-reduced-motion: reduce) {
        .elf-die-ticker, .craps-tumble-a, .craps-tumble-b, .craps-land, .craps-shadow-roll { animation: none !important; }
      }
    `})}])}];

//# sourceMappingURL=app_elfDie_tsx_0ss110kils_06._.js.map