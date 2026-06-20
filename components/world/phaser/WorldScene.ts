/**
 * Builds the Phaser scene config object for the World scene.
 *
 * `preload()` queues AI texture URLs when `world.assets` is present.
 * `create()` wires up the full scene: tile rendering, player placement,
 * camera follow, win banner, keyboard input, and NPC adjacency checks.
 *
 * Phaser types are imported at the top-level as `type` (erased at runtime)
 * so this module stays SSR-safe — Phaser itself is never executed here,
 * only the runtime Phaser namespace passed in from `buildGame` is used.
 */

import type Phaser from "phaser";
import type { MutableRefObject } from "react";
import type { World, NPC } from "@/lib/contracts";
import { DEPTH } from "./constants";
import { drawTiles, drawObjective, drawEntities, drawNpcs, drawBackground } from "./renderMap";
import { createPlayer, movePlayer } from "./player";
import { setupInput } from "./input";
import { checkNpcAdjacency } from "./npcAdjacency";
import { queueTextureLoads, trackLoadErrors } from "./textureLoader";

/**
 * Returns a Phaser scene configuration that, when started, builds and runs
 * the full game world.
 *
 * @param PhaserLib  - The dynamically imported Phaser runtime (avoids SSR execution).
 * @param world      - Immutable world data to render.
 * @param onTalkRef  - Ref whose `.current` is called to open NPC dialogue.
 * @param canvasW    - Canvas width in pixels (world.grid.width × TILE).
 * @param canvasH    - Canvas height in pixels (world.grid.height × TILE).
 * @returns          A Phaser scene type object ready to pass to `Phaser.Game`.
 */
export function buildWorldScene(
  PhaserLib: typeof Phaser,
  world: World,
  onTalkRef: MutableRefObject<(npc: NPC) => void>,
  canvasW: number,
  canvasH: number,
): Phaser.Types.Scenes.SceneType {
  /** Tracks texture keys that fail during preload so create() can fall back. */
  let failedTextures: Set<string> = new Set();

  return {
    key: "World",

    preload(this: Phaser.Scene) {
      if (!world.assets) return;

      // Track load errors before queuing so the listener is registered first.
      failedTextures = trackLoadErrors(this);
      queueTextureLoads(this, world.assets);
    },

    create(this: Phaser.Scene) {
      // Draw optional ambient background at lowest depth.
      if (world.assets) {
        drawBackground(this, canvasW, canvasH, failedTextures);
      }

      // Draw all map layers in z-order: tiles → objective → entities → NPCs.
      drawTiles(this, world, failedTextures);
      drawObjective(this, world);
      drawEntities(this, world);
      drawNpcs(this, world, onTalkRef, failedTextures);

      // Place player and configure camera.
      const player = createPlayer(this, world, canvasW, canvasH);

      // Win banner — pinned to screen (scrollFactor 0) so it stays centered
      // as the camera follows the player.
      const winText = this.add
        .text(canvasW / 2, canvasH / 2, "YOU WIN!", {
          fontSize: "32px",
          color: "#4ade80",
          backgroundColor: "#000000aa",
          padding: { x: 16, y: 8 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.WIN_BANNER)
        .setScrollFactor(0)
        .setVisible(false);

      // Shared state for once-per-approach NPC dialogue debounce.
      const lastAdjacentRef = { current: null as string | null };

      // Wire keyboard → movement → win/adjacency checks.
      setupInput(this, (dx, dy) => {
        movePlayer(player, dx, dy, world, winText);
        checkNpcAdjacency(
          player.tileX,
          player.tileY,
          world,
          lastAdjacentRef,
          onTalkRef,
        );
      });
    },
  };
}
