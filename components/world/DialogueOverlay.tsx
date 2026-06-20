"use client";

/**
 * DialogueOverlay — modal panel for displaying NPC dialogue.
 *
 * Renders nothing when `npc` is null. When an NPC is active, shows their
 * name, role, greeting quote, and persona description in a bottom-anchored
 * (or centered on larger viewports) panel.
 */

import type { NPC } from "@/lib/contracts";

interface DialogueOverlayProps {
  /** The NPC whose dialogue to display. Pass `null` to hide the overlay. */
  npc: NPC | null;
  /** Called when the user dismisses the overlay. */
  onClose: () => void;
}

/**
 * Displays a modal dialogue card for the given NPC.
 * Returns null and renders nothing when no NPC is active.
 *
 * @param npc     - The active NPC, or `null` to hide the overlay.
 * @param onClose - Callback invoked when the close button is pressed.
 */
export default function DialogueOverlay({ npc, onClose }: DialogueOverlayProps) {
  if (!npc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="w-full max-w-md rounded-xl border border-ink-muted bg-surface p-5 shadow-2xl">

        {/* NPC header: name + role + close button */}
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">{npc.name}</h2>
            <p className="text-xs text-ink-muted">{npc.role}</p>
          </div>

          <button
            onClick={onClose}
            className="ml-4 rounded p-1 text-ink-muted hover:text-ink"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Greeting quote */}
        <blockquote className="mb-3 border-l-2 border-accent pl-3 text-sm italic text-ink">
          &ldquo;{npc.greeting}&rdquo;
        </blockquote>

        {/* Persona description */}
        <p className="text-xs text-ink-muted">{npc.persona}</p>
      </div>
    </div>
  );
}
