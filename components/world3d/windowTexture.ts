/**
 * windowTexture — generates a CanvasTexture pair (diffuse + emissive) for
 * building façades. Designed to tile correctly when applied to a unit-box
 * scaled vertically per building — the window pattern repeats in horizontal
 * floor-bands so stretching in Y doesn't break the grid.
 *
 * Usage:
 *   const { map, emissiveMap } = makeWindowTexture();
 *   // …apply to meshStandardMaterial map + emissiveMap…
 *   // call dispose() on unmount to free GPU memory.
 */

import * as THREE from "three";

/** Return type of {@link makeWindowTexture}. */
export interface WindowTexturePair {
  /** Diffuse map: plaster wall with dark window panes. */
  map: THREE.CanvasTexture;
  /** Emissive map: some windows glow warm; most are black. */
  emissiveMap: THREE.CanvasTexture;
  /** Dispose both textures — call on component unmount. */
  dispose: () => void;
}

/** Canvas size in pixels. Kept small for GPU efficiency. */
const TEX_SIZE = 128;

/** Number of window columns across the texture width. */
const WIN_COLS = 3;

/** Number of floor-band rows in the texture height. */
const WIN_ROWS = 4;

/** Window pane size as fraction of cell width/height. */
const WIN_FRAC = 0.42;

/** Probability (0–1) that a window glows in the emissive map. */
const GLOW_PROB = 0.3;

/** Warm glow colour for lit windows. */
const GLOW_COLOR = "#ffd580";

/**
 * Deterministic pseudo-random from two indices (no Math.random —
 * ensures the same pattern every call).
 *
 * @param c - Column index.
 * @param r - Row index.
 * @returns A value in [0, 1).
 */
function seededRand(c: number, r: number): number {
  const h = ((c * 2246822519 + r * 2654435769) >>> 0) * 0x45d9f3b;
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Builds the diffuse (map) canvas — plaster wall with dark window panes.
 *
 * @returns An HTMLCanvasElement with the diffuse texture painted.
 */
function buildDiffuseCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("windowTexture: 2D context unavailable");

  // Plaster wall background — warm off-white.
  ctx.fillStyle = "#e8dfd0";
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  const cellW = TEX_SIZE / WIN_COLS;
  const cellH = TEX_SIZE / WIN_ROWS;
  const winW = cellW * WIN_FRAC;
  const winH = cellH * WIN_FRAC;

  for (let r = 0; r < WIN_ROWS; r++) {
    for (let c = 0; c < WIN_COLS; c++) {
      const cx = c * cellW + (cellW - winW) / 2;
      const cy = r * cellH + (cellH - winH) / 2;

      // Window pane — dark blue-grey glass.
      ctx.fillStyle = "#2a3548";
      ctx.fillRect(Math.round(cx), Math.round(cy), Math.round(winW), Math.round(winH));

      // Window frame — slightly lighter border.
      ctx.strokeStyle = "#b8a898";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        Math.round(cx) - 1,
        Math.round(cy) - 1,
        Math.round(winW) + 2,
        Math.round(winH) + 2,
      );
    }
  }

  return canvas;
}

/**
 * Builds the emissive canvas — black base, warm glow on randomly-lit windows.
 *
 * @returns An HTMLCanvasElement with the emissive texture painted.
 */
function buildEmissiveCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_SIZE;
  canvas.height = TEX_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("windowTexture: 2D context unavailable");

  // Black base — unlit by default.
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE);

  const cellW = TEX_SIZE / WIN_COLS;
  const cellH = TEX_SIZE / WIN_ROWS;
  const winW = cellW * WIN_FRAC;
  const winH = cellH * WIN_FRAC;

  for (let r = 0; r < WIN_ROWS; r++) {
    for (let c = 0; c < WIN_COLS; c++) {
      if (seededRand(c, r) < GLOW_PROB) {
        const cx = c * cellW + (cellW - winW) / 2;
        const cy = r * cellH + (cellH - winH) / 2;
        ctx.fillStyle = GLOW_COLOR;
        ctx.fillRect(Math.round(cx), Math.round(cy), Math.round(winW), Math.round(winH));
      }
    }
  }

  return canvas;
}

/**
 * Generates a matching diffuse + emissive CanvasTexture pair for building façades.
 * Safe to call only on the client (requires `document`).
 *
 * @returns {@link WindowTexturePair} with map, emissiveMap, and a dispose() helper.
 */
export function makeWindowTexture(): WindowTexturePair {
  const mapCanvas = buildDiffuseCanvas();
  const emissiveCanvas = buildEmissiveCanvas();

  const map = new THREE.CanvasTexture(mapCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  // Repeat: 1 copy per tile face so the pattern fills the unit-box UV.
  map.repeat.set(1, 1);

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.repeat.set(1, 1);

  return {
    map,
    emissiveMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
    },
  };
}
