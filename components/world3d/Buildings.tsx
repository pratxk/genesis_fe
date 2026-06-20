"use client";

/**
 * Buildings — instanced mesh pair for wall tiles rendered as stylized buildings.
 *
 * Every tile where `tiles[y][x] === 1` becomes a building with:
 *  - A BODY: InstancedMesh of boxes with deterministic varied height (1.6–4.6 u).
 *  - A ROOF: InstancedMesh of slightly overhanging flat boxes in a warm roof colour.
 *
 * Heights and per-building colour tints are seeded from tile coordinates via
 * `tileHash`/`buildingHeight`, so the same world always reproduces the same skyline.
 * Two InstancedMesh draw-calls handle grids up to 60×36 (2 160 buildings).
 */

import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld, buildingHeight, tileHash } from "./grid3d";

/** Props for the Buildings component. */
interface BuildingsProps {
  /** The world whose tiles and palette define building geometry and colour. */
  world: World;
}

/** Overhang of roof slab beyond the body footprint on each side (world units). */
const ROOF_OVERHANG = 0.06;

/** Roof slab thickness in world units. */
const ROOF_THICKNESS = 0.1;

/** Warm terracotta/dark-brown roof base colour (HSL). */
const ROOF_BASE_H = 18;
const ROOF_BASE_S = 55;
const ROOF_BASE_L = 28;

/** Body colour brightness variance (±fraction of luminance). */
const BODY_L_VARIANCE = 0.12;

/** Scratch objects reused across the loop — never allocated inside the loop. */
const _mat4 = new THREE.Matrix4();
const _bodyColor = new THREE.Color();
const _roofColor = new THREE.Color();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/**
 * Applies per-instance matrix and colour for a body or roof InstancedMesh.
 *
 * @param mesh   - The InstancedMesh to update.
 * @param index  - Instance index.
 * @param px     - World X centre of the tile.
 * @param py     - World Y centre (midpoint of box height).
 * @param pz     - World Z centre of the tile.
 * @param sx     - Scale X.
 * @param sy     - Scale Y (= actual height for body, ROOF_THICKNESS for roof).
 * @param sz     - Scale Z.
 * @param color  - Colour for this instance.
 */
function applyInstance(
  mesh: THREE.InstancedMesh,
  index: number,
  px: number,
  py: number,
  pz: number,
  sx: number,
  sy: number,
  sz: number,
  color: THREE.Color,
): void {
  _pos.set(px, py, pz);
  _scale.set(sx, sy, sz);
  _quat.identity();
  _mat4.compose(_pos, _quat, _scale);
  mesh.setMatrixAt(index, _mat4);
  mesh.setColorAt(index, color);
}

/**
 * Renders all wall tiles as two InstancedMesh objects (bodies + roofs).
 * Heights and colours are deterministic — seeded from tile (col, row).
 *
 * @param world - World data (tiles + palette).
 */
export default function Buildings({ world }: BuildingsProps) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const roofRef = useRef<THREE.InstancedMesh>(null);

  /** Collect all building tile descriptors once; tiles are immutable per world. */
  const buildings = useMemo(() => {
    const result: Array<{ wx: number; wz: number; col: number; row: number; h: number }> = [];
    const { tiles } = world;

    for (let row = 0; row < tiles.length; row++) {
      const tileRow = tiles[row];
      for (let col = 0; col < tileRow.length; col++) {
        if (tileRow[col] === 1) {
          const [wx, , wz] = tileToWorld(col, row, 0);
          result.push({ wx, wz, col, row, h: buildingHeight(col, row) });
        }
      }
    }

    return result;
  }, [world]);

  /** Write instance matrices + colours once buildings list is known. */
  useEffect(() => {
    const body = bodyRef.current;
    const roof = roofRef.current;
    if (!body || !roof) return;

    const baseColor = new THREE.Color(world.palette.wall);
    const baseHsl = { h: 0, s: 0, l: 0 };
    baseColor.getHSL(baseHsl);

    buildings.forEach(({ wx, wz, col, row, h }, i) => {
      const hash = tileHash(col, row);

      // Per-building body colour: slight hue shift ±5° + brightness ±12%.
      const hueShift = ((hash % 11) - 5) / 360;
      const lShift = (((hash >> 4) % 25) / 100 - BODY_L_VARIANCE / 2);
      _bodyColor.setHSL(
        (baseHsl.h + hueShift + 1) % 1,
        Math.min(1, baseHsl.s),
        Math.max(0.05, Math.min(0.95, baseHsl.l + lShift)),
      );

      // Per-building roof colour: warm brown with slight lightness variation.
      const roofLShift = ((hash >> 8) % 15) / 100;
      _roofColor.setHSL(
        ROOF_BASE_H / 360,
        ROOF_BASE_S / 100,
        ROOF_BASE_L / 100 + roofLShift,
      );

      // Body: centred at h/2, full tile footprint (1×h×1 via scale).
      applyInstance(body, i, wx, h / 2, wz, 1, h, 1, _bodyColor);

      // Roof: sits atop the body, overhangs slightly.
      applyInstance(
        roof,
        i,
        wx,
        h + ROOF_THICKNESS / 2,
        wz,
        1 + ROOF_OVERHANG * 2,
        ROOF_THICKNESS,
        1 + ROOF_OVERHANG * 2,
        _roofColor,
      );
    });

    body.instanceMatrix.needsUpdate = true;
    roof.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (roof.instanceColor) roof.instanceColor.needsUpdate = true;
  }, [buildings, world.palette.wall]);

  if (buildings.length === 0) return null;

  const count = buildings.length;

  return (
    <>
      {/* Building bodies */}
      <instancedMesh
        ref={bodyRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
      >
        {/* Unit box — scaled per-instance via matrix */}
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={world.palette.wall}
          roughness={0.85}
          metalness={0.05}
          vertexColors
        />
      </instancedMesh>

      {/* Roof slabs */}
      <instancedMesh
        ref={roofRef}
        args={[undefined, undefined, count]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          roughness={0.9}
          metalness={0}
          vertexColors
        />
      </instancedMesh>
    </>
  );
}
