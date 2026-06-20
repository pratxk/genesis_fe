"use client";

/**
 * Walls — instanced mesh of extruded wall boxes for the tile grid.
 *
 * Builds a single THREE.InstancedMesh (one draw call) for all tiles
 * where `tiles[y][x] === 1`. Handles grids up to 60×36 (2 160 walls)
 * efficiently. Texture or palette color is applied once on mount and
 * updated when the texture prop changes.
 */

import { useRef, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld, WALL_H } from "./grid3d";

interface WallsProps {
  /** The world whose tiles and palette define wall geometry. */
  world: World;
  /** Pre-loaded wall texture, or undefined to use palette color. */
  texture?: THREE.Texture;
}

/**
 * Renders all wall tiles as a single InstancedMesh.
 *
 * @param world   - World data (tiles + palette).
 * @param texture - Optional AI-art wall texture; falls back to palette color.
 */
export default function Walls({ world, texture }: WallsProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef  = useRef<THREE.MeshStandardMaterial>(null);

  // Collect wall tile positions once (tiles are immutable per world).
  const wallPositions = useMemo<[number, number, number][]>(() => {
    const positions: [number, number, number][] = [];
    const { tiles } = world;

    for (let row = 0; row < tiles.length; row++) {
      const tileRow = tiles[row];
      for (let col = 0; col < tileRow.length; col++) {
        if (tileRow[col] === 1) {
          const [wx, , wz] = tileToWorld(col, row, 0);
          positions.push([wx, WALL_H / 2, wz]);
        }
      }
    }

    return positions;
  }, [world]);

  // Write instance matrices after mount / when world changes.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const matrix = new THREE.Matrix4();

    wallPositions.forEach(([x, y, z], i) => {
      matrix.setPosition(x, y, z);
      mesh.setMatrixAt(i, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  }, [wallPositions]);

  // Apply texture or palette color whenever the texture prop changes.
  useEffect(() => {
    const mat = matRef.current;
    if (!mat) return;

    if (texture) {
      texture.repeat.set(1, 1);
      mat.map = texture;
      mat.color.set(0xffffff);
    } else {
      mat.map = null;
      mat.color.set(world.palette.wall);
    }

    mat.needsUpdate = true;
  }, [texture, world.palette.wall]);

  if (wallPositions.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, wallPositions.length]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[1, WALL_H, 1]} />
      <meshStandardMaterial
        ref={matRef}
        color={world.palette.wall}
        roughness={0.7}
        metalness={0.1}
      />
    </instancedMesh>
  );
}
