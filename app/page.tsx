"use client";

/**
 * Home page — root entry point for the Genesis app.
 *
 * Orchestrates: backend health check, world generation via ThemeInput,
 * game rendering via GameCanvas, and NPC dialogue via DialogueOverlay.
 *
 * GameCanvas is loaded dynamically (ssr: false) because Phaser depends on
 * browser globals that are not available during server-side rendering.
 */

import { useEffect, useState } from "react";
import { getHealth } from "@/lib/api";
import { createWorld } from "@/lib/worldLoader";
import type { World, NPC } from "@/lib/contracts";
import dynamic from "next/dynamic";
import ThemeInput from "@/components/theme-input/ThemeInput";
import DialogueOverlay from "@/components/world/DialogueOverlay";

// Phaser depends on `window` — never render on the server.
const GameCanvas = dynamic(() => import("@/components/world/GameCanvas"), { ssr: false });

/**
 * The Genesis home page.
 *
 * State machine:
 *  - idle (no world): show ThemeInput.
 *  - loading: show spinner text.
 *  - error: show error banner with retry button.
 *  - world ready: show HUD + GameCanvas + (optional) DialogueOverlay.
 */
export default function Home() {
  const [healthStatus, setHealthStatus] = useState<"checking" | "ok" | "down">("checking");
  const [theme, setTheme]   = useState("");
  const [world, setWorld]   = useState<World | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [activeNpc, setActiveNpc] = useState<NPC | null>(null);

  // Probe the backend once on mount to update the health indicator.
  useEffect(() => {
    getHealth()
      .then((r) => setHealthStatus(r.status === "ok" ? "ok" : "down"))
      .catch(() => setHealthStatus("down"));
  }, []);

  /**
   * Generates a new world from the user-supplied theme.
   * Resets error/world state before the request.
   *
   * @param inputTheme - The theme string submitted by ThemeInput.
   */
  const handleGenerate = async (inputTheme: string): Promise<void> => {
    setTheme(inputTheme);
    setLoading(true);
    setError(null);
    setWorld(null);

    try {
      const w = await createWorld(inputTheme);
      setWorld(w);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate world");
    } finally {
      setLoading(false);
    }
  };

  /** Resets all world state so the user can enter a new theme. */
  const handleNewWorld = (): void => {
    setWorld(null);
    setTheme("");
    setError(null);
    setActiveNpc(null);
  };

  const healthColor =
    healthStatus === "ok"   ? "text-green-400" :
    healthStatus === "down" ? "text-red-400"   :
    "text-gray-400";

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 p-6">

      {/* Backend health indicator (top-right corner) */}
      <div className={`absolute right-4 top-4 font-mono text-xs ${healthColor}`}>
        backend: {healthStatus}
      </div>

      <h1 className="text-3xl font-semibold tracking-tight">Genesis</h1>

      {!world && !loading && (
        <ThemeInput onSubmit={handleGenerate} loading={loading} />
      )}

      {loading && (
        <p className="text-sm text-gray-400">Generating your world&hellip;</p>
      )}

      {error && (
        <div className="rounded-md border border-red-500 bg-red-900/20 px-4 py-3 text-sm text-red-300">
          {error}
          <button
            onClick={handleNewWorld}
            className="ml-3 underline hover:no-underline"
          >
            Try again
          </button>
        </div>
      )}

      {world && (
        <div className="flex flex-col items-center gap-4">
          {/* HUD: world title + objective + new-world button */}
          <div className="flex w-full items-center justify-between px-1">
            <div>
              <h2 className="text-lg font-semibold">{world.title}</h2>
              <p className="text-xs text-gray-400">Goal: {world.objective.label}</p>
            </div>

            <button
              onClick={handleNewWorld}
              className="rounded-md border border-gray-600 px-3 py-1 text-xs hover:border-gray-400"
            >
              New World
            </button>
          </div>

          <GameCanvas world={world} onTalk={setActiveNpc} />
        </div>
      )}

      <DialogueOverlay
        worldId={world?.id ?? ""}
        npc={activeNpc}
        onClose={() => setActiveNpc(null)}
      />
    </main>
  );
}
