"use client";

/**
 * useChat — manages chat state and NPC communication for DialogueOverlay.
 *
 * Encapsulates:
 *  - The message history (seeded with the NPC's greeting on first open).
 *  - The pending "thinking…" state while awaiting a backend reply.
 *  - The last error from a failed `say` call.
 *  - The `sendMessage` action (posts to npcClient, appends reply + thought).
 *
 * The hook resets state whenever `npcId` changes so a fresh conversation
 * starts for each NPC.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { say } from "@/lib/npcClient";
import type { ChatEntry } from "./ChatMessage";

/** Return type of the useChat hook. */
export interface UseChatReturn {
  /** Ordered list of chat messages to render. */
  messages: ChatEntry[];
  /** True while the backend is processing a reply. */
  thinking: boolean;
  /** Last error message string, or null when no error. */
  error: string | null;
  /**
   * Sends a player message to the NPC and appends the reply.
   *
   * @param text - The player's message text.
   */
  sendMessage: (text: string) => Promise<void>;
}

/** Monotonically incrementing id counter for stable React keys. */
let _nextId = 1;

/** Returns a unique string id for a new chat entry. */
function nextId(): string {
  return String(_nextId++);
}

/**
 * Manages the NPC chat session for a single NPC.
 *
 * @param worldId  - The world the NPC belongs to.
 * @param npcId    - The NPC's unique id.
 * @param greeting - The NPC's initial greeting line (seeds the history).
 * @returns        Chat state + sendMessage action.
 */
export function useChat(
  worldId: string,
  npcId: string,
  greeting: string,
): UseChatReturn {
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [thinking, setThinking] = useState(false);
  const [error, setError]       = useState<string | null>(null);

  // Stable ref to avoid including `messages` in sendMessage's dependency array.
  const appendRef = useRef(setMessages);
  appendRef.current = setMessages;

  // Seed conversation with the NPC greeting whenever the NPC changes.
  useEffect(() => {
    setMessages([{ id: nextId(), role: "npc", text: greeting }]);
    setError(null);
  }, [npcId, greeting]);

  const sendMessage = useCallback(async (text: string): Promise<void> => {
    const playerEntry: ChatEntry = { id: nextId(), role: "player", text };
    appendRef.current((prev) => [...prev, playerEntry]);

    setThinking(true);
    setError(null);

    try {
      const response = await say(worldId, npcId, text);

      const npcEntry: ChatEntry = {
        id:      nextId(),
        role:    "npc",
        text:    response.reply,
        thought: response.thought,
      };

      appendRef.current((prev) => [...prev, npcEntry]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
    } finally {
      setThinking(false);
    }
  }, [worldId, npcId]);

  return { messages, thinking, error, sendMessage };
}
