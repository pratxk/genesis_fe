/**
 * Converts a CSS hex color string (e.g. "#4ade80") to an integer
 * suitable for Phaser's color APIs (e.g. `add.rectangle(..., color)`).
 *
 * @param hex - A six-digit hex color string with a leading "#".
 * @returns The numeric representation of the color.
 */
export function hexToInt(hex: string): number {
  return parseInt(hex.slice(1), 16);
}
