"use client";

/**
 * Markers — 3D representations of objective, entities, and NPCs.
 *
 * - Objective: glowing sphere in palette.objective color.
 * - Entities: small cylinders in palette.entity color.
 * - NPCs: taller cylinders in palette.npc color with floating name labels
 *   and pointer-cursor interaction; click fires `onTalk(npc)`.
 *
 * Proximity-based auto-talk is handled in Player.tsx via the shared posRef.
 */

import { Html } from "@react-three/drei";
import { useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import type { Mesh } from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld, WALL_H } from "./grid3d";

interface MarkersProps {
  /** The world whose objective, entities, and NPCs are rendered. */
  world: World;
  /** Called when the player clicks an NPC mesh. */
  onTalk: (npc: NPC) => void;
}

/** NPC cylinder dimensions. */
const NPC_RADIUS = 0.22;
const NPC_HEIGHT = WALL_H * 0.85;

/** Entity cylinder dimensions. */
const ENTITY_RADIUS = 0.18;
const ENTITY_HEIGHT = 0.4;

interface NpcMeshProps {
  npc: NPC;
  color: string;
  onTalk: (npc: NPC) => void;
}

/**
 * Renders one NPC as a cylinder with a floating name label above it.
 *
 * @param npc    - NPC definition (id, name, x, y, etc.).
 * @param color  - Hex color for the cylinder body.
 * @param onTalk - Called when the user clicks this NPC.
 */
function NpcMesh({ npc, color, onTalk }: NpcMeshProps) {
  const meshRef = useRef<Mesh>(null);
  const [wx, , wz] = tileToWorld(npc.x, npc.y, 0);

  const handleClick = (e: ThreeEvent<MouseEvent>): void => {
    e.stopPropagation();
    onTalk(npc);
  };

  const setCursor = (pointer: boolean): void => {
    document.body.style.cursor = pointer ? "pointer" : "";
  };

  return (
    <group position={[wx, NPC_HEIGHT / 2, wz]}>
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={() => setCursor(true)}
        onPointerOut={() => setCursor(false)}
        castShadow
      >
        <cylinderGeometry args={[NPC_RADIUS, NPC_RADIUS, NPC_HEIGHT, 12]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>

      {/* Floating name label */}
      <Html
        position={[0, NPC_HEIGHT / 2 + 0.25, 0]}
        center
        distanceFactor={6}
        style={{ pointerEvents: "none" }}
      >
        <span
          style={{
            background: "rgba(0,0,0,0.55)",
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
 * Renders all world markers: objective sphere, entity cylinders, and NPC meshes.
 *
 * @param world  - World definition (objective, entities, npcs, palette).
 * @param onTalk - Called when the user clicks an NPC.
 */
export default function Markers({ world, onTalk }: MarkersProps) {
  const { objective, entities, npcs, palette } = world;
  const [ox, , oz] = tileToWorld(objective.x, objective.y, 0);

  return (
    <group>
      {/* Objective — glowing sphere */}
      <mesh position={[ox, 0.3, oz]} castShadow>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial
          color={palette.objective}
          emissive={palette.objective}
          emissiveIntensity={0.4}
          roughness={0.3}
        />
      </mesh>

      {/* Static entities */}
      {entities.map((entity) => {
        const [ex, , ez] = tileToWorld(entity.x, entity.y, 0);
        return (
          <mesh key={entity.id} position={[ex, ENTITY_HEIGHT / 2, ez]} castShadow>
            <cylinderGeometry args={[ENTITY_RADIUS, ENTITY_RADIUS, ENTITY_HEIGHT, 8]} />
            <meshStandardMaterial color={palette.entity} roughness={0.8} />
          </mesh>
        );
      })}

      {/* NPC meshes with click handler + name label */}
      {npcs.map((npc) => (
        <NpcMesh key={npc.id} npc={npc} color={palette.npc} onTalk={onTalk} />
      ))}
    </group>
  );
}
