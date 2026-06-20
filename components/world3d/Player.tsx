"use client";

/**
 * Player — the player mesh, WASD movement, tile collision, and NPC proximity.
 *
 * - Starts at `world.spawn` and moves at MOVE_SPEED u/s on X/Z.
 * - Movement is camera-relative: forward (W) = the camera's look direction
 *   projected on the XZ plane. `camDirRef` (written by CameraRig each frame)
 *   carries the normalised XZ forward vector so that the direction is always
 *   in sync with PointerLockControls look direction.
 * - Collision: candidate position is rejected per-axis to allow wall-sliding.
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

/** Props for Player. */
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
  /**
   * Camera forward direction on the XZ plane (normalised, length ≈ 1).
   * Written by CameraRig each frame from camera.getWorldDirection().
   * Forward (W) moves along this vector; right (D) moves perpendicular to it.
   */
  camDirRef: MutableRefObject<THREE.Vector3>;
}

/** Scratch vectors reused each frame to avoid per-frame allocations. */
const _right = new THREE.Vector3();
const _up    = new THREE.Vector3(0, 1, 0);

/**
 * Renders the player capsule and drives camera-relative movement via useFrame.
 *
 * @param world     - World definition.
 * @param onWin     - Win callback (fires once on objective reach).
 * @param onTalk    - NPC approach callback.
 * @param posRef    - Shared ref for CameraRig to read player position.
 * @param camDirRef - Shared ref for camera forward direction (camera-relative movement).
 */
export default function Player({ world, onWin, onTalk, posRef, camDirRef }: PlayerProps) {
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

    // Camera forward on XZ (set by CameraRig); right = forward × world-up cross.
    const fwd = camDirRef.current;
    _right.crossVectors(fwd, _up).normalize();

    let dx = 0;
    let dz = 0;

    if (k.forward)  { dx += fwd.x * speed;    dz += fwd.z * speed; }
    if (k.backward) { dx -= fwd.x * speed;    dz -= fwd.z * speed; }
    if (k.right)    { dx += _right.x * speed; dz += _right.z * speed; }
    if (k.left)     { dx -= _right.x * speed; dz -= _right.z * speed; }

    let { x, z } = pos.current;
    x += dx;
    z += dz;

    // Collision check — reject each axis independently to allow wall-sliding.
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
      const ddx = newX - nx;
      const ddz = newZ - nz;
      const dist = Math.sqrt(ddx * ddx + ddz * ddz);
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
