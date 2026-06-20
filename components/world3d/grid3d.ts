/**
 * grid3d — 3D coordinate constants, tile-to-world mapping, and hash utilities.
 *
 * All 3D modules MUST import constants from here so the coordinate
 * system stays consistent across Ground, Buildings, Player, Markers, etc.
 *
 * Convention: tile (x, y) maps to world (x + 0.5, h, y + 0.5).
 * X/Z is the horizontal plane; Y is up.
 */

/** Side length of one tile in world units. */
export const TILE = 1;

/** Minimum building height in world units (base of the skyline range). */
export const BUILDING_H_MIN = 1.6;

/** Height increment per step for deterministic building variation. */
export const BUILDING_H_STEP = 0.6;

/** Number of discrete height levels for buildings. */
export const BUILDING_H_LEVELS = 5;

/** Eye height above the floor for first-person camera. */
export const EYE_H = 0.9;

/** Movement speed in world units per second. */
export const MOVE_SPEED = 3;

/** NPC proximity radius (world units) that triggers auto-talk. */
export const NPC_PROXIMITY = 1.4;

/**
 * Fast deterministic integer hash of two tile coordinates.
 * Produces a stable, unsigned 32-bit-like integer for any (col, row) pair.
 * Used to seed per-building height / colour variation without RNG.
 *
 * @param col - Tile column index.
 * @param row - Tile row index.
 * @returns A non-negative integer hash value.
 */
export function tileHash(col: number, row: number): number {
  // Wang-hash inspired mix using only integer arithmetic safe in JS.
  let h = (col * 2246822519 + row * 2654435769) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Returns the deterministic world-unit height for the building at (col, row).
 * Range: BUILDING_H_MIN .. BUILDING_H_MIN + (BUILDING_H_LEVELS-1)*BUILDING_H_STEP.
 *
 * @param col - Tile column index.
 * @param row - Tile row index.
 * @returns Building height in world units.
 */
export function buildingHeight(col: number, row: number): number {
  return BUILDING_H_MIN + (tileHash(col, row) % BUILDING_H_LEVELS) * BUILDING_H_STEP;
}

/**
 * Converts a tile grid coordinate to a world-space position.
 *
 * @param x - Tile column index (0-based, integer).
 * @param y - Tile row index (0-based, integer).
 * @param h - Optional Y elevation; defaults to 0 (floor level).
 * @returns A [wx, wy, wz] tuple in world-space units.
 */
export function tileToWorld(
  x: number,
  y: number,
  h = 0,
): [number, number, number] {
  return [x + 0.5, h, y + 0.5];
}

/**
 * Checks whether a world-space position collides with a wall tile.
 *
 * @param wx    - World X coordinate.
 * @param wz    - World Z coordinate.
 * @param tiles - Row-major tile array from World (`tiles[y][x]`).
 * @returns True if the position is out-of-bounds or inside a wall tile.
 */
export function isWall(
  wx: number,
  wz: number,
  tiles: number[][],
): boolean {
  const col = Math.floor(wx);
  const row = Math.floor(wz);

  if (row < 0 || row >= tiles.length) return true;
  if (col < 0 || col >= (tiles[row]?.length ?? 0)) return true;

  return tiles[row][col] !== 0;
}
