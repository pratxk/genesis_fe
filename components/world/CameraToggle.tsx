"use client";

/**
 * CameraToggle — DOM overlay button to switch between FP and TP camera modes.
 *
 * Renders as a small button in the top-right corner of the play area.
 * The page owns the `mode` state; this component only calls `onToggle`.
 */

interface CameraToggleProps {
  /** Current camera mode. */
  mode: "first" | "third";
  /** Called when the user clicks the toggle button. */
  onToggle: () => void;
}

/**
 * Toggle button between first-person and third-person camera modes.
 *
 * @param mode     - The currently active camera mode.
 * @param onToggle - Callback to switch the mode.
 */
export default function CameraToggle({ mode, onToggle }: CameraToggleProps) {
  const label = mode === "first" ? "3rd Person" : "1st Person";

  return (
    <button
      onClick={onToggle}
      className="absolute right-2 top-2 z-10 rounded-md border border-gray-600 bg-black/60 px-2 py-1 text-xs text-white hover:border-gray-400 hover:bg-black/80 backdrop-blur"
      aria-label={`Switch to ${label} camera`}
    >
      {label}
    </button>
  );
}
