"use client";

import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";

export default function Home() {
  const [status, setStatus] = useState<"checking" | "ok" | "down">("checking");

  useEffect(() => {
    getHealth()
      .then((r) => setStatus(r.status === "ok" ? "ok" : "down"))
      .catch(() => setStatus("down"));
  }, []);

  const color =
    status === "ok" ? "text-ok" : status === "down" ? "text-err" : "text-ink-muted";

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Genesis</h1>
      <p className="text-ink-muted">
        Type a theme — get a playable web world with AI-made art, music, and
        LLM-brained NPCs that remember.
      </p>
      <p className={`font-mono text-sm ${color}`}>backend: {status}</p>
    </main>
  );
}
