"use client";

/**
 * World3DScene — the top-level R3F Canvas host for the 3D world.
 *
 * This component owns:
 *  - The <Canvas> with shadow rendering enabled.
 *  - Lights (ambient, hemisphere, directional, point) + fog via Lights.
 *  - Floor, Walls, Markers, Player, and CameraRig sub-components.
 *  - Texture loading (sequential, non-blocking via useEffect).
 *  - Shared refs:
 *      `playerPosRef` — Player writes; CameraRig reads (for follow-cam).
 *      `camDirRef`    — CameraRig writes; Player reads (camera-relative movement).
 *
 * Must remain `"use client"` and must ONLY be imported via next/dynamic
 * with `{ ssr: false }` — three.js requires browser globals.
 */

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import type { World, NPC } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";
import { loadWorldTextures, type WorldTextures } from "./textures3d";
import Floor from "./Floor";
import Walls from "./Walls";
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
 * Renders the complete 3D game scene inside an R3F Canvas.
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

  // CameraRig writes camera forward direction (XZ, normalised) here;
  // Player reads it for camera-relative WASD movement.
  const camDirRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, -1));

  // Initial camera position above the spawn tile.
  const [spawnX, , spawnZ] = tileToWorld(world.spawn.x, world.spawn.y, 0);

  // Load textures sequentially after mount — never blocks initial render.
  useEffect(() => {
    void loadWorldTextures(world.assets).then(setTextures);
  }, [world.assets]);

  return (
    <Canvas
      shadows
      camera={{
        position: [spawnX, 4, spawnZ + 6],
        fov: 65,
        near: 0.1,
        far: 200,
      }}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Atmosphere: background, fog, and full light rig */}
      <Lights world={world} />

      {/* World geometry */}
      <Floor world={world} texture={textures.floor} />
      <Walls world={world} texture={textures.wall} />
      <Markers world={world} onTalk={onTalk} />

      {/* Player + camera — camDirRef bridges camera-relative movement */}
      <Player
        world={world}
        onWin={onWin}
        onTalk={onTalk}
        posRef={playerPosRef}
        camDirRef={camDirRef}
      />
      <CameraRig mode={mode} playerPosRef={playerPosRef} camDirRef={camDirRef} />
    </Canvas>
  );
}
