"use client";

/**
 * Lights — scene lighting and atmosphere for the 3D world.
 *
 * Provides a moody, readable look using:
 *  - Scene background colour derived from the world palette.
 *  - FogExp2 for atmospheric depth (mood-tuned density).
 *  - AmbientLight for a gentle fill.
 *  - HemisphereLight for sky/ground colour contrast.
 *  - DirectionalLight with shadow-map for crisp shadows.
 *  - A soft PointLight near the player spawn for warmth.
 */

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";

interface LightsProps {
  /** World whose palette and mood drive colour choices. */
  world: World;
}

/** Fog density by mood — denser moods feel more enclosed. */
const FOG_DENSITY: Record<string, number> = {
  dark:       0.06,
  mysterious: 0.05,
  eerie:      0.07,
  default:    0.04,
};

/**
 * Applies scene background colour and fog, then renders the light rig.
 *
 * @param world - World definition (palette, mood, spawn).
 */
export default function Lights({ world }: LightsProps) {
  const { scene } = useThree();
  const { palette, mood } = world;

  // Derive a dark tint for the background from the wall colour.
  const bgHex = new THREE.Color(palette.wall).multiplyScalar(0.15).getHexString();

  const fogDensity = FOG_DENSITY[mood] ?? FOG_DENSITY.default;

  useEffect(() => {
    const bg = new THREE.Color(`#${bgHex}`);
    scene.background = bg;
    scene.fog = new THREE.FogExp2(bg, fogDensity);

    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene, bgHex, fogDensity]);

  const [spawnX, , spawnZ] = tileToWorld(world.spawn.x, world.spawn.y, 0);

  return (
    <>
      {/* Soft ambient fill — prevents total darkness in shadowed areas */}
      <ambientLight intensity={0.35} color="#c8d0e0" />

      {/* Sky/ground hemisphere for colour-correct fills */}
      <hemisphereLight
        args={["#7090c8", "#2a1a10", 0.45]}
      />

      {/* Main directional light with shadow map */}
      <directionalLight
        position={[12, 22, 10]}
        intensity={1.1}
        color="#ffe8c0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={80}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.001}
      />

      {/* Warm point light near player spawn for interior warmth */}
      <pointLight
        position={[spawnX, 1.6, spawnZ]}
        intensity={0.7}
        color="#ffb060"
        distance={8}
        decay={2}
      />
    </>
  );
}
