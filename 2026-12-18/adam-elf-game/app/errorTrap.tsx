"use client";

import { useEffect, useState } from "react";

// Every portal mounts this: any crash or rejected promise shows up as a red line on the page
// itself, so a broken browser session can be diagnosed from across the room.
export default function ErrorTrap() {
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      setProblem(
        `${event.message}${event.filename ? ` (${event.filename.split("/").pop() ?? ""}:${event.lineno})` : ""}`
      );
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      setProblem(`promise: ${String(event.reason?.message ?? event.reason).slice(0, 200)}`);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (!problem) return null;
  return (
    <div className="fixed inset-x-2 bottom-2 z-50 panel border-[--color-holly] px-3 py-2 text-xs text-[--color-danger]">
      ⚠️ {problem}
    </div>
  );
}
