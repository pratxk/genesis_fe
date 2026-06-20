"use client";

/**
 * Home page — root entry point for the Genesis app.
 *
 * Layout:
 *  - No world: centred landing screen with ThemeInput.
 *  - World loaded: fullscreen canvas (fixed inset-0) with HUD overlays.
 *
 * World3DScene must be imported via next/dynamic (ssr:false) — three.js
 * depends on browser globals unavailable during SSR.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { getHealth } from "@/lib/api";
import { createWorld } from "@/lib/worldLoader";
import type { World, NPC } from "@/lib/contracts";
import dynamic from "next/dynamic";
import ThemeInput from "@/components/theme-input/ThemeInput";
import DialogueOverlay from "@/components/world/DialogueOverlay";
import WorldHud from "@/components/world/WorldHud";
import Crosshair from "@/components/world/Crosshair";
import ControlsHint from "@/components/world/ControlsHint";
import WinBanner from "@/components/world/WinBanner";

// Three.js / R3F depend on `window` — never render on the server.
const World3DScene = dynamic(
  () => import("@/components/world3d/World3DScene"),
  { ssr: false },
);

/**
 * Requests OS-level fullscreen on the given element, or exits if already fullscreen.
 * Silently no-ops on unsupported browsers.
 *
 * @param el - The element to enter/exit fullscreen on.
 */
function toggleFullscreen(el: HTMLElement): void {
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  }
}

/**
 * The Genesis home page.
 *
 * State machine:
 *  - idle (no world): show ThemeInput landing screen.
 *  - loading: show spinner on the landing screen.
 *  - error: show error banner with retry.
 *  - world ready: show fullscreen 3D canvas with HUD overlays.
 */
export default function Home() {
  const [healthStatus, setHealthStatus] = useState<"checking" | "ok" | "down">("checking");
  const [world, setWorld]     = useState<World | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [activeNpc, setActiveNpc]   = useState<NPC | null>(null);
  const [cameraMode, setCameraMode] = useState<"first" | "third">("third");
  const [won, setWon]               = useState(false);

  // Ref for the world container — used by the Fullscreen API.
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getHealth()
      .then((r) => setHealthStatus(r.status === "ok" ? "ok" : "down"))
      .catch(() => setHealthStatus("down"));
  }, []);

  /**
   * Generates a new world from the supplied theme string.
   *
   * @param inputTheme - Theme submitted by ThemeInput.
   */
  const handleGenerate = async (inputTheme: string): Promise<void> => {
    setLoading(true);
    setError(null);
    setWorld(null);
    setWon(false);
    setActiveNpc(null);

    try {
      const w = await createWorld(inputTheme);
      setWorld(w);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate world");
    } finally {
      setLoading(false);
    }
  };

  /** Resets all world state and exits fullscreen. */
  const handleNewWorld = useCallback((): void => {
    document.exitFullscreen?.().catch(() => {});
    setWorld(null);
    setError(null);
    setActiveNpc(null);
    setWon(false);
    setCameraMode("third");
  }, []);

  /** Toggles camera between first-person and third-person. */
  const handleCameraToggle = useCallback((): void =>
    setCameraMode((m) => (m === "first" ? "third" : "first")), []);

  /** Toggles OS-level fullscreen on the world container. */
  const handleFullscreen = useCallback((): void => {
    const el = containerRef.current;
    if (el) toggleFullscreen(el);
  }, []);

  const healthColor =
    healthStatus === "ok"   ? "text-green-400" :
    healthStatus === "down" ? "text-red-400"   : "text-gray-400";

  // ── World view: fullscreen canvas with HUD overlays ─────────────────────────
  if (world) {
    return (
      <div
        ref={containerRef}
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", overflow: "hidden", background: "#000" }}
      >
        <World3DScene
          world={world}
          onTalk={setActiveNpc}
          mode={cameraMode}
          onWin={() => setWon(true)}
        />

        <WorldHud
          world={world}
          cameraMode={cameraMode}
          onNewWorld={handleNewWorld}
          onCameraToggle={handleCameraToggle}
          onFullscreen={handleFullscreen}
        />

        <Crosshair visible={cameraMode === "first"} />
        <ControlsHint visible />
        <WinBanner label={world.objective.label} visible={won} onNewWorld={handleNewWorld} />

        <DialogueOverlay
          worldId={world.id}
          npc={activeNpc}
          onClose={() => setActiveNpc(null)}
        />
      </div>
    );
  }

  // ── Landing screen ───────────────────────────────────────────────────────────
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 p-6">
      <div className={`absolute right-4 top-4 font-mono text-xs ${healthColor}`}>
        backend: {healthStatus}
      </div>

      <h1 className="text-3xl font-semibold tracking-tight">Genesis</h1>

      {!loading && <ThemeInput onSubmit={handleGenerate} loading={loading} />}

      {loading && (
        <p className="text-sm text-gray-400">Generating your world&hellip;</p>
      )}

      {error && (
        <div className="rounded-md border border-red-500 bg-red-900/20 px-4 py-3 text-sm text-red-300">
          {error}
          <button onClick={() => setError(null)} className="ml-3 underline hover:no-underline">
            Try again
          </button>
        </div>
      )}
    </main>
  );
}
