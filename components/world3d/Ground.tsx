"use client";

/**
 * Ground — a crisp flat plane covering the entire tile grid.
 *
 * Design decisions:
 *  - No stretched AI texture: uses a solid warm-grey stone/earth material
 *    so the floor is always sharp regardless of grid size.
 *  - Colour is derived from `palette.floor` but slightly warmed/brightened
 *    for a pleasant plaza / cobblestone feel under daytime lighting.
 *  - receiveShadow enabled so buildings cast clean shadows onto the ground.
 *  - If `texture` is supplied (AI art), it is tiled per-cell with RepeatWrapping
 *    and NearestFilter so it stays crisp rather than blurry.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { World } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";

/** Props for the Ground component. */
interface GroundProps {
  /** The world whose grid dimensions and palette define the ground plane. */
  world: World;
  /** Optional AI-art texture; if present, tiled per cell and anisotropically filtered. */
  texture?: THREE.Texture;
}

/**
 * Renders a flat receiveShadow plane over the full tile grid.
 * Colour is locked to a pleasant stone/earth tone derived from `palette.floor`.
 *
 * @param world   - World data (grid size + palette).
 * @param texture - Optional pre-loaded AI texture (tiled per cell if supplied).
 */
export default function Ground({ world, texture }: GroundProps) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const { gl } = useThree();

  const { width, height } = world.grid;

  // Centre of the tile grid in world space.
  const [cx, , cz] = tileToWorld(width / 2 - 0.5, height / 2 - 0.5, 0);

  // Apply (or remove) texture whenever the prop changes.
  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;

    if (texture) {
      // Tile per cell — one texture repeat per world unit — so a 64px art
      // texture stays crisp rather than being stretched across the grid.
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(width, height);
      texture.magFilter = THREE.LinearFilter;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.anisotropy = gl.capabilities.getMaxAnisotropy();
      texture.needsUpdate = true;

      mat.map = texture;
      mat.color.set(0xffffff);
    } else {
      mat.map = null;
      // Warm stone/earth: shift palette floor slightly toward warm tan.
      const base = new THREE.Color(world.palette.floor);
      const hsl = { h: 0, s: 0, l: 0 };
      base.getHSL(hsl);
      // Nudge saturation up a touch and lightness into the pleasant mid-range.
      mat.color.setHSL(
        (hsl.h + 0.02) % 1,
        Math.min(1, hsl.s + 0.06),
        Math.max(0.3, Math.min(0.65, hsl.l + 0.08)),
      );
    }

    mat.needsUpdate = true;
  }, [texture, world.palette.floor, width, height, gl]);

  return (
    <mesh
      position={[cx, -0.01, cz]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        ref={matRef}
        color={world.palette.floor}
        roughness={1}
        metalness={0}
      />
    </mesh>
  );
}
