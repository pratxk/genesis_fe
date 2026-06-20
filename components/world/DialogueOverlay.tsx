"use client";

/**
 * DialogueOverlay — interactive chat panel for NPC conversation (P4).
 *
 * Renders nothing when `npc` is null. When an NPC is active, shows:
 *  - NPC header (name + role) with a close button.
 *  - Scrollable message history, seeded with the NPC's greeting.
 *  - A "thinking…" indicator while the backend responds.
 *  - An error banner when the backend call fails (non-crashing).
 *  - An input + send button for the player to compose messages.
 *
 * Props `worldId` and `npc` are provided by the page; the once-per-approach
 * trigger logic lives in `npcAdjacency.ts` (unchanged).
 */

import { useState, useRef, useEffect, type KeyboardEvent, type FormEvent } from "react";
import type { NPC } from "@/lib/contracts";
import ChatMessage from "./ChatMessage";
import { useChat } from "./useChat";

/** Props for the DialogueOverlay component. */
interface DialogueOverlayProps {
  /** The world the active NPC belongs to. Required to call the say endpoint. */
  worldId: string;
  /** The active NPC, or `null` to hide the overlay. */
  npc: NPC | null;
  /** Called when the user dismisses the overlay. */
  onClose: () => void;
}

/**
 * Interactive NPC chat overlay.
 *
 * @param worldId - World id forwarded to the say endpoint.
 * @param npc     - The active NPC, or `null` to hide the overlay.
 * @param onClose - Callback invoked when the close button is pressed.
 */
export default function DialogueOverlay({ worldId, npc, onClose }: DialogueOverlayProps) {
  const [input, setInput] = useState("");
  const scrollRef         = useRef<HTMLDivElement>(null);

  // Chat state is managed by the hook; it resets on npc change.
  const { messages, thinking, error, sendMessage } = useChat(
    worldId,
    npc?.id ?? "",
    npc?.greeting ?? "",
  );

  // Auto-scroll to the bottom whenever messages update.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, thinking]);

  // Reset local input when the NPC changes.
  useEffect(() => { setInput(""); }, [npc?.id]);

  if (!npc) return null;

  /** Core send logic — trims input, guards against empty/in-flight messages. */
  const doSend = async (): Promise<void> => {
    const text = input.trim();
    if (!text || thinking) return;

    setInput("");
    await sendMessage(text);
  };

  /** Handles form submit (Enter key or Send button). */
  const handleSubmit = (e: FormEvent): void => {
    e.preventDefault();
    void doSend();
  };

  /** Submits on Enter (Shift+Enter is reserved for future multi-line input). */
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void doSend();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="flex w-full max-w-md flex-col rounded-xl border border-ink-muted bg-surface shadow-2xl">

        {/* NPC header: name + role + close button */}
        <div className="flex items-start justify-between border-b border-ink-muted p-4">
          <div>
            <h2 className="text-base font-semibold text-ink">{npc.name}</h2>
            <p className="text-xs text-ink-muted">{npc.role}</p>
          </div>

          <button
            onClick={onClose}
            className="ml-4 rounded p-1 text-ink-muted hover:text-ink"
            aria-label="Close dialogue"
          >
            ✕
          </button>
        </div>

        {/* Scrollable message history */}
        <div
          ref={scrollRef}
          className="flex max-h-64 flex-col gap-2 overflow-y-auto p-4"
        >
          {messages.map((entry) => (
            <ChatMessage key={entry.id} entry={entry} />
          ))}

          {thinking && (
            <p className="text-xs italic text-ink-muted">thinking&hellip;</p>
          )}
        </div>

        {/* Error state — shown inline without crashing */}
        {error && (
          <p className="mx-4 mb-2 rounded bg-red-900/20 px-3 py-1 text-xs text-red-400">
            {error}
          </p>
        )}

        {/* Message input */}
        <form
          onSubmit={handleSubmit}
          className="flex gap-2 border-t border-ink-muted p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Say something…"
            disabled={thinking}
            className="flex-1 rounded border border-ink-muted bg-surface px-3 py-1.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
            className="rounded bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/80 disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
