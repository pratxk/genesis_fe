"use client";

/**
 * WinBanner — fullscreen overlay displayed when the player reaches the objective.
 *
 * Absolute-positioned over the 3D canvas. Renders nothing when `visible` is false.
 */

interface WinBannerProps {
  /** The objective label to show as the win message. */
  label: string;
  /** Whether the banner should be visible. */
  visible: boolean;
  /** Called when the user clicks "New World". */
  onNewWorld: () => void;
}

/**
 * Displays a semi-transparent win screen with the objective label.
 *
 * @param label     - The objective text to celebrate.
 * @param visible   - Render the banner when true.
 * @param onNewWorld - Callback to start a new world.
 */
export default function WinBanner({ label, visible, onNewWorld }: WinBannerProps) {
  if (!visible) return null;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.60)",
        zIndex: 30,
      }}
    >
      <p style={{ fontSize: 28, fontWeight: 700, color: "#4ade80", margin: 0 }}>
        {label}
      </p>

      <p style={{ marginTop: 6, fontSize: 14, color: "rgba(255,255,255,0.7)" }}>
        Objective reached!
      </p>

      <button
        onClick={onNewWorld}
        style={{
          marginTop: 20,
          border: "1px solid #4ade80",
          borderRadius: 6,
          padding: "8px 20px",
          background: "transparent",
          color: "#86efac",
          fontSize: 14,
          cursor: "pointer",
        }}
      >
        New World
      </button>
    </div>
  );
}
