"use client";

/**
 * World3DScene — the top-level R3F Canvas host for the stylized 3D town.
 *
 * Orchestrates:
 *  - Canvas with shadows + ACESFilmic tone mapping for a bright, film-like look.
 *  - Lights (hemisphere + directional sun + procedural Sky) via Lights.tsx.
 *  - Ground (crisp floor plane, no blurry stretched texture) via Ground.tsx.
 *  - Buildings (instanced varied-height buildings + roofs) via Buildings.tsx.
 *  - Markers (beacon, crates, NPC figures) via Markers.tsx.
 *  - Player (capsule) + CameraRig (FP / raised TP) via their respective files.
 *  - Texture loading is retained but textures are no longer the primary look.
 *
 * Must remain `"use client"` and must ONLY be imported via next/dynamic
 * with `{ ssr: false }` — three.js requires browser globals.
 */

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";
import { loadWorldTextures, type WorldTextures } from "./textures3d";
import Ground from "./Ground";
import Buildings from "./Buildings";
import Streets from "./Streets";
import Props from "./Props";
import Markers from "./Markers";
import Player from "./Player";
import CameraRig from "./CameraRig";
import Lights from "./Lights";

/** Props for World3DScene. */
interface World3DSceneProps {
  /** The fully-loaded world to render. */
  world: World;
  /** Called when the player interacts with an NPC (click or proximity). */
  onTalk: (npc: NPC) => void;
  /** Camera mode passed down from the page. */
  mode: "first" | "third";
  /** Called when the player reaches the objective tile. */
  onWin: () => void;
}

/**
 * Renders the complete 3D town scene inside an R3F Canvas.
 *
 * @param world  - The world to render.
 * @param onTalk - NPC interaction callback.
 * @param mode   - Camera mode ("first" or "third").
 * @param onWin  - Win condition callback.
 */
export default function World3DScene({
  world,
  onTalk,
  mode,
  onWin,
}: World3DSceneProps) {
  const [textures, setTextures] = useState<WorldTextures>({});

  // Player writes position here; CameraRig reads it for follow-cam.
  const playerPosRef = useRef<THREE.Vector3>(new THREE.Vector3());

  // CameraRig writes camera forward (XZ, normalised); Player reads for WASD.
  const camDirRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, -1));

  // Initial camera position above the spawn tile.
  const [spawnX, , spawnZ] = tileToWorld(world.spawn.x, world.spawn.y, 0);

  // Load textures after mount — non-blocking, used as optional overlays.
  useEffect(() => {
    void loadWorldTextures(world.assets).then(setTextures);
  }, [world.assets]);

  return (
    <Canvas
      shadows
      gl={{
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.25,
        antialias: true,
      }}
      camera={{
        position: [spawnX, 4, spawnZ + 6],
        fov: 65,
        near: 0.1,
        far: 300,
      }}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Atmosphere: Sky, fog, and full light rig */}
      <Lights world={world} />

      {/* World geometry: ground plane + cobblestone streets + instanced buildings */}
      <Ground world={world} texture={textures.floor} />
      <Streets world={world} />
      <Buildings world={world} />

      {/* Decorative props: trees, lamp posts, market stalls */}
      <Props world={world} />

      {/* Markers: objective beacon, entity crates, NPC figures */}
      <Markers world={world} onTalk={onTalk} />

      {/* Player capsule + camera — camDirRef bridges camera-relative movement */}
      <Player
        world={world}
        onWin={onWin}
        onTalk={onTalk}
        posRef={playerPosRef}
        camDirRef={camDirRef}
      />
      <CameraRig mode={mode} playerPosRef={playerPosRef} camDirRef={camDirRef} />

      {/* Soft contact-shadow AO at ground level — cheap, reliable "ambient occlusion"
          feel where buildings/props meet the street (replaces the N8AO pass that
          washed the scene out). */}
      <ContactShadows
        position={[spawnX, 0.05, spawnZ]}
        scale={120}
        resolution={1024}
        far={6}
        blur={2.5}
        opacity={0.5}
        color="#1a1208"
      />
    </Canvas>
  );
}
