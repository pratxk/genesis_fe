"use client";

/**
 * Markers — 3D representations of the objective, entities, and NPCs.
 *
 * Changes from the old flat-cylinder design:
 *  - Objective: emissive glowing cone+cylinder beacon with a pointLight halo.
 *  - Entities: small box "crates" (palette.entity) with castShadow.
 *  - NPCs: capsule body + sphere head figure (palette.npc) with floating name
 *    label (drei Html), click handler, and pointer-cursor interaction.
 *
 * Proximity auto-talk is unchanged and remains in Player.tsx via posRef.
 */

import { Html } from "@react-three/drei";
import { useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Mesh } from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";

/** Props for the Markers component. */
interface MarkersProps {
  /** World whose objective, entities, and NPCs are rendered. */
  world: World;
  /** Called when the player clicks an NPC mesh. */
  onTalk: (npc: NPC) => void;
}

// ── NPC dimensions ────────────────────────────────────────────────────────────

/** Capsule body radius (world units). */
const NPC_BODY_RADIUS = 0.18;
/** Capsule body height excluding the hemisphere caps (world units). */
const NPC_BODY_LENGTH = 0.55;
/** Head sphere radius (world units). */
const NPC_HEAD_RADIUS = 0.14;
/** Y position of the group origin (feet on floor). */
const NPC_FEET_Y = NPC_BODY_RADIUS + NPC_BODY_LENGTH / 2;
/** Total figure height for label positioning. */
const NPC_TOTAL_H = NPC_BODY_RADIUS * 2 + NPC_BODY_LENGTH + NPC_HEAD_RADIUS * 2;

// ── Entity (crate) dimensions ──────────────────────────────────────────────────

const CRATE_SIZE = 0.38;

// ── Objective beacon dimensions ────────────────────────────────────────────────

const BEACON_RADIUS_BASE = 0.12;
const BEACON_RADIUS_TOP = 0;
const BEACON_HEIGHT = 0.8;
const BEACON_CONE_RADIUS = 0.22;
const BEACON_CONE_HEIGHT = 0.32;

/** Props for the NpcMesh sub-component. */
interface NpcMeshProps {
  npc: NPC;
  color: string;
  onTalk: (npc: NPC) => void;
}

/**
 * Renders one NPC as a capsule body + sphere head figure with a floating name label.
 *
 * @param npc    - NPC definition (id, name, x, y).
 * @param color  - Hex colour string for the figure.
 * @param onTalk - Fired when the user clicks this NPC.
 */
function NpcMesh({ npc, color, onTalk }: NpcMeshProps) {
  const bodyRef = useRef<Mesh>(null);
  const [wx, , wz] = tileToWorld(npc.x, npc.y, 0);

  const handleClick = (e: ThreeEvent<MouseEvent>): void => {
    e.stopPropagation();
    onTalk(npc);
  };

  const setCursor = (pointer: boolean): void => {
    document.body.style.cursor = pointer ? "pointer" : "";
  };

  return (
    <group position={[wx, 0, wz]}>
      {/* Capsule body — clickable */}
      <mesh
        ref={bodyRef}
        position={[0, NPC_FEET_Y, 0]}
        onClick={handleClick}
        onPointerOver={() => setCursor(true)}
        onPointerOut={() => setCursor(false)}
        castShadow
      >
        {/* capsuleGeometry: radius, length (shaft only), capSegments, radialSegments */}
        <capsuleGeometry args={[NPC_BODY_RADIUS, NPC_BODY_LENGTH, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.65} metalness={0.05} />
      </mesh>

      {/* Head sphere */}
      <mesh
        position={[0, NPC_FEET_Y + NPC_BODY_LENGTH / 2 + NPC_BODY_RADIUS + NPC_HEAD_RADIUS, 0]}
        castShadow
      >
        <sphereGeometry args={[NPC_HEAD_RADIUS, 10, 8]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>

      {/* Floating name label — always faces camera via Html distanceFactor. */}
      <Html
        position={[0, NPC_TOTAL_H + 0.18, 0]}
        center
        distanceFactor={6}
        style={{ pointerEvents: "none" }}
      >
        <span
          style={{
            background: "rgba(0,0,0,0.6)",
            color: "#fff",
            fontSize: "11px",
            padding: "1px 5px",
            borderRadius: "3px",
            whiteSpace: "nowrap",
          }}
        >
          {npc.name}
        </span>
      </Html>
    </group>
  );
}

/**
 * Renders all world markers: glowing objective beacon, entity crates, and NPC figures.
 *
 * @param world  - World definition (objective, entities, npcs, palette).
 * @param onTalk - Fired when the user clicks an NPC.
 */
export default function Markers({ world, onTalk }: MarkersProps) {
  const { objective, entities, npcs, palette } = world;
  const [ox, , oz] = tileToWorld(objective.x, objective.y, 0);

  return (
    <group>
      {/* ── Objective beacon ──────────────────────────────────────────────── */}
      <group position={[ox, 0, oz]}>
        {/* Cylinder pillar */}
        <mesh position={[0, BEACON_HEIGHT / 2, 0]} castShadow>
          <cylinderGeometry
            args={[BEACON_RADIUS_TOP, BEACON_RADIUS_BASE, BEACON_HEIGHT, 10]}
          />
          <meshStandardMaterial
            color={palette.objective}
            emissive={palette.objective}
            emissiveIntensity={1.5}
            roughness={0.2}
            metalness={0.3}
          />
        </mesh>

        {/* Cone tip on top */}
        <mesh position={[0, BEACON_HEIGHT + BEACON_CONE_HEIGHT / 2, 0]} castShadow>
          <coneGeometry args={[BEACON_CONE_RADIUS, BEACON_CONE_HEIGHT, 10]} />
          <meshStandardMaterial
            color={palette.objective}
            emissive={palette.objective}
            emissiveIntensity={2.0}
            roughness={0.1}
            metalness={0.4}
          />
        </mesh>

        {/* Halo point light so the beacon illuminates nearby ground. */}
        <pointLight
          position={[0, BEACON_HEIGHT * 0.7, 0]}
          color={palette.objective}
          intensity={1.2}
          distance={4}
          decay={2}
        />
      </group>

      {/* ── Static entity crates ──────────────────────────────────────────── */}
      {entities.map((entity) => {
        const [ex, , ez] = tileToWorld(entity.x, entity.y, 0);
        return (
          <mesh
            key={entity.id}
            position={[ex, CRATE_SIZE / 2, ez]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[CRATE_SIZE, CRATE_SIZE, CRATE_SIZE]} />
            <meshStandardMaterial
              color={palette.entity}
              roughness={0.9}
              metalness={0.05}
            />
          </mesh>
        );
      })}

      {/* ── NPC figures ───────────────────────────────────────────────────── */}
      {npcs.map((npc) => (
        <NpcMesh key={npc.id} npc={npc} color={palette.npc} onTalk={onTalk} />
      ))}
    </group>
  );
}
