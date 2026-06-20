/**
 * Once-per-approach NPC adjacency detection.
 *
 * Fires the onTalk callback when the player steps adjacent (cardinal direction)
 * to an NPC for the first time in that approach. Resets when the player moves
 * away. This prevents the dialogue from re-triggering on every step while the
 * player remains next to the same NPC.
 */

import type { MutableRefObject } from "react";
import type { World, NPC } from "@/lib/contracts";

/**
 * Checks whether the player at (px, py) is cardinally adjacent to any NPC.
 * Calls `onTalk` once per new approach; clears the debounce ref on departure.
 *
 * @param px              - Player's current tile X.
 * @param py              - Player's current tile Y.
 * @param world           - World data containing the NPC list.
 * @param lastAdjacentRef - Ref tracking the last NPC id that triggered dialogue.
 * @param onTalkRef       - Ref whose `.current` is the dialogue open callback.
 */
export function checkNpcAdjacency(
  px: number,
  py: number,
  world: World,
  lastAdjacentRef: { current: string | null },
  onTalkRef: MutableRefObject<(npc: NPC) => void>,
): void {
  const adjacent = world.npcs.find((npc) => {
    const adjDx = Math.abs(npc.x - px);
    const adjDy = Math.abs(npc.y - py);
    return (adjDx === 1 && adjDy === 0) || (adjDx === 0 && adjDy === 1);
  });

  if (adjacent && adjacent.id !== lastAdjacentRef.current) {
    lastAdjacentRef.current = adjacent.id;
    onTalkRef.current(adjacent);
  } else if (!adjacent) {
    lastAdjacentRef.current = null;
  }
}
