/**
 * Player creation, movement, and win-condition checking for the Phaser World scene.
 *
 * `createPlayer` places the player sprite and camera follow.
 * `movePlayer` applies grid-based movement, wall collision, and win detection.
 *
 * Phaser types are imported as `type` (erased at runtime) so this module
 * stays SSR-safe — it never executes Phaser, only receives live Phaser
 * objects from the scene.
 */

import type Phaser from "phaser";
import type { World } from "@/lib/contracts";
import { hexToInt } from "@/lib/color";
import { TILE, DEPTH } from "./constants";

/** Minimal runtime state for the player character. */
export interface PlayerData {
  tileX: number;
  tileY: number;
  rect: Phaser.GameObjects.Rectangle;
}

/**
 * Creates the player rectangle at the world's spawn tile and configures the
 * camera to follow it with light lerp.
 *
 * @param scene   - The active Phaser scene.
 * @param world   - World data (spawn position, palette, grid size).
 * @param canvasW - Total canvas width in pixels, used to set camera bounds.
 * @param canvasH - Total canvas height in pixels, used to set camera bounds.
 * @returns       The newly created player data object.
 */
export function createPlayer(
  scene: Phaser.Scene,
  world: World,
  canvasW: number,
  canvasH: number,
): PlayerData {
  const rect = scene.add.rectangle(
    world.spawn.x * TILE + TILE / 2,
    world.spawn.y * TILE + TILE / 2,
    TILE - 4,
    TILE - 4,
    hexToInt(world.palette.player),
  );

  rect.setDepth(DEPTH.PLAYER);

  scene.cameras.main.setBounds(0, 0, canvasW, canvasH);
  scene.cameras.main.startFollow(rect, true, 0.1, 0.1);

  return { tileX: world.spawn.x, tileY: world.spawn.y, rect };
}

/**
 * Attempts to move the player by (dx, dy) tiles, enforcing map boundary and
 * wall-collision rules. Updates `player` in place (tileX/tileY/rect position).
 * Shows the win banner when the player reaches the objective.
 *
 * @param player  - Mutable player state to update.
 * @param dx      - Horizontal tile delta (-1, 0, or 1).
 * @param dy      - Vertical tile delta (-1, 0, or 1).
 * @param world   - World data (grid, tiles, objective).
 * @param winText - The win-banner text object; made visible on win.
 */
export function movePlayer(
  player: PlayerData,
  dx: number,
  dy: number,
  world: World,
  winText: Phaser.GameObjects.Text,
): void {
  const nx = player.tileX + dx;
  const ny = player.tileY + dy;

  // Boundary check
  if (nx < 0 || ny < 0 || nx >= world.grid.width || ny >= world.grid.height) return;

  // Wall collision: non-zero tile is a wall
  if (world.tiles[ny][nx] !== 0) return;

  player.tileX = nx;
  player.tileY = ny;
  player.rect.setPosition(nx * TILE + TILE / 2, ny * TILE + TILE / 2);

  // Win condition
  if (nx === world.objective.x && ny === world.objective.y) {
    winText.setVisible(true);
  }
}
