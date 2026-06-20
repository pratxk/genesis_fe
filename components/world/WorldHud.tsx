"use client";

/**
 * WorldHud — top-left overlay with world title, objective, and action buttons.
 *
 * Positioned absolutely over the fullscreen canvas. All interactive elements
 * use pointer-events:auto; the wrapper uses pointer-events:none so mouse
 * input reaches the canvas everywhere except the HUD itself.
 */

import type { World } from "@/lib/contracts";

interface WorldHudProps {
  /** The currently loaded world. */
  world: World;
  /** Camera mode, forwarded to the camera toggle button label. */
  cameraMode: "first" | "third";
  /** Called when the user requests a new world. */
  onNewWorld: () => void;
  /** Called when the user clicks the camera toggle. */
  onCameraToggle: () => void;
  /** Called when the user clicks the fullscreen button. */
  onFullscreen: () => void;
}

/**
 * HUD bar rendered over the 3D canvas with world info and control buttons.
 *
 * @param world           - World data (title, objective).
 * @param cameraMode      - Current camera mode.
 * @param onNewWorld      - New-world callback.
 * @param onCameraToggle  - Camera toggle callback.
 * @param onFullscreen    - Fullscreen toggle callback.
 */
export default function WorldHud({
  world,
  cameraMode,
  onNewWorld,
  onCameraToggle,
  onFullscreen,
}: WorldHudProps) {
  const cameraLabel = cameraMode === "first" ? "3rd Person" : "1st Person";

  const btnStyle: React.CSSProperties = {
    pointerEvents: "auto",
    background: "rgba(0,0,0,0.60)",
    backdropFilter: "blur(4px)",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: 6,
    padding: "4px 10px",
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
    cursor: "pointer",
    whiteSpace: "nowrap",
  };

  return (
    /* Wrapper: covers entire canvas but passes clicks through */
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {/* Top-left: title + objective */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 14,
          pointerEvents: "none",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 15,
            fontWeight: 600,
            color: "#ffffff",
            textShadow: "0 1px 4px rgba(0,0,0,0.8)",
          }}
        >
          {world.title}
        </h2>

        <p
          style={{
            margin: "2px 0 0",
            fontSize: 11,
            color: "rgba(255,255,255,0.6)",
            textShadow: "0 1px 3px rgba(0,0,0,0.8)",
          }}
        >
          Goal:&nbsp;{world.objective.label}
        </p>
      </div>

      {/* Top-right: control buttons */}
      <div
        style={{
          position: "absolute",
          top: 10,
          right: 12,
          display: "flex",
          gap: 6,
        }}
      >
        <button
          onClick={onCameraToggle}
          style={btnStyle}
          aria-label={`Switch to ${cameraLabel} camera`}
        >
          {cameraLabel}
        </button>

        <button
          onClick={onFullscreen}
          style={btnStyle}
          aria-label="Toggle fullscreen"
        >
          ⛶ Fullscreen
        </button>

        <button
          onClick={onNewWorld}
          style={btnStyle}
          aria-label="Start a new world"
        >
          New World
        </button>
      </div>
    </div>
  );
}
