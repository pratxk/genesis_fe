"use client";

/**
 * Water — semi-transparent stylized water plane rendered at waterLevel y.
 * Only renders when terrain.waterLevel is non-null.
 */

import * as THREE from "three";
import type { TerrainSpec, Palette } from "@/lib/contracts";

interface WaterProps {
  terrain: TerrainSpec;
  palette: Palette;
}

/**
 * Renders a semi-transparent water plane at `terrain.waterLevel`.
 * Returns null when waterLevel is not set.
 *
 * @param terrain - Terrain spec supplying size and waterLevel.
 * @param palette - Biome palette; uses `palette.water` for the water color.
 */
export default function Water({ terrain, palette }: WaterProps) {
  if (terrain.waterLevel == null) return null;

  const color = palette.water ?? "#3b6ea5";
  const size = terrain.size;

  return (
    <mesh
      position={[0, terrain.waterLevel, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={0.72}
        roughness={0.1}
        metalness={0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
