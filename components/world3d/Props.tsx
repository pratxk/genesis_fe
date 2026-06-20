"use client";

/**
 * Props — deterministic decorative props scattered on walkable tiles.
 *
 * Spawns three prop types using a tile-coordinate hash so the same world always
 * reproduces the same layout. Spawn, objective, NPC, and entity tiles are all
 * excluded. Counts scale with grid area and are capped for performance.
 *
 *  • Trees      — brown cylinder trunk + green cone foliage, castShadow.
 *  • Lamp posts — tall dark metal cylinder + emissive warm sphere top.
 *  • Stalls     — small box counter + two-tone striped awning, castShadow.
 */

import { useMemo } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld, tileHash } from "./grid3d";

/** Props for the Props component. */
interface PropsComponentProps {
  /** The world data used to pick walkable tiles and resolve exclusion tiles. */
  world: World;
}

// ---------------------------------------------------------------------------
// Prop count caps — scales with grid area, hard-capped for performance.
// ---------------------------------------------------------------------------

/** Maximum number of trees to spawn. */
const MAX_TREES = 6;
/** Maximum number of lamp posts to spawn. */
const MAX_LAMPS = 5;
/** Maximum number of market stalls to spawn. */
const MAX_STALLS = 3;

// ---------------------------------------------------------------------------
// Stall awning colour pairs — cheerful, varied.
// ---------------------------------------------------------------------------
const STALL_COLORS: ReadonlyArray<[string, string]> = [
  ["#e84040", "#f7f7f7"],
  ["#2266cc", "#f7e84a"],
  ["#22aa55", "#f7f7f7"],
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns a Set of "col,row" keys for all excluded (non-prop) tiles:
 * spawn, objective, all NPC tiles, and all entity tiles.
 *
 * @param world - The world definition.
 * @returns Set of excluded tile keys.
 */
function buildExcludedSet(world: World): Set<string> {
  const ex = new Set<string>();
  ex.add(`${world.spawn.x},${world.spawn.y}`);
  ex.add(`${world.objective.x},${world.objective.y}`);
  for (const npc of world.npcs) ex.add(`${npc.x},${npc.y}`);
  for (const ent of world.entities) ex.add(`${ent.x},${ent.y}`);
  return ex;
}

/**
 * Picks up to `count` candidate tiles from the walkable set using a
 * deterministic stride based on tile hashes.
 *
 * @param candidates - Array of {col, row} walkable tiles.
 * @param count      - Maximum number to select.
 * @param salt       - Salt value to offset selection from other prop types.
 * @returns Selected subset of candidates.
 */
function pickTiles(
  candidates: ReadonlyArray<{ col: number; row: number; wx: number; wz: number }>,
  count: number,
  salt: number,
): Array<{ col: number; row: number; wx: number; wz: number }> {
  if (candidates.length === 0) return [];
  const step = Math.max(1, Math.floor(candidates.length / count));
  const result: Array<{ col: number; row: number; wx: number; wz: number }> = [];
  for (let i = salt % step; i < candidates.length && result.length < count; i += step) {
    result.push(candidates[i]);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/** @internal Single tree: trunk cylinder + cone foliage. */
function Tree({ wx, wz }: { wx: number; wz: number }) {
  return (
    <group position={[wx, 0, wz]}>
      {/* Trunk */}
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.07, 0.1, 0.8, 6]} />
        <meshStandardMaterial color="#7a4e28" roughness={0.95} metalness={0} />
      </mesh>

      {/* Foliage — stacked cones for a stylized look */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <coneGeometry args={[0.42, 0.9, 7]} />
        <meshStandardMaterial color="#2d7a36" roughness={0.85} metalness={0} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <coneGeometry args={[0.28, 0.7, 7]} />
        <meshStandardMaterial color="#3a9444" roughness={0.85} metalness={0} />
      </mesh>
    </group>
  );
}

/** @internal Single lamp post: dark pole + warm emissive sphere top. */
function LampPost({ wx, wz }: { wx: number; wz: number }) {
  return (
    <group position={[wx, 0, wz]}>
      {/* Pole */}
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.04, 2.0, 6]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.6} metalness={0.7} />
      </mesh>

      {/* Lamp globe — emissive warm light, no shadow cast (tiny) */}
      <mesh position={[0, 2.06, 0]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial
          color="#ffd27f"
          emissive="#ffd27f"
          emissiveIntensity={2.0}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
    </group>
  );
}

/**
 * @internal Single market stall: counter box + striped awning.
 *
 * @param wx         - World X position.
 * @param wz         - World Z position.
 * @param colorIndex - Index into STALL_COLORS for awning colours.
 */
function MarketStall({
  wx,
  wz,
  colorIndex,
}: {
  wx: number;
  wz: number;
  colorIndex: number;
}) {
  const [colA, colB] = STALL_COLORS[colorIndex % STALL_COLORS.length];

  return (
    <group position={[wx, 0, wz]}>
      {/* Counter / table */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.3, 0.5]} />
        <meshStandardMaterial color="#c8a96e" roughness={0.9} metalness={0} />
      </mesh>

      {/* Awning stripe A (primary colour) */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.85, 0.06, 0.55]} />
        <meshStandardMaterial color={colA} roughness={0.8} metalness={0} />
      </mesh>

      {/* Awning stripe B (accent) — offset slightly in Z */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.85, 0.06, 0.28]} />
        <meshStandardMaterial color={colB} roughness={0.8} metalness={0} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * Renders deterministic decorative props (trees, lamp posts, market stalls)
 * on walkable tiles, excluding spawn / objective / NPC / entity tiles.
 *
 * @param world - The world definition.
 */
