/**
 * textures3d — sequential AI-art texture loading for 3D materials.
 *
 * Loads floor and wall textures from `world.assets` ONE AT A TIME
 * to avoid concurrent-request 403s from the free Pollinations provider.
 * Texture URLs are proxied through the Genesis backend (`/assets/image`)
 * to avoid browser-level 403s on direct Pollinations requests.
 *
 * Any individual failure yields `undefined` without throwing; the
 * caller falls back to palette colors in that case.
 */

import * as THREE from "three";
import type { Assets } from "@/lib/contracts";
import { API_URL } from "@/lib/api";

/** Resolved texture pair; either field may be undefined on load failure. */
export interface WorldTextures {
  floor?: THREE.Texture;
  wall?: THREE.Texture;
}

/**
 * Builds a backend-proxied image URL that avoids browser 403s on Pollinations.
 *
 * @param originalUrl - The raw image URL returned by the backend.
 * @returns The proxied URL via `GET {API_URL}/assets/image?u=<encoded>`.
 */
function proxyUrl(originalUrl: string): string {
  return `${API_URL}/assets/image?u=${encodeURIComponent(originalUrl)}`;
}

/**
 * Loads a single texture from a URL (proxied), returning undefined on any error.
 *
 * @param url - The original (unproxied) image URL to load.
 * @returns A resolved THREE.Texture, or undefined if the load fails.
 */
async function loadOne(url: string): Promise<THREE.Texture | undefined> {
  const proxied = proxyUrl(url);

  return new Promise<THREE.Texture | undefined>((resolve) => {
    new THREE.TextureLoader().load(
      proxied,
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
