"use client";

/**
 * Scatter.tsx — Renders all world placements as 3D objects.
 *
 * Each placement is positioned at (x, heightAt(x,z), z) in world space,
 * rotated by placement.rotY, and scaled by placement.scale.
 *
 * TODO (phase 2): Group by kind and use InstancedMesh for pine / tree /
 * bush / rock to reduce draw calls once performance is measured at scale.
 */

import React from "react";
import type { Placement, TerrainSpec, Palette } from "@/lib/contracts";
import { heightAt } from "@/lib/terrain";
import { ModelForKind } from "./modelFor";

/** Props for Scatter. */
interface ScatterProps {
  /** All scatter placements for this world. */
  placements: Placement[];
  /** Terrain spec used to resolve the Y height for each placement. */
  terrain: TerrainSpec;
  /** World palette — accent colour forwarded to models that use it. */
  palette: Palette;
}

/**
 * Renders scatter placements as individual `<group>` elements.
 * Returns null when there are no placements to render.
 *
 * @param placements - Array of scatter placement descriptors.
 * @param terrain    - Terrain spec (seed + hilliness) for height lookup.
 * @param palette    - World palette for accent-colour hints.
 */
export default function Scatter({
  placements,
  terrain,
  palette,
}: ScatterProps): React.ReactElement | null {
  if (!placements || placements.length === 0) return null;

  return (
    <>
      {placements.map((p) => {
        const y = heightAt(p.x, p.z, terrain.seed, terrain.hilliness);
        return (
          <group
            key={p.id}
            position={[p.x, y, p.z]}
            rotation={[0, p.rotY, 0]}
            scale={p.scale}
          >
            <ModelForKind kind={p.kind} color={palette.accent} />
          </group>
        );
      })}
    </>
  );
}