export default function Props({ world }: PropsComponentProps) {
  const { treeTiles, lampTiles, stallTiles } = useMemo(() => {
    const excluded = buildExcludedSet(world);
    const candidates: Array<{ col: number; row: number; wx: number; wz: number }> = [];
    const { tiles } = world;

    for (let row = 0; row < tiles.length; row++) {
      const tileRow = tiles[row];
      for (let col = 0; col < tileRow.length; col++) {
        if (tileRow[col] === 0 && !excluded.has(`${col},${row}`)) {
          const [wx, , wz] = tileToWorld(col, row, 0);
          candidates.push({ col, row, wx, wz });
        }
      }
    }

    // Sort by hash for stable, non-clustered distribution.
    const sorted = [...candidates].sort(
      (a, b) => tileHash(a.col, a.row) - tileHash(b.col, b.row),
    );

    // Scale counts to grid area (cap at max).
    const area = world.grid.width * world.grid.height;
    const treeCount = Math.min(MAX_TREES, Math.max(2, Math.floor(area / 30)));
    const lampCount = Math.min(MAX_LAMPS, Math.max(1, Math.floor(area / 40)));
    const stallCount = Math.min(MAX_STALLS, Math.max(1, Math.floor(area / 60)));

    // Use different salts so prop types don't cluster at the same tiles.
    const treeTiles = pickTiles(sorted, treeCount, 0);
    // Remove tree tiles from candidates for lamps.
    const treeKeys = new Set(treeTiles.map((t) => `${t.col},${t.row}`));
    const afterTrees = sorted.filter((t) => !treeKeys.has(`${t.col},${t.row}`));
    const lampTiles = pickTiles(afterTrees, lampCount, 3);
    const lampKeys = new Set(lampTiles.map((t) => `${t.col},${t.row}`));
    const afterLamps = afterTrees.filter((t) => !lampKeys.has(`${t.col},${t.row}`));
    const stallTiles = pickTiles(afterLamps, stallCount, 7);

    return { treeTiles, lampTiles, stallTiles };
  }, [world]);

  return (
    <>
      {treeTiles.map(({ col, row, wx, wz }) => (
        <Tree key={`tree-${col}-${row}`} wx={wx} wz={wz} />
      ))}
      {lampTiles.map(({ col, row, wx, wz }) => (
        <LampPost key={`lamp-${col}-${row}`} wx={wx} wz={wz} />
      ))}
      {stallTiles.map(({ col, row, wx, wz }, i) => (
        <MarketStall
          key={`stall-${col}-${row}`}
          wx={wx}
          wz={wz}
          colorIndex={tileHash(col, row) % STALL_COLORS.length}
        />
      ))}
    </>
  );
}
