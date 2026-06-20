/**
 * Tile size in pixels — every map cell is rendered as a TILE×TILE square.
 * Change this one constant to scale the entire game world.
 */
export const TILE = 24;

/**
 * Phaser depth values for layered rendering.
 * Higher values render on top of lower ones.
 */
export const DEPTH = {
  /** Normal map elements (tiles, NPCs, entities, objective). */
  DEFAULT: 0,

  /** Player sprite — always drawn above the map. */
  PLAYER: 10,

  /** Win banner — drawn above everything including the player. */
  WIN_BANNER: 20,
} as const;
