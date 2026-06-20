"use client";

/**
 * Player — the player mesh, WASD movement, tile collision, and NPC proximity.
 *
 * - Starts at `world.spawn` and moves at MOVE_SPEED u/s on X/Z.
 * - Collision: candidate position is rejected if the target tile is a wall
 *   or out-of-bounds (`isWall`).
 * - Win: when the player enters the objective tile, `onWin()` is called once.
 * - NPC proximity: when the player moves within NPC_PROXIMITY of an NPC,
 *   `onTalk(npc)` fires once per approach (resets when the player leaves).
 * - Exposes `posRef` (world-space X/Z) for the CameraRig to follow.
 */

import { useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Mesh } from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld, MOVE_SPEED, NPC_PROXIMITY, isWall } from "./grid3d";
import { useKeyboard } from "./useKeyboard";

/** Player cylinder dimensions. */
const PLAYER_RADIUS = 0.2;
const PLAYER_HEIGHT = 0.7;

interface PlayerProps {
  /** The world for spawn, tiles, objective, and NPCs. */
  world: World;
  /** Called when the player reaches the objective tile. Fires once. */
  onWin: () => void;
  /** Called when the player approaches an NPC. Fires once per approach. */
  onTalk: (npc: NPC) => void;
  /**
   * Ref that the CameraRig reads to position/follow the player.
   * This component writes to it every frame.
   */
  posRef: MutableRefObject<THREE.Vector3>;
}

/**
 * Renders the player capsule and drives movement via useFrame.
 *
 * @param world  - World definition.
 * @param onWin  - Win callback (fires once on objective reach).
 * @param onTalk - NPC approach callback.
 * @param posRef - Shared ref for CameraRig to read player position.
 */
export default function Player({ world, onWin, onTalk, posRef }: PlayerProps) {
  const keys = useKeyboard();
  const meshRef = useRef<Mesh>(null);

  const [sx, , sz] = tileToWorld(world.spawn.x, world.spawn.y, 0);
  const pos = useRef(new THREE.Vector3(sx, PLAYER_HEIGHT / 2, sz));

  const hasWon = useRef(false);
  // Maps npc.id -> whether the player is currently inside the proximity zone.
  const npcNear = useRef<Record<string, boolean>>({});

  useFrame((_, delta) => {
    const k = keys.current;
    const speed = MOVE_SPEED * delta;
    let { x, z } = pos.current;

    // Compute movement axes; for simplicity use world axes (not camera-relative).
    if (k.forward)  z -= speed;
    if (k.backward) z += speed;
    if (k.left)     x -= speed;
    if (k.right)    x += speed;

    // Collision check — reject axis independently to allow wall-sliding.
    const newX = isWall(x, pos.current.z, world.tiles) ? pos.current.x : x;
    const newZ = isWall(newX, z, world.tiles) ? pos.current.z : z;

    pos.current.set(newX, pos.current.y, newZ);

    // Sync the shared ref so CameraRig can read it.
    if (posRef.current) {
      posRef.current.copy(pos.current);
    }

    // Sync mesh position.
    if (meshRef.current) {
      meshRef.current.position.copy(pos.current);
    }

    // Win check (once).
    if (!hasWon.current) {
      const tileX = Math.floor(newX);
      const tileZ = Math.floor(newZ);
      if (tileX === world.objective.x && tileZ === world.objective.y) {
        hasWon.current = true;
        onWin();
      }
    }

    // NPC proximity — fire onTalk once per approach; reset when far.
    for (const npc of world.npcs) {
      const [nx, , nz] = tileToWorld(npc.x, npc.y, 0);
      const dx = newX - nx;
      const dz = newZ - nz;
      const dist = Math.sqrt(dx * dx + dz * dz);
      const wasNear = npcNear.current[npc.id] ?? false;

      if (dist < NPC_PROXIMITY && !wasNear) {
        npcNear.current[npc.id] = true;
        onTalk(npc);
      } else if (dist >= NPC_PROXIMITY && wasNear) {
        npcNear.current[npc.id] = false;
      }
    }
  });

  return (
    <mesh ref={meshRef} position={pos.current} castShadow>
      <cylinderGeometry args={[PLAYER_RADIUS, PLAYER_RADIUS, PLAYER_HEIGHT, 12]} />
      <meshStandardMaterial color={world.palette.player} roughness={0.5} />
    </mesh>
  );
}
