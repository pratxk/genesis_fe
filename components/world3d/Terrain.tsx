"use client";

/**
 * Terrain — subdivided PlaneGeometry displaced by heightAt and vertex-colored
 * by biome palette. Falls back to a flat green plane when no TerrainSpec is given.
 */

import { useMemo } from "react";
import * as THREE from "three";
import type { TerrainSpec, Palette } from "@/lib/contracts";
import { heightAt, slopeAt, terrainColor } from "@/lib/terrain";

interface TerrainProps {
  /** Optional terrain specification; renders a flat fallback plane when absent. */
  terrain: TerrainSpec | undefined;
  /** Biome palette used for vertex coloring. */
  palette: Palette;
}

/** Build a vertex-colored, height-displaced geometry from a TerrainSpec. */
function buildTerrainGeometry(
  size: number,
  hilliness: number,
  seed: number,
  palette: Palette,
): THREE.BufferGeometry {
  const rawSegs = Math.floor(size * 1.5);
  const segs = Math.min(rawSegs, 200);

  const g = new THREE.PlaneGeometry(size, size, segs, segs);
  g.rotateX(-Math.PI / 2);

  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wz = pos.getZ(i);
    const h = heightAt(wx, wz, seed, hilliness);
    pos.setY(i, h);

    const slope = slopeAt(wx, wz, seed, hilliness);
    const hex = terrainColor(h, slope, palette);
    const c = new THREE.Color(hex);
    colors[i * 3]     = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  pos.needsUpdate = true;
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Build a flat fallback plane geometry. */
function buildFlatGeometry(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(60, 60, 1, 1);
  g.rotateX(-Math.PI / 2);
  return g;
}

/**
 * Renders a height-displaced, vertex-colored terrain mesh from a TerrainSpec.
 * Falls back to a flat 60×60 green plane when `terrain` is undefined.
 *
 * @param terrain - Optional terrain specification driving subdivision and height.
 * @param palette - Biome color palette used for vertex coloring.
 */
export default function Terrain({ terrain, palette }: TerrainProps) {
  const geom = useMemo(() => {
    if (!terrain) return buildFlatGeometry();
    return buildTerrainGeometry(
      terrain.size,
      terrain.hilliness,
      terrain.seed,
      palette,
    );
  }, [
    terrain?.size,
    terrain?.hilliness,
    terrain?.seed,
    // palette identity changes trigger rebuild; stringify for stable dep
    palette.grass,
    palette.rock,
    palette.terrain,
  ]);

  if (!terrain) {
    return (
      <mesh geometry={geom} receiveShadow>
        <meshStandardMaterial color={palette.grass ?? "#6a9a3f"} roughness={0.85} metalness={0} />
      </mesh>
    );
  }

  return (
    <mesh geometry={geom} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.85} metalness={0} />
    </mesh>
  );
}
