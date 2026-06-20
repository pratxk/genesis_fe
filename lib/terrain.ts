/**
 * terrain.ts — shared terrain math for the v2 biome world.
 *
 * The heightAt function MUST match the backend Python implementation exactly
 * (see v2-biome-contract.md) so objects placed by the AI sit on the ground
 * and the player walks the same surface.
 */

/**
 * Computes terrain height at world position (x, z).
 *
 * Formula is a deterministic sin/cos sum driven by seed and hilliness.
 * Matches the Python implementation on the backend exactly.
 *
 * @param x         - World X coordinate.
 * @param z         - World Z coordinate.
 * @param seed      - World seed (from terrain.seed).
 * @param hilliness - 0 = flat, 1 = very hilly (drives amplitude).
 * @returns Y height in world units.
 */
export function heightAt(x: number, z: number, seed: number, hilliness: number): number {
  const amp = 4.0 * hilliness;
  let h = Math.sin(x * 0.15 + seed * 0.001) * Math.cos(z * 0.15 - seed * 0.0013) * amp;
  h += Math.sin(x * 0.37 - seed * 0.002) * 0.4 * amp;
  return h;
}

/**
 * Computes the slope steepness at (x, z) by sampling four neighbours.
 * Used to decide rock vs grass colouring on steep faces.
 *
 * @param x         - World X coordinate.
 * @param z         - World Z coordinate.
 * @param seed      - World seed.
 * @param hilliness - Hilliness factor.
 * @returns Slope magnitude (0 = flat, higher = steeper).
 */
export function slopeAt(x: number, z: number, seed: number, hilliness: number): number {
  const eps = 0.5;
  const dx = heightAt(x + eps, z, seed, hilliness) - heightAt(x - eps, z, seed, hilliness);
  const dz = heightAt(x, z + eps, seed, hilliness) - heightAt(x, z - eps, seed, hilliness);
  return Math.sqrt(dx * dx + dz * dz) / (2 * eps);
}

/**
 * Returns a terrain colour hex string based on height and slope,
 * blending between grass (low flat), rock (steep or high), and terrain base.
 *
 * @param h         - Height value from heightAt().
 * @param slope     - Slope value from slopeAt().
 * @param palette   - World palette with grass/rock/terrain colours.
 * @returns Hex colour string.
 */
export function terrainColor(
  h: number,
  slope: number,
  palette: { grass?: string; rock?: string; terrain?: string },
): string {
  const grass   = palette.grass   ?? "#6a9a3f";
  const rock    = palette.rock    ?? "#8a8a8a";
  const terrain = palette.terrain ?? "#7d6b4f";

  // Steep slopes or high peaks → rock
  if (slope > 0.6 || h > 2.5) return rock;
  // Mid-height flat areas → mix terrain/grass
  if (h > 0.8) return terrain;
  return grass;
}
