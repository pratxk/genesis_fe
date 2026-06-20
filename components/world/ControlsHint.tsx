"use client";

/**
 * ControlsHint — dismissible controls tooltip shown on world load.
 *
 * Appears in the bottom-centre of the viewport the first time a world loads.
 * The user dismisses it by clicking the close button or pressing Escape.
 * Pointer-events are scoped: only the hint box itself is interactive.
 */

import { useState, useEffect, type KeyboardEvent } from "react";

interface ControlsHintProps {
  /** Whether the hint should be shown at all (false hides it entirely). */
  visible: boolean;
}

/**
 * A dismissible hint bar with keyboard/mouse controls summary.
 *
 * @param visible - Show the hint when true (resets each time it becomes true).
 */
export default function ControlsHint({ visible }: ControlsHintProps) {
  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed state whenever the hint becomes visible again (new world).
  useEffect(() => {
    if (visible) setDismissed(false);
  }, [visible]);

  // Dismiss on Escape key press.
  useEffect(() => {
    if (!visible || dismissed) return;

    const onKey = (e: globalThis.KeyboardEvent): void => {
      if (e.key === "Escape") setDismissed(true);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, dismissed]);

  if (!visible || dismissed) return null;

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if (e.key === "Enter" || e.key === " ") setDismissed(true);
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 28,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 20,
        pointerEvents: "none",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          pointerEvents: "auto",
          background: "rgba(0,0,0,0.65)",
          backdropFilter: "blur(4px)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 8,
          padding: "8px 14px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          color: "rgba(255,255,255,0.8)",
          fontSize: 12,
          whiteSpace: "nowrap",
        }}
      >
        <span>
          Click to look&nbsp;·&nbsp;WASD to move&nbsp;·&nbsp;approach an NPC to talk&nbsp;·&nbsp;Esc to release
        </span>

        <button
          onClick={() => setDismissed(true)}
          onKeyDown={handleKeyDown}
          aria-label="Dismiss controls hint"
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "rgba(255,255,255,0.5)",
            fontSize: 14,
            lineHeight: 1,
            padding: 0,
          }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}
