"use client";

/**
 * Crosshair — centre-screen dot shown in first-person mode.
 *
 * A tiny, fixed-position DOM element overlaid on the viewport centre.
 * Rendered only when `visible` is true (i.e., mode === "first").
 * Uses pointer-events:none so it never intercepts mouse input.
 */

interface CrosshairProps {
  /** Whether the crosshair should be rendered. */
  visible: boolean;
}

/**
 * Renders a 4 px centre-screen dot for first-person aiming.
 *
 * @param visible - Show the crosshair when true.
 */
export default function Crosshair({ visible }: CrosshairProps) {
  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 20,
      }}
    >
      <div
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: "rgba(255,255,255,0.85)",
          boxShadow: "0 0 3px rgba(0,0,0,0.8)",
        }}
      />
    </div>
  );
}
