import type { Metadata } from "next";
import ErrorTrap from "./errorTrap";
import { ElfDieStyles } from "./elfDie";
import { GAME_BUILD } from "../lib/elfBuild.ts";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Elf Game — Elf & Timber Ltd.",
  description:
    "Raid the woods, the forest and the mountain for Christmas trees, dodge the taxman, keep the elves off strike — or lose them to the whiteout.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col elf-snow bg-[--color-night] text-[--color-snow]">
        {children}
        <ErrorTrap />
        <ElfDieStyles />
        <div className="fixed bottom-1 right-2 z-50 text-[0.6rem] text-[--color-muted]">build {GAME_BUILD}</div>
      </body>
    </html>
  );
}
