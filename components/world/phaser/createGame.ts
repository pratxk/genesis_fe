/**
 * Phaser.Game factory for the Genesis world canvas.
 *
 * `buildGame` is the single entry point called by the React component's
 * mount effect. It dynamically imports Phaser (keeping SSR safe), creates
 * the game config, and returns the running `Phaser.Game` instance so the
 * caller can destroy it on unmount.
 */

import type { MutableRefObject } from "react";
import type { World, NPC } from "@/lib/contracts";
import { TILE } from "./constants";
import { buildWorldScene } from "./WorldScene";

/**
 * Asynchronously bootstraps a Phaser game inside the given DOM container.
 *
 * Phaser is loaded via a dynamic `import("phaser")` so it is never evaluated
 * during server-side rendering. Call this inside a `useEffect` and destroy
 * the returned game instance in the cleanup function.
 *
 * @param container - The DOM element that Phaser will mount the canvas into.
 * @param world     - World data (grid, tiles, palette, spawn, NPCs, …).
 * @param onTalkRef - Ref whose `.current` opens the NPC dialogue overlay.
 * @returns         The running `Phaser.Game` instance (typed as `unknown` to
 *                  avoid importing Phaser types at the top level in the wrapper).
 */
export async function buildGame(
  container: HTMLDivElement,
  world: World,
  onTalkRef: MutableRefObject<(npc: NPC) => void>,
): Promise<unknown> {
  const Phaser = (await import("phaser")).default;

  const canvasW = world.grid.width * TILE;
  const canvasH = world.grid.height * TILE;

  const scene = buildWorldScene(Phaser, world, onTalkRef, canvasW, canvasH);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width: canvasW,
    height: canvasH,
    parent: container,
    backgroundColor: world.palette.wall,
    scene: [scene],
    physics: { default: "arcade" },
    audio: { noAudio: true },
  });

  return game;
}
