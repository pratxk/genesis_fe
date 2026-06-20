"use client";

/**
 * modelFor.tsx — Low-poly primitive model registry for scatter placements.
 *
 * One React component per PlacementKind. Structured so real GLB models
 * can drop in per-kind later (phase 2) without changing Scatter.tsx.
 *
 * All meshes use meshStandardMaterial and castShadow=true.
 * No `any` types — all geometry/material props are typed by Three.js.
 */

import React from "react";
import type { PlacementKind } from "@/lib/contracts";

// ---------------------------------------------------------------------------
// Material colour constants (world-object materials, not palette-driven)
// ---------------------------------------------------------------------------
const TRUNK_COLOR   = "#6b4423";
const FOLIAGE_COLOR = "#3a7a35";
const ROCK_COLOR    = "#7a7a7a";
const STONE_COLOR   = "#8a8484";
const WOOD_COLOR    = "#9b6b3a";
const WALL_COLOR    = "#d4c5a0";
const ROOF_COLOR    = "#8b4545";
const LAMP_COLOR    = "#2a2a35";
const DARK_GREEN    = "#2a5c28";
const AWNING_COLOR  = "#c46b35";

// ---------------------------------------------------------------------------
// Individual model components
// ---------------------------------------------------------------------------

/** Stacked-cone pine tree with narrow cylinder trunk. */
export function PineModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.8, 6]} />
        <meshStandardMaterial color={TRUNK_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.3, 0]}>
        <coneGeometry args={[0.7, 1.0, 7]} />
        <meshStandardMaterial color={FOLIAGE_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 2.0, 0]}>
        <coneGeometry args={[0.5, 0.85, 7]} />
        <meshStandardMaterial color={FOLIAGE_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 2.6, 0]}>
        <coneGeometry args={[0.3, 0.65, 7]} />
        <meshStandardMaterial color={FOLIAGE_COLOR} />
      </mesh>
    </group>
  );
}

/** Broadleaf tree: sphere foliage + cylinder trunk. */
export function TreeModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 1.0, 6]} />
        <meshStandardMaterial color={TRUNK_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.6, 0]}>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshStandardMaterial color={FOLIAGE_COLOR} />
      </mesh>
    </group>
  );
}

/** Small dark-green icosahedron bush. */
export function BushModel(): React.ReactElement {
  return (
    <mesh castShadow scale={[1, 0.7, 1]}>
      <icosahedronGeometry args={[0.5, 1]} />
      <meshStandardMaterial color={DARK_GREEN} />
    </mesh>
  );
}

/** Flattened grey icosahedron rock. */
export function RockModel(): React.ReactElement {
  return (
    <mesh castShadow scale={[1, 0.6, 1]}>
      <icosahedronGeometry args={[0.6, 1]} />
      <meshStandardMaterial color={ROCK_COLOR} />
    </mesh>
  );
}

/** Horizontal cylinder log. */
export function LogModel(): React.ReactElement {
  return (
    <mesh castShadow rotation={[0, 0, Math.PI / 2]} position={[0, 0.15, 0]}>
      <cylinderGeometry args={[0.18, 0.2, 1.4, 7]} />
      <meshStandardMaterial color={WOOD_COLOR} />
    </mesh>
  );
}

/** Box body + rotated-box pitched roof house. */
export function HouseModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.75, 0]}>
        <boxGeometry args={[1.6, 1.5, 1.2]} />
        <meshStandardMaterial color={WALL_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.7, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[1.1, 1.1, 1.3]} />
        <meshStandardMaterial color={ROOF_COLOR} />
      </mesh>
    </group>
  );
}

/** Smaller cottage variant. */
export function CottageModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[1.1, 1.1, 0.9]} />
        <meshStandardMaterial color={WALL_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.3, 0]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.8, 0.8, 1.0]} />
        <meshStandardMaterial color={ROOF_COLOR} />
      </mesh>
    </group>
  );
}

/** Tall partially-worn stone pillar ruin. */
export function RuinPillarModel(): React.ReactElement {
  return (
    <mesh castShadow scale={[0.9, 1.0, 0.85]} position={[0, 1.0, 0]}>
      <cylinderGeometry args={[0.22, 0.28, 2.0, 7]} />
      <meshStandardMaterial color={STONE_COLOR} />
    </mesh>
  );
}

/** Thin horizontal fence plank. */
export function FenceModel(): React.ReactElement {
  return (
    <mesh castShadow position={[0, 0.4, 0]}>
      <boxGeometry args={[1.4, 0.12, 0.08]} />
      <meshStandardMaterial color={WOOD_COLOR} />
    </mesh>
  );
}

/** Tall dark pole + small emissive bulb at top. */
export function LampModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 2.0, 5]} />
        <meshStandardMaterial color={LAMP_COLOR} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#fffbe0" emissive="#ffe870" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

/** Box stall body + flat coloured awning on top. */
export function StallModel({ accent }: { accent?: string }): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.2, 1.0, 0.8]} />
        <meshStandardMaterial color={WALL_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 1.1, 0.1]}>
        <boxGeometry args={[1.5, 0.08, 1.0]} />
        <meshStandardMaterial color={accent ?? AWNING_COLOR} />
      </mesh>
    </group>
  );
}

/** Landmark: oversized broadleaf tree — prominent feature. */
export function LandmarkModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.2, 0.3, 1.7, 7]} />
        <meshStandardMaterial color={TRUNK_COLOR} />
      </mesh>
      <mesh castShadow position={[0, 2.7, 0]}>
        <icosahedronGeometry args={[1.6, 1]} />
        <meshStandardMaterial color={FOLIAGE_COLOR} />
      </mesh>
    </group>
  );
}

/** Three small colourful spheres arranged as flowers. */
export function FlowerModel(): React.ReactElement {
  return (
    <group>
      <mesh castShadow position={[-0.2, 0.15, 0]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshStandardMaterial color="#e84a9a" />
      </mesh>
      <mesh castShadow position={[0.15, 0.18, 0.1]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#f5e642" />
      </mesh>
      <mesh castShadow position={[0.05, 0.12, -0.15]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshStandardMaterial color="#7bcfef" />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

/** Props for ModelForKind. */
interface ModelForKindProps {
  /** Which scatter object kind to render. */
  kind: PlacementKind;
  /** Accent colour hint from the world palette (used by stall awning). */
  color?: string;
}

/**
 * Renders the correct low-poly primitive model for a given PlacementKind.
 * Phase 2: swap individual branches for GLB-based components without
 * changing any call-sites in Scatter.tsx.
 */
export function ModelForKind({ kind, color }: ModelForKindProps): React.ReactElement {
  switch (kind) {
    case "pine":         return <PineModel />;
    case "tree":         return <TreeModel />;
    case "bush":         return <BushModel />;
    case "rock":         return <RockModel />;
    case "log":          return <LogModel />;
    case "house":        return <HouseModel />;
    case "cottage":      return <CottageModel />;
    case "ruin_pillar":  return <RuinPillarModel />;
    case "fence":        return <FenceModel />;
    case "lamp":         return <LampModel />;
    case "stall":        return <StallModel accent={color} />;
    case "landmark":     return <LandmarkModel />;
    case "flower":       return <FlowerModel />;
  }
}
