/**
 * HTTP client for the P4 NPC conversation endpoint.
 *
 * Provides a single `say` function that sends a player message to a specific
 * NPC in a specific world and returns the validated backend response.
 *
 * Error handling:
 *  - Non-2xx HTTP responses throw a descriptive `Error`.
 *  - Response bodies that don't match `SayResponse` shape throw a descriptive `Error`.
 *  - The caller (e.g. DialogueOverlay) is responsible for catching and displaying errors.
 */

import { API_URL } from "./api";
import type { SayRequest, SayResponse } from "./contracts";

// ---------------------------------------------------------------------------
// Internal validation
// ---------------------------------------------------------------------------

/**
 * Narrows an unknown JSON value to a typed `SayResponse`.
 * Throws a clear error when required fields are missing or have the wrong type.
 *
 * @param data - Raw value from `res.json()`.
 * @returns    A fully typed `SayResponse`.
 * @throws     `Error` when the shape is invalid.
 */
function parseSayResponse(data: unknown): SayResponse {
  if (!data || typeof data !== "object") {
    throw new Error("npcClient: response is not an object");
  }

  const r = data as Record<string, unknown>;

  if (typeof r.npc_id !== "string")    throw new Error("npcClient: missing npc_id");
  if (typeof r.reply   !== "string")   throw new Error("npcClient: missing reply");
  if (typeof r.model   !== "string")   throw new Error("npcClient: missing model");

  if (r.thought !== null && typeof r.thought !== "string") {
    throw new Error("npcClient: thought must be string or null");
  }

  if (!Array.isArray(r.memory_used)) {
    throw new Error("npcClient: memory_used must be an array");
  }

  return {
    npc_id:      r.npc_id      as string,
    reply:       r.reply       as string,
    thought:     (r.thought    as string | null) ?? null,
    model:       r.model       as string,
    memory_used: r.memory_used as string[],
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Sends a player message to an NPC and returns the NPC's reply.
 *
 * `POST /worlds/{worldId}/npc/{npcId}/say`
 *
 * @param worldId - The world the NPC belongs to.
 * @param npcId   - The NPC's unique id within the world.
 * @param message - The player's message text.
 * @returns       A validated `SayResponse` containing the NPC's reply.
 * @throws        `Error` on HTTP error or malformed response shape.
 */
export async function say(
  worldId: string,
  npcId: string,
  message: string,
): Promise<SayResponse> {
  const body: SayRequest = { message };

  const res = await fetch(
    `${API_URL}/worlds/${encodeURIComponent(worldId)}/npc/${encodeURIComponent(npcId)}/say`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );

  if (!res.ok) {
    const detail = await res.json().catch(() => ({})) as Record<string, unknown>;
    const msg = typeof detail.detail === "string" ? detail.detail : `HTTP ${res.status}`;
    throw new Error(`npcClient: ${msg}`);
  }

  return parseSayResponse(await res.json());
}
