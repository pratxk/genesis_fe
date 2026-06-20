"use client";

import type { NPC } from "@/lib/contracts";

interface DialogueOverlayProps {
  npc: NPC | null;
  onClose: () => void;
}

export default function DialogueOverlay({ npc, onClose }: DialogueOverlayProps) {
  if (!npc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="w-full max-w-md rounded-xl border border-ink-muted bg-surface p-5 shadow-2xl">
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
        <blockquote className="mb-3 border-l-2 border-accent pl-3 text-sm italic text-ink">
          &ldquo;{npc.greeting}&rdquo;
        </blockquote>
        <p className="text-xs text-ink-muted">{npc.persona}</p>
      </div>
    </div>
  );
}
