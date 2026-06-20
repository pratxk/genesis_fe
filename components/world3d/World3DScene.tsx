"use client";

/**
 * World3DScene — top-level R3F Canvas host for the v2 biome world.
 *
 * Orchestrates the complete scene:
 *  - Lights (daytime rig: Sky + hemisphere + directional sun with shadows).
 *  - Terrain (height-displaced subdivided plane, vertex-colored by biome palette).
 *  - Water (optional semi-transparent plane at terrain.waterLevel).
 *  - Scatter (all world.placements as stylized low-poly primitives).
 *  - Markers (objective beacon, entity crates, NPC figures).
 *  - Player (capsule avatar with terrain walking, jump, placement collision).
 *  - CameraRig (FP pointer-lock or TP follow camera).
 *  - ContactShadows (cheap screen-space AO at terrain level).
 *
 * v1 worlds (grid + tiles) still render via fallback paths in each component.
 * v2 worlds (biome + terrain + placements) use the full biome pipeline.
 *
 * CRITICAL — do NOT:
 *  - Add <SoftShadows> (unpackRGBAToDepth removed in three 0.184 → white screen).
 *  - Add @react-three/postprocessing or N8AO (washed scene white before).
 *  - Set material `vertexColors` on an InstancedMesh that uses setColorAt.
 *
 * Must remain "use client" and must ONLY be imported via next/dynamic({ ssr: false }).
 */

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { World, NPC } from "@/lib/contracts";
import { heightAt } from "@/lib/terrain";
import Terrain from "./Terrain";
import Water from "./Water";
import Scatter from "./Scatter";
import Markers from "./Markers";
import Player from "./Player";
import CameraRig from "./CameraRig";
import Lights from "./Lights";
import { loadWorldTextures, type WorldTextures } from "./textures3d";

/** Props for World3DScene. */
interface World3DSceneProps {
  /** The fully-loaded world to render (v1 or v2). */
  world: World;
  /** Called when the player interacts with an NPC (click or proximity). */
  onTalk: (npc: NPC) => void;
  /** Camera mode passed down from the page. */
  mode: "first" | "third";
  /** Called when the player reaches the objective. */
  onWin: () => void;
}

/**
 * Resolves the initial camera spawn position from a world (v1 tile or v2 continuous).
 *
 * @param world - World definition.
 * @returns [x, y, z] camera starting position.
 */
function resolveInitialCamera(world: World): [number, number, number] {
  if (world.biome && world.terrain) {
    const x = world.spawn.x;
    const z = world.spawn.z ?? world.spawn.y;
    const y = heightAt(x, z, world.terrain.seed, world.terrain.hilliness);
    return [x, y + 6, z + 10];
  }
  // v1: tile-coord spawn (add 0.5 to centre)
  const sx = world.spawn.x + 0.5;
  const sz = world.spawn.y + 0.5;
  return [sx, 4, sz + 6];
}

/**
 * Renders the complete 3D biome scene inside an R3F Canvas.
 *
 * @param world  - The world to render.
 * @param onTalk - NPC interaction callback.
 * @param mode   - Camera mode ("first" or "third").
 * @param onWin  - Win condition callback.
 */
export default function World3DScene({ world, onTalk, mode, onWin }: World3DSceneProps) {
  const [textures, setTextures] = useState<WorldTextures>({});

  // Player writes position here each frame; CameraRig reads to follow.
  const playerPosRef = useRef<THREE.Vector3>(new THREE.Vector3());

  // CameraRig writes XZ forward (normalised); Player reads for WASD.
  const camDirRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, -1));

  const [cx, cy, cz] = resolveInitialCamera(world);

  // Load textures (v1 legacy support — non-blocking optional overlays).
  useEffect(() => {
    void loadWorldTextures(world.assets).then(setTextures);
  }, [world.assets]);

  // Suppress unused-variable warning on textures until v1 Ground is used.
  void textures;

  const isV2      = Boolean(world.biome && world.terrain);
  const terrain   = world.terrain;
  const contactY  = terrain ? 0 : 0.05;

  return (
    <Canvas
      shadows
      gl={{
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.2,
        antialias: true,
      }}
      camera={{ position: [cx, cy, cz], fov: 65, near: 0.1, far: 500 }}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Atmosphere: Sky, fog, and full light rig */}
      <Lights world={world} />

      {/* Terrain: height-displaced subdivided plane (v2) or flat ground (v1) */}
      <Terrain terrain={terrain} palette={world.palette} />

      {/* Water: optional water plane at terrain.waterLevel */}
      {isV2 && terrain && terrain.waterLevel != null && (
        <Water terrain={terrain} palette={world.palette} />
      )}

      {/* Scatter: all world placements as stylized primitives */}
      {isV2 && terrain && world.placements && world.placements.length > 0 && (
        <Scatter
          placements={world.placements}
          terrain={terrain}
          palette={world.palette}
        />
      )}

      {/* Markers: objective beacon, entity crates, NPC figures */}
      <Markers world={world} onTalk={onTalk} />

      {/* Player avatar + movement */}
      <Player
        world={world}
        onWin={onWin}
        onTalk={onTalk}
        posRef={playerPosRef}
        camDirRef={camDirRef}
        mode={mode}
      />

      {/* Camera: FP pointer-lock or TP follow */}
      <CameraRig mode={mode} playerPosRef={playerPosRef} camDirRef={camDirRef} />

      {/* Contact shadows: cheap AO feel at ground level.
          NOTE: do NOT use <SoftShadows> — broken in three 0.184. */}
      <ContactShadows
        position={[0, contactY, 0]}
        scale={120}
        resolution={512}
        far={6}
        blur={2.5}
        opacity={0.4}
        color="#1a1208"
      />
    </Canvas>
  );
}
