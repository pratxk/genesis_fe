"use client";

/**
 * Markers — 3D representations of the objective beacon, entities, and NPCs.
 *
 * Supports both v1 (tile-coord) and v2 (continuous world-coord) worlds.
 * v2 worlds include a `terrain` spec so markers are placed at terrain height;
 * v1 worlds use y=0 (flat ground).
 *
 * Objective: emissive glowing cone+cylinder beacon with a pointLight halo.
 * Entities:  small box "crates" at their world position.
 * NPCs:      capsule body + sphere head figure with floating name label.
 */

import { Html } from "@react-three/drei";
import { useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Mesh } from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";
import { heightAt } from "@/lib/terrain";

/** Props for the Markers component. */
interface MarkersProps {
  world: World;
  onTalk: (npc: NPC) => void;
}

// ── NPC dimensions ─────────────────────────────────────────────────────────────
const NPC_BODY_RADIUS = 0.18;
const NPC_BODY_LENGTH = 0.55;
const NPC_HEAD_RADIUS = 0.14;
const NPC_FEET_Y      = NPC_BODY_RADIUS + NPC_BODY_LENGTH / 2;
const NPC_TOTAL_H     = NPC_BODY_RADIUS * 2 + NPC_BODY_LENGTH + NPC_HEAD_RADIUS * 2;

// ── Entity (crate) dimensions ──────────────────────────────────────────────────
const CRATE_SIZE = 0.38;

// ── Objective beacon dimensions ────────────────────────────────────────────────
const BEACON_HEIGHT      = 0.8;
const BEACON_CONE_RADIUS = 0.22;
const BEACON_CONE_HEIGHT = 0.32;

/**
 * Resolves world-space [x, y, z] for a coordinate that may be v1 tile or v2 float.
 * @param wx     - x coordinate (tile col for v1, float for v2).
 * @param wy     - y coordinate (tile row for v1, ignored for v2).
 * @param wz     - z coordinate (only for v2; undefined for v1).
 * @param isV2   - Whether this is a v2 biome world.
 * @param world  - Full world for terrain height lookup.
 */
function resolvePos(wx: number, wy: number, wz: number | undefined, isV2: boolean, world: World): [number, number, number] {
  if (isV2) {
    const x = wx;
    const z = wz ?? wy;
    const y = world.terrain ? heightAt(x, z, world.terrain.seed, world.terrain.hilliness) : 0;
    return [x, y, z];
  }
  const [tx, , tz] = tileToWorld(wx, wy, 0);
  return [tx, 0, tz];
}

/** NPC figure sub-component. */
interface NpcMeshProps { npc: NPC; color: string; onTalk: (npc: NPC) => void; isV2: boolean; world: World; }

function NpcMesh({ npc, color, onTalk, isV2, world }: NpcMeshProps) {
  const bodyRef = useRef<Mesh>(null);
  const [px, py, pz] = resolvePos(npc.x, npc.y, npc.z, isV2, world);

  const handleClick = (e: ThreeEvent<MouseEvent>): void => { e.stopPropagation(); onTalk(npc); };
  const setCursor   = (pointer: boolean): void => { document.body.style.cursor = pointer ? "pointer" : ""; };

  return (
    <group position={[px, py, pz]}>
      <mesh ref={bodyRef} position={[0, NPC_FEET_Y, 0]} onClick={handleClick}
        onPointerOver={() => setCursor(true)} onPointerOut={() => setCursor(false)} castShadow>
        <capsuleGeometry args={[NPC_BODY_RADIUS, NPC_BODY_LENGTH, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.65} metalness={0.05} />
      </mesh>

      <mesh position={[0, NPC_FEET_Y + NPC_BODY_LENGTH / 2 + NPC_BODY_RADIUS + NPC_HEAD_RADIUS, 0]} castShadow>
        <sphereGeometry args={[NPC_HEAD_RADIUS, 10, 8]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>

      <Html position={[0, NPC_TOTAL_H + 0.18, 0]} center distanceFactor={6} style={{ pointerEvents: "none" }}>
        <span style={{ background: "rgba(0,0,0,0.6)", color: "#fff", fontSize: "11px", padding: "1px 5px", borderRadius: "3px", whiteSpace: "nowrap" }}>
          {npc.name}
        </span>
      </Html>
    </group>
  );
}

/**
 * Renders all world markers: glowing objective beacon, entity crates, NPC figures.
 *
 * @param world  - World definition.
 * @param onTalk - Fired when the user clicks an NPC.
 */
export default function Markers({ world, onTalk }: MarkersProps) {
  const { objective, entities, npcs, palette } = world;
  const isV2 = Boolean(world.biome);

  const [ox, oy, oz] = resolvePos(objective.x, objective.y, objective.z, isV2, world);

  return (
    <group>
      {/* ── Objective beacon ───────────────────────────────────────────── */}
      <group position={[ox, oy, oz]}>
        <mesh position={[0, BEACON_HEIGHT / 2, 0]} castShadow>
          <cylinderGeometry args={[0, 0.12, BEACON_HEIGHT, 10]} />
          <meshStandardMaterial color={palette.objective} emissive={palette.objective} emissiveIntensity={1.5} roughness={0.2} metalness={0.3} />
        </mesh>
        <mesh position={[0, BEACON_HEIGHT + BEACON_CONE_HEIGHT / 2, 0]} castShadow>
          <coneGeometry args={[BEACON_CONE_RADIUS, BEACON_CONE_HEIGHT, 10]} />
          <meshStandardMaterial color={palette.objective} emissive={palette.objective} emissiveIntensity={2.0} roughness={0.1} metalness={0.4} />
        </mesh>
        <pointLight position={[0, BEACON_HEIGHT * 0.7, 0]} color={palette.objective} intensity={1.2} distance={4} decay={2} />
      </group>

      {/* ── Entity crates ─────────────────────────────────────────────── */}
      {entities.map((entity) => {
        const [ex, ey, ez] = resolvePos(entity.x, entity.y, entity.z, isV2, world);
        return (
          <mesh key={entity.id} position={[ex, ey + CRATE_SIZE / 2, ez]} castShadow receiveShadow>
            <boxGeometry args={[CRATE_SIZE, CRATE_SIZE, CRATE_SIZE]} />
            <meshStandardMaterial color={palette.entity} roughness={0.9} metalness={0.05} />
          </mesh>
        );
      })}

      {/* ── NPC figures ───────────────────────────────────────────────── */}
      {npcs.map((npc) => (
        <NpcMesh key={npc.id} npc={npc} color={palette.npc} onTalk={onTalk} isV2={isV2} world={world} />
      ))}
    </group>
  );
}
