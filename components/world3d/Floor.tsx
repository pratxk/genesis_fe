"use client";

/**
 * Floor — a plane mesh covering the entire tile grid.
 *
 * Sized to `grid.width × grid.height` world units and centered over
 * the tile grid. Uses an AI-art texture when available; falls back to
 * `palette.floor` color. Accepts a texture asynchronously — the material
 * updates when the texture resolves without blocking initial render.
 */

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";

interface FloorProps {
  /** The world whose grid dimensions and palette define the floor. */
  world: World;
  /** Pre-loaded floor texture, or undefined to use palette color. */
  texture?: THREE.Texture;
}

/**
 * Renders a flat plane covering the full tile grid.
 *
 * @param world   - World data (grid size + palette).
 * @param texture - Optional AI-art texture; falls back to palette color.
 */
export default function Floor({ world, texture }: FloorProps) {
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  const { width, height } = world.grid;

  // Center of the grid in world space (Y=0 for the floor plane).
  const [cx, , cz] = tileToWorld(width / 2 - 0.5, height / 2 - 0.5, 0);

  // Apply texture once it resolves; else palette color is already set.
  useEffect(() => {
    if (!matRef.current) return;

    if (texture) {
      texture.repeat.set(width / 4, height / 4);
      matRef.current.map = texture;
      matRef.current.color.set(0xffffff);
    } else {
      matRef.current.map = null;
      matRef.current.color.set(world.palette.floor);
    }

    matRef.current.needsUpdate = true;
  }, [texture, world.palette.floor, width, height]);

  return (
    <mesh
      position={[cx, 0, cz]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        ref={matRef}
        color={world.palette.floor}
        roughness={0.9}
        metalness={0}
      />
    </mesh>
  );
}
