"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BUILD, postElf, saveSeat, useBoardTheme } from "./elfClient";

export default function Landing() {
  const router = useRouter();
  const theme = useBoardTheme();
  const [hostName, setHostName] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState<"host" | "join" | "spectate" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: "host" | "join" | "spectate") => {
    setBusy(kind);
    setError(null);
    try {
      const name = kind === "host" ? hostName : joinName;
      if (!name.trim()) throw new Error("Every boss signs the day-book first.");
      // The host panel's server action is "create"; join/spectate carry their own names.
      const payload = (await postElf({ action: kind === "host" ? "create" : kind, name, code: joinCode, theme: theme.id })) as {
        code?: string;
        playerToken?: string;
        hostToken?: string;
      };
      const code = payload.code ?? "";
      const token = payload.hostToken ?? payload.playerToken ?? "";
      const role = kind === "host" ? "host" : kind === "spectate" ? "spectator" : "player";
      if (!code || !token) throw new Error("The workshop did not hand back a seat.");
      saveSeat(role, code, token, name);
      router.push(role === "host" ? `/host/${code}` : role === "player" ? `/player/${code}/${encodeURIComponent(name)}` : `/spectator/${code}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That did not go through.");
      setBusy(null);
    }
  };

  return (
    <main className="relative z-10 mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10">
      <header className="text-center">
        <p className="chip mx-auto uppercase tracking-widest text-[--color-gold]">Elf &amp; Timber Ltd. · {theme.id === "christmas" ? "Christmas shift" : theme.id === "alces" ? "Alces computing" : "Gilded-age coal"} · build {BUILD}</p>
        <h1 className="mt-4 text-5xl font-black tracking-tight sm:text-6xl">
          The Elf <span className="text-[--color-beryl]">Game</span> 🎄
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[--color-muted]">{theme.landingTagline}</p>
      </header>

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="panel p-6">
          <h2 className="text-2xl font-bold">Run the show 🛰️</h2>
          <p className="mt-2 text-sm text-[--color-muted]">
            Open the host tracker: live board, event history, worker census, achievements, and the
            workshop code you hand around the room.
          </p>
          <input
            className="panel-raised mt-4 w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]"
            placeholder="Your name (the boss)"
            value={hostName}
            onChange={(event) => setHostName(event.target.value)}
            maxLength={24}
          />
          <button className="btn-festive mt-4 w-full px-4 py-3 text-lg font-bold disabled:opacity-60" disabled={busy !== null} onClick={() => run("host")}>
            Open the workshop
          </button>
        </div>

        <div className="panel p-6">
          <h2 className="text-2xl font-bold">Join a crew 🧝</h2>
          <p className="mt-2 text-sm text-[--color-muted]">
            Bring a name and the workshop code from the host screen — 30 seconds a turn, all rolls
            shared with the room, and every denial of a break remembered forever.
          </p>
          <div className="mt-4 grid gap-3">
            <input
              className="panel-raised w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]"
              placeholder="Workshop code"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              maxLength={8}
            />
            <input
              className="panel-raised w-full px-4 py-3 text-lg outline-none placeholder:text-[--color-muted]"
              placeholder="Your crew's name"
              value={joinName}
              onChange={(event) => setJoinName(event.target.value)}
              maxLength={24}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="btn-green px-4 py-3 text-lg font-bold disabled:opacity-60" disabled={busy !== null || !joinCode || !joinName} onClick={() => run("join")}>
              Clock on
            </button>
            <button
              className="panel-raised px-4 py-3 text-lg font-bold disabled:opacity-60"
              disabled={busy !== null || !joinCode || !joinName}
              onClick={() => run("spectate")}
            >
              Spectate 👀
            </button>
          </div>
        </div>
      </section>

      {error ? <p className="panel-raised border-[--color-holly] px-4 py-3 text-center text-[--color-danger]">{error}</p> : null}

    </main>
  );
}
