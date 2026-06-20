/**
 * Map-rendering helpers for the Phaser World scene.
 *
 * Each function draws one layer of the map onto a Phaser.Scene:
 * tiles → objective → entities → NPCs.
 * They are called once inside `create()` and have no update-loop dependency.
 *
 * Phaser types are imported as `type` (erased at runtime) so this module
 * stays SSR-safe — it never executes Phaser, only receives live Phaser
 * objects from the scene.
 */

import type Phaser from "phaser";
import type { MutableRefObject } from "react";
import type { World, NPC } from "@/lib/contracts";
import { hexToInt } from "@/lib/color";
import { TILE } from "./constants";

/**
 * Draws every floor/wall tile as a colored rectangle.
 *
 * @param scene - The active Phaser scene to draw into.
 * @param world - World data containing the tile grid and palette.
 */
export function drawTiles(scene: Phaser.Scene, world: World): void {
  for (let row = 0; row < world.grid.height; row++) {
    for (let col = 0; col < world.grid.width; col++) {
      const color = world.tiles[row][col] === 0
        ? hexToInt(world.palette.floor)
        : hexToInt(world.palette.wall);

      scene.add.rectangle(
        col * TILE + TILE / 2,
        row * TILE + TILE / 2,
        TILE - 1,
        TILE - 1,
        color,
      );
    }
  }
}

/**
 * Draws the objective tile as a distinctive colored rectangle.
 *
 * @param scene - The active Phaser scene to draw into.
 * @param world - World data containing objective position and palette.
 */
export function drawObjective(scene: Phaser.Scene, world: World): void {
  scene.add.rectangle(
    world.objective.x * TILE + TILE / 2,
    world.objective.y * TILE + TILE / 2,
    TILE - 2,
    TILE - 2,
    hexToInt(world.palette.objective),
  );
}

/**
 * Draws all entity tiles as smaller colored rectangles.
 *
 * @param scene - The active Phaser scene to draw into.
 * @param world - World data containing entity list and palette.
 */
export function drawEntities(scene: Phaser.Scene, world: World): void {
  for (const ent of world.entities) {
    scene.add.rectangle(
      ent.x * TILE + TILE / 2,
      ent.y * TILE + TILE / 2,
      TILE - 4,
      TILE - 4,
      hexToInt(world.palette.entity),
    );
  }
}

/**
 * Draws all NPC tiles as interactive rectangles and wires up click handlers.
 *
 * @param scene     - The active Phaser scene to draw into.
 * @param world     - World data containing NPC list and palette.
 * @param onTalkRef - A ref whose `.current` callback is invoked when an NPC is clicked.
 * @returns A map from NPC id to the rectangle game object (kept for future updates).
 */
export function drawNpcs(
  scene: Phaser.Scene,
  world: World,
  onTalkRef: MutableRefObject<(npc: NPC) => void>,
): Map<string, Phaser.GameObjects.Rectangle> {
  const npcRects = new Map<string, Phaser.GameObjects.Rectangle>();

  for (const npc of world.npcs) {
    const rect = scene.add
      .rectangle(
        npc.x * TILE + TILE / 2,
        npc.y * TILE + TILE / 2,
        TILE - 4,
        TILE - 4,
        hexToInt(world.palette.npc),
      )
      .setInteractive();

    rect.on("pointerdown", () => { onTalkRef.current(npc); });
    npcRects.set(npc.id, rect);
  }

  return npcRects;
}
