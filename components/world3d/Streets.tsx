"use client";

/**
 * Streets — cobblestone street tiles covering every walkable (tile===0) floor cell.
 *
 * Renders a single InstancedMesh of thin flat boxes (1×0.06×1) sitting at y≈0.03
 * so they float just above the Ground earth plane and read as paved paths between
 * buildings. A small CanvasTexture (64px) is generated once with subtle grey speckle
 * to suggest individual cobblestones. Per-tile lightness variation is seeded from
 * tile coords via `tileHash` so the same world always reproduces identically.
 */

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld, tileHash } from "./grid3d";

/** Props for the Streets component. */
interface StreetsProps {
  /** The world whose tile array defines which cells get cobblestone. */
  world: World;
}

/** Y elevation of the cobblestone slab — just above the Ground plane. */
const STREET_Y = 0.03;

/** Thickness of the cobblestone slab in world units. */
const STREET_H = 0.06;

/** Base grey hue for streets (cool grey, distinct from building plaster). */
const STREET_BASE_L = 0.52;

/** Lightness variation range per tile (seeded from hash). */
const STREET_L_RANGE = 0.12;

/** Scratch objects reused across the instance loop. */
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, STREET_H, 1);
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

/**
 * Generates a small cobblestone CanvasTexture (64×64 px) with grey speckle.
 * Created once; caller must call dispose() when no longer needed.
 *
 * @returns A THREE.CanvasTexture with RepeatWrapping suitable for street tiles.
 */
function makeCobblesTexture(): THREE.CanvasTexture {
  const SIZE = 64;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CanvasTexture: 2D context unavailable");

  // Base fill — mid cool grey.
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Draw a loose 4×4 cobble grid with mortar lines.
  const COLS = 4;
  const ROWS = 4;
  const cw = SIZE / COLS;
  const ch = SIZE / ROWS;
  const mortar = 2; // px

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      // Deterministic per-cobble lightness (not random — stable across renders).
      const seed = (c * 17 + r * 31) & 0xff;
      const l = 110 + (seed % 30) - 15; // 95..125 in 0-255 range
      ctx.fillStyle = `rgb(${l},${l},${l})`;
      ctx.fillRect(
        c * cw + mortar,
        r * ch + mortar,
        cw - mortar * 2,
        ch - mortar * 2,
      );

      // Subtle highlight on top-left edge of each cobble.
      ctx.fillStyle = `rgba(255,255,255,0.08)`;
      ctx.fillRect(c * cw + mortar, r * ch + mortar, cw - mortar * 2, 1);
      ctx.fillRect(c * cw + mortar, r * ch + mortar, 1, ch - mortar * 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  return tex;
}

/**
 * Renders all walkable tiles (tiles[y][x]===0) as a cobblestone instanced mesh.
 * Sits atop the Ground earth plane; per-tile lightness varies deterministically.
 *
 * @param world - World data providing the tile grid.
 */
export default function Streets({ world }: StreetsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  /** Cobble texture — created once on the client, disposed on unmount. */
  const texture = useMemo<THREE.CanvasTexture | null>(() => {
    if (typeof document === "undefined") return null;
    return makeCobblesTexture();
  }, []);

  /** All walkable tile world positions, collected once per world. */
  const tiles = useMemo(() => {
    const result: Array<{ wx: number; wz: number; col: number; row: number }> = [];
    const { tiles: grid } = world;
    for (let row = 0; row < grid.length; row++) {
      const tileRow = grid[row];
      for (let col = 0; col < tileRow.length; col++) {
        if (tileRow[col] === 0) {
          const [wx, , wz] = tileToWorld(col, row, 0);
          result.push({ wx, wz, col, row });
        }
      }
    }
    return result;
  }, [world]);

  /** Write instance matrices + colours once tile list is known. */
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    tiles.forEach(({ wx, wz, col, row }, i) => {
      const hash = tileHash(col, row);
      const lShift = (hash % 100) / 100;
      const l = STREET_BASE_L + lShift * STREET_L_RANGE - STREET_L_RANGE / 2;

      _color.setHSL(0.58, 0.06, Math.max(0.38, Math.min(0.68, l)));
      _pos.set(wx, STREET_Y, wz);
      _scale.set(1, STREET_H, 1);
      _quat.identity();
      _mat4.compose(_pos, _quat, _scale);
      mesh.setMatrixAt(i, _mat4);
      mesh.setColorAt(i, _color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles]);

  /** Dispose canvas texture on unmount. */
  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  if (tiles.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, tiles.length]}
      receiveShadow
    >
      {/* Unit box scaled per-instance via matrix; thin slab at STREET_H */}
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        map={texture ?? undefined}
        color="#ffffff"
        roughness={0.9}
        metalness={0.0}
      />
    </instancedMesh>
  );
}
