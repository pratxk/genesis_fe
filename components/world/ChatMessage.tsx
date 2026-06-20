"use client";

/**
 * ChatMessage — renders a single message bubble in the NPC chat overlay.
 *
 * Handles three roles: "player" (right-aligned), "npc" (left-aligned),
 * and an optional subtle "thought" line that appears below an NPC reply.
 */

/** Discriminated role for a chat message bubble. */
export type MessageRole = "player" | "npc";

/** A single entry in the chat history. */
export interface ChatEntry {
  /** Unique key for React list rendering. */
  id: string;
  /** Who sent the message. */
  role: MessageRole;
  /** The main message text. */
  text: string;
  /** Optional first-person reasoning line (NPC only, rendered subtly). */
  thought?: string | null;
}

interface ChatMessageProps {
  /** The chat entry to render. */
  entry: ChatEntry;
}

/**
 * Renders a single chat bubble for a player or NPC message.
 * NPC messages include an optional subtle "thought" annotation.
 *
 * @param entry - The chat entry to display.
 */
export default function ChatMessage({ entry }: ChatMessageProps) {
  const isPlayer = entry.role === "player";

  return (
    <div className={`flex flex-col ${isPlayer ? "items-end" : "items-start"} gap-0.5`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
          isPlayer
            ? "bg-accent/20 text-ink"
            : "bg-surface-raised text-ink"
        }`}
      >
        {entry.text}
      </div>

      {!isPlayer && entry.thought && (
        <p className="max-w-[80%] px-1 text-xs italic text-ink-muted opacity-60">
          {entry.thought}
        </p>
      )}
    </div>
  );
}
