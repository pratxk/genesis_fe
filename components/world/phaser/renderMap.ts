/**
 * Map-rendering helpers for the Phaser World scene.
 *
 * Each function draws one layer of the map onto a Phaser.Scene:
 * background → tiles → objective → entities → NPCs.
 * They are called once inside `create()` and have no update-loop dependency.
 *
 * P3 texture support: when AI assets are available and loaded successfully,
 * elements are drawn as images. On any load error, the element falls back
 * to the existing palette rect — art is purely additive and never blocks render.
 *
 * Phaser types are imported as `type` (erased at runtime) so this module
 * stays SSR-safe — it never executes Phaser, only receives live Phaser
 * objects from the scene.
 */

import type Phaser from "phaser";
import type { MutableRefObject } from "react";
import type { World, NPC } from "@/lib/contracts";
import { hexToInt } from "@/lib/color";
import { TILE, DEPTH } from "./constants";
import { TEX } from "./textureLoader";

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Returns true when a texture key is available (loaded without error).
 *
 * @param scene   - The Phaser scene whose texture manager to query.
 * @param key     - Texture key to check.
 * @param failed  - Set of keys that failed to load.
 */
function isTexReady(
  scene: Phaser.Scene,
  key: string,
  failed: Set<string>,
): boolean {
  return !failed.has(key) && scene.textures.exists(key);
}

/**
 * Draws a tile-sized image at the given grid position, or falls back to a
 * palette rect when the texture is unavailable.
 *
 * @param scene      - The active Phaser scene.
 * @param texKey     - Texture key to try first.
 * @param failed     - Set of keys that failed during preload.
 * @param px         - Pixel x-center for the element.
 * @param py         - Pixel y-center for the element.
 * @param fallbackColor - Integer color used when falling back to a rect.
 * @param size       - Side length of the rect/image in pixels.
 */
function drawTileElement(
  scene: Phaser.Scene,
  texKey: string,
  failed: Set<string>,
  px: number,
  py: number,
  fallbackColor: number,
  size: number,
): void {
  if (isTexReady(scene, texKey, failed)) {
    scene.add.image(px, py, texKey).setDisplaySize(TILE, TILE);
  } else {
    scene.add.rectangle(px, py, size, size, fallbackColor);
  }
}

// ---------------------------------------------------------------------------
// Public drawing functions
// ---------------------------------------------------------------------------

/**
 * Optionally draws the ambient background image at depth 0 (below tiles).
 * Skipped when the background texture failed to load.
 *
 * @param scene   - The active Phaser scene.
 * @param canvasW - Canvas width in pixels.
 * @param canvasH - Canvas height in pixels.
 * @param failed  - Set of texture keys that failed to load.
 */
export function drawBackground(
  scene: Phaser.Scene,
  canvasW: number,
  canvasH: number,
  failed: Set<string>,
): void {
  if (!isTexReady(scene, TEX.BACKGROUND, failed)) return;

  scene.add
    .image(canvasW / 2, canvasH / 2, TEX.BACKGROUND)
    .setDisplaySize(canvasW, canvasH)
    .setDepth(DEPTH.DEFAULT - 1)
    .setAlpha(0.4);
}

/**
 * Draws every floor/wall tile as a colored rectangle or AI texture image.
 * Falls back to palette rects per tile-type when textures are unavailable.
 *
 * @param scene  - The active Phaser scene to draw into.
 * @param world  - World data containing the tile grid and palette.
 * @param failed - Set of texture keys that failed to load (may be empty).
 */
export function drawTiles(
  scene: Phaser.Scene,
  world: World,
  failed: Set<string> = new Set(),
): void {
  for (let row = 0; row < world.grid.height; row++) {
    for (let col = 0; col < world.grid.width; col++) {
      const isFloor   = world.tiles[row][col] === 0;
      const texKey    = isFloor ? TEX.FLOOR : TEX.WALL;
      const fallback  = isFloor
        ? hexToInt(world.palette.floor)
        : hexToInt(world.palette.wall);

      drawTileElement(
        scene, texKey, failed,
        col * TILE + TILE / 2,
        row * TILE + TILE / 2,
        fallback,
        TILE - 1,
      );
    }
  }
}

/**
 * Draws the objective tile as a distinctive colored rectangle.
 * (No AI texture defined for the objective; always palette rect.)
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
 * (No AI texture defined for entities; always palette rects.)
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
 * Draws all NPC tiles as interactive images (or palette rects on fallback)
 * and wires up click handlers.
 *
 * @param scene     - The active Phaser scene to draw into.
 * @param world     - World data containing NPC list and palette.
 * @param onTalkRef - A ref whose `.current` callback is invoked when an NPC is clicked.
 * @param failed    - Set of texture keys that failed to load (may be empty).
 * @returns A map from NPC id to the game object (image or rect) for future use.
 */
export function drawNpcs(
  scene: Phaser.Scene,
  world: World,
  onTalkRef: MutableRefObject<(npc: NPC) => void>,
  failed: Set<string> = new Set(),
): Map<string, Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle> {
  const npcObjects = new Map<string, Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle>();

  for (const npc of world.npcs) {
    const px = npc.x * TILE + TILE / 2;
    const py = npc.y * TILE + TILE / 2;

    // Use a union type: both Image and Rectangle extend EventEmitter and have .on().
    let obj: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;

    if (isTexReady(scene, TEX.NPC, failed)) {
      obj = scene.add
        .image(px, py, TEX.NPC)
        .setDisplaySize(TILE, TILE)
        .setInteractive();
    } else {
      obj = scene.add
        .rectangle(px, py, TILE - 4, TILE - 4, hexToInt(world.palette.npc))
        .setInteractive();
    }

    // Both Image and Rectangle inherit EventEmitter.on from Phaser.GameObjects.GameObject.
    obj.on("pointerdown", () => { onTalkRef.current(npc); });

    npcObjects.set(npc.id, obj);
  }

  return npcObjects;
}
