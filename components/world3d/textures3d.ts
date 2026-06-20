/**
 * textures3d — sequential AI-art texture loading for 3D materials.
 *
 * Loads floor and wall textures from `world.assets` ONE AT A TIME
 * to avoid concurrent-request 403s from the free Pollinations provider.
 * Any individual failure yields `undefined` without throwing; the
 * caller falls back to palette colors in that case.
 */

import * as THREE from "three";
import type { Assets } from "@/lib/contracts";

/** Resolved texture pair; either field may be undefined on load failure. */
export interface WorldTextures {
  floor?: THREE.Texture;
  wall?: THREE.Texture;
}

/**
 * Loads a single texture from a URL, returning undefined on any error.
 *
 * @param url - The image URL to load.
 * @returns A resolved THREE.Texture, or undefined if the load fails.
 */
async function loadOne(url: string): Promise<THREE.Texture | undefined> {
  return new Promise<THREE.Texture | undefined>((resolve) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        resolve(tex);
      },
      undefined,
      () => resolve(undefined),
    );
  });
}

/**
 * Sequentially loads floor then wall textures from the world asset manifest.
 *
 * Sequential loading (not parallel) avoids the free image provider's
 * concurrent-request rate limit. Never throws — failures resolve to undefined.
 *
 * @param assets - The world's asset manifest, or null/undefined if absent.
 * @returns A promise resolving to a WorldTextures object with optional textures.
 */
export async function loadWorldTextures(
  assets: Assets | null | undefined,
): Promise<WorldTextures> {
  if (!assets) return {};

  const floor = await loadOne(assets.floor);
  const wall = await loadOne(assets.wall);

  return { floor, wall };
}
