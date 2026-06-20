/**
 * Texture preloading helpers for P3 AI-generated art.
 *
 * Registers Pollinations image URLs with Phaser's loader and sets up per-key
 * error tracking so callers can fall back to palette rects when a texture
 * fails to load (network error, CORS, etc.).
 *
 * This module is intentionally small: it only handles the "load images and
 * track failures" concern; drawing decisions live in renderMap.ts.
 */

import type Phaser from "phaser";
import type { Assets } from "@/lib/contracts";

/** Stable texture keys used across preload and draw phases. */
export const TEX = {
  FLOOR:      "gen_floor",
  WALL:       "gen_wall",
  PLAYER:     "gen_player",
  NPC:        "gen_npc",
  BACKGROUND: "gen_background",
} as const;

export type TexKey = (typeof TEX)[keyof typeof TEX];

/**
 * Queues all asset URLs for loading via `scene.load.image`.
 * Must be called inside a Phaser `preload()` callback.
 *
 * @param scene  - The active Phaser scene (in its preload phase).
 * @param assets - The `Assets` manifest from the world contract.
 */
export function queueTextureLoads(scene: Phaser.Scene, assets: Assets): void {
  scene.load.image(TEX.FLOOR,      assets.floor);
  scene.load.image(TEX.WALL,       assets.wall);
  scene.load.image(TEX.PLAYER,     assets.player);
  scene.load.image(TEX.NPC,        assets.npc);
  scene.load.image(TEX.BACKGROUND, assets.background);
}

/**
 * Attaches a `loaderror` listener that records which texture keys failed.
 * Returns a `Set` that is populated during loading; check it in `create()`.
 *
 * @param scene - The Phaser scene whose loader to monitor.
 * @returns     A `Set<string>` of texture keys that failed to load.
 */
export function trackLoadErrors(scene: Phaser.Scene): Set<string> {
  const failed = new Set<string>();

  scene.load.on(
    "loaderror",
    (file: { key: string }) => { failed.add(file.key); },
  );

  return failed;
}
