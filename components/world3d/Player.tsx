"use client";

/**
 * Player — capsule avatar with terrain-height walking, jump, placement
 * collision, and NPC proximity for both v1 (tile) and v2 (biome) worlds.
 *
 * Movement is camera-relative: W = camera forward projected on XZ.
 * `camDirRef` (written by CameraRig each frame) carries the XZ forward vector.
 *
 * v2 physics:
 *   - heightAt() pins the player to the terrain surface each frame.
 *   - Jump applies a brief upward velocity, then gravity pulls back down.
 *   - Placement collide: radius rejection keeps the player outside solid objects.
 *
 * v1 fallback: tile-based `isWall` collision is used when world.biome is absent.
 */

import { useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group } from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld, NPC_PROXIMITY, isWall } from "./grid3d";
import { useKeyboard } from "./useKeyboard";
import { heightAt } from "@/lib/terrain";

// ---------------------------------------------------------------------------
// Capsule constants
// ---------------------------------------------------------------------------

/** Radius of the player capsule (world units). */
const CAPSULE_RADIUS = 0.3;

/** Shaft length between hemisphere caps (world units). */
const CAPSULE_LENGTH = 0.4;

/** Distance from ground to capsule center. */
const CAPSULE_HALF_H = CAPSULE_RADIUS + CAPSULE_LENGTH / 2;

// ---------------------------------------------------------------------------
// Movement constants
// ---------------------------------------------------------------------------

const WALK_SPEED    = 4;   // world units / sec
const RUN_SPEED     = 8;   // world units / sec (Shift held)
const JUMP_VEL      = 5;   // initial upward velocity (units / sec)
const GRAVITY       = 15;  // downward acceleration (units / sec²)
const WIN_DIST_V2   = 1.5; // objective reach radius (v2)
const NPC_DIST_V2   = 2.0; // NPC talk trigger radius (v2)

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

/** Props for the Player component. */
interface PlayerProps {
  /** The world for spawn, tiles, objective, and NPCs. */
  world: World;
  /** Called once when the player reaches the objective. */
  onWin: () => void;
  /** Called once per approach when the player nears an NPC. */
  onTalk: (npc: NPC) => void;
  /** Shared ref written each frame; CameraRig reads to follow the player. */
  posRef: MutableRefObject<THREE.Vector3>;
  /** Camera XZ forward (normalised). Written by CameraRig; read here for WASD. */
  camDirRef: MutableRefObject<THREE.Vector3>;
  /** "first" = FP (hide avatar mesh); "third" = TP (show avatar mesh). */
  mode: "first" | "third";
}

// ---------------------------------------------------------------------------
// Scratch vectors (avoid per-frame allocation)
// ---------------------------------------------------------------------------

