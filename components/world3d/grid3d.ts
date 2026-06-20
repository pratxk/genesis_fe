/**
 * grid3d — 3D coordinate constants and tile-to-world mapping.
 *
 * All 3D modules MUST import constants from here so the coordinate
 * system stays consistent across Floor, Walls, Player, Markers, etc.
 *
 * Convention: tile (x, y) maps to world (x + 0.5, h, y + 0.5).
 * X/Z is the horizontal plane; Y is up.
 */

/** Side length of one tile in world units. */
export const TILE = 1;

/** Height of extruded wall boxes in world units. */
export const WALL_H = 1.4;

/** Eye height above the floor for first-person camera. */
export const EYE_H = 0.9;

/** Movement speed in world units per second. */
export const MOVE_SPEED = 3;

/** NPC proximity radius (world units) that triggers auto-talk. */
export const NPC_PROXIMITY = 1.4;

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
 * Checks whether a world-space position collides with a wall.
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