const _right  = new THREE.Vector3();
const _up     = new THREE.Vector3(0, 1, 0);
const _repel  = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Resolve initial spawn position accounting for v1/v2 coordinate convention. */
function resolveSpawn(world: World): [number, number] {
  if (world.biome) {
    // v2: spawn x/z are continuous world coords
    return [world.spawn.x, world.spawn.z ?? world.spawn.y];
  }
  // v1: tile coords → add 0.5 to centre in tile
  return [world.spawn.x + 0.5, world.spawn.y + 0.5];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Renders the player avatar and drives movement, terrain walking, jump,
 * placement collision, win-check, and NPC proximity detection.
 *
 * @param world      - World definition (v1 or v2).
 * @param onWin      - Fired once when the player reaches the objective.
 * @param onTalk     - Fired once per NPC approach.
 * @param posRef     - Shared position ref (written here, read by CameraRig).
 * @param camDirRef  - Camera XZ forward ref (written by CameraRig, read here).
 * @param mode       - Camera mode; hides avatar in first-person.
 */
export default function Player({ world, onWin, onTalk, posRef, camDirRef, mode }: PlayerProps) {
  const keys     = useKeyboard();
  const groupRef = useRef<Group>(null);

  const [sx, sz] = resolveSpawn(world);
  const isV2     = Boolean(world.biome);
  const terrain  = world.terrain;

  // Ground height at spawn so the player starts on the surface.
  const groundY0 = isV2 && terrain
    ? heightAt(sx, sz, terrain.seed, terrain.hilliness)
    : 0;

  const pos    = useRef(new THREE.Vector3(sx, groundY0 + CAPSULE_HALF_H, sz));
  const velY   = useRef(0);
  const onGnd  = useRef(true);
  const hasWon = useRef(false);
  const npcNear = useRef<Record<string, boolean>>({});

  useFrame((_, delta) => {
    const k     = keys.current;
    const speed = (k.run ? RUN_SPEED : WALK_SPEED) * delta;

    // --- horizontal movement (camera-relative) ---
    const fwd = camDirRef.current;
    _right.crossVectors(fwd, _up).normalize();

    let dx = 0;
    let dz = 0;
    if (k.forward)  { dx += fwd.x * speed;    dz += fwd.z * speed; }
    if (k.backward) { dx -= fwd.x * speed;    dz -= fwd.z * speed; }
    if (k.right)    { dx += _right.x * speed; dz += _right.z * speed; }
    if (k.left)     { dx -= _right.x * speed; dz -= _right.z * speed; }

    let nx = pos.current.x + dx;
    let nz = pos.current.z + dz;

    // --- jump ---
    if (k.jump && onGnd.current) {
      velY.current  = JUMP_VEL;
      onGnd.current = false;
    }

    // --- vertical (gravity + terrain snap) ---
    if (!onGnd.current) {
      velY.current -= GRAVITY * delta;
    }
    let ny = pos.current.y + velY.current * delta;

    // --- boundary clamping ---
    if (isV2 && terrain) {
      const half = terrain.size / 2 - 1;
      nx = Math.max(-half, Math.min(half, nx));
      nz = Math.max(-half, Math.min(half, nz));
    } else if (!isV2 && world.tiles && world.tiles.length > 0) {
      // v1: per-axis wall rejection (allow sliding)
      const tiles = world.tiles;
      const newX = isWall(nx, pos.current.z, tiles) ? pos.current.x : nx;
      const newZ = isWall(newX, nz, tiles)           ? pos.current.z : nz;
      nx = newX;
      nz = newZ;
    }

    // --- placement collision (v2 only, after boundary clamping) ---
    if (isV2 && world.placements) {
      for (const p of world.placements) {
        if (!p.collide) continue;
        const minDist = CAPSULE_RADIUS + p.scale * 0.5;
        const cdx = nx - p.x;
        const cdz = nz - p.z;
        const distSq = cdx * cdx + cdz * cdz;
        if (distSq < minDist * minDist && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          _repel.set(cdx / dist, 0, cdz / dist);
          nx = p.x + _repel.x * minDist;
          nz = p.z + _repel.z * minDist;
        }
      }
    }

    // --- terrain-height snap ---
    if (isV2 && terrain) {
      const groundY = heightAt(nx, nz, terrain.seed, terrain.hilliness) + CAPSULE_HALF_H;
      if (ny <= groundY) {
        ny            = groundY;
        velY.current  = 0;
        onGnd.current = true;
      } else {
        onGnd.current = false;
      }
    } else {
      // v1: always on flat ground
      ny            = CAPSULE_HALF_H;
      onGnd.current = true;
      velY.current  = 0;
    }

    pos.current.set(nx, ny, nz);
    posRef.current.copy(pos.current);

    if (groupRef.current) {
      groupRef.current.position.copy(pos.current);
      groupRef.current.visible = mode !== "first";
    }

    // --- win check (once) ---
    if (!hasWon.current) {
      const ox = world.objective.x;
      const oz = isV2 ? (world.objective.z ?? world.objective.y) : world.objective.y;
      const won = isV2
        ? Math.sqrt((nx - ox) ** 2 + (nz - oz) ** 2) < WIN_DIST_V2
        : Math.floor(nx) === ox && Math.floor(nz) === oz;
      if (won) { hasWon.current = true; onWin(); }
    }

    // --- NPC proximity ---
    for (const npc of world.npcs) {
      let nnx: number, nnz: number;
      if (isV2) {
        nnx = npc.x;
        nnz = npc.z ?? npc.y;
      } else {
        const [wx, , wz] = tileToWorld(npc.x, npc.y, 0);
        nnx = wx;
        nnz = wz;
      }

      const dist    = Math.sqrt((nx - nnx) ** 2 + (nz - nnz) ** 2);
      const thresh  = isV2 ? NPC_DIST_V2 : NPC_PROXIMITY;
      const wasNear = npcNear.current[npc.id] ?? false;

      if (dist < thresh && !wasNear) {
        npcNear.current[npc.id] = true;
        onTalk(npc);
      } else if (dist >= thresh && wasNear) {
        npcNear.current[npc.id] = false;
      }
    }
  });

  return (
    <group ref={groupRef} position={pos.current}>
      {/* Body capsule */}
      <mesh castShadow>
        <capsuleGeometry args={[CAPSULE_RADIUS, CAPSULE_LENGTH, 6, 12]} />
        <meshStandardMaterial color={world.palette.player} roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Head sphere */}
      <mesh position={[0, CAPSULE_HALF_H + CAPSULE_RADIUS * 0.9, 0]} castShadow>
        <sphereGeometry args={[CAPSULE_RADIUS * 0.75, 10, 8]} />
        <meshStandardMaterial color={world.palette.player} roughness={0.4} metalness={0.1} />
      </mesh>
    </group>
  );
}
