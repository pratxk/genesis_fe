"use client";

/**
 * Lights — daytime sky atmosphere and full light rig for the town scene.
 *
 * Provides a bright, readable look using:
 *  - drei Sky (procedural, no CDN/HDRI) for a real daylight background.
 *  - Light fog, far and blue-tinted (or palette.sky), for atmospheric depth.
 *  - AmbientLight for gentle fill (intensity 0.5).
 *  - HemisphereLight sky/ground pair for colour-correct indirect light.
 *  - A strong DirectionalLight "sun" with a 2 048×2 048 shadow map.
 *
 * NOTE: do NOT use <Environment preset=...> — it fetches an HDRI over the
 * network and breaks offline use. HemisphereLight + DirectionalLight is enough.
 *
 * Spawn handling:
 *  - v1 worlds (no biome): spawn.x/y are tile coords → converted via tileToWorld.
 *  - v2 worlds (biome set): spawn.x/z (or spawn.y as fallback for z) are world floats.
 */

import { useThree } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { useEffect } from "react";
import * as THREE from "three";
import type { World } from "@/lib/contracts";
import { tileToWorld } from "./grid3d";

/** Props for the Lights component. */
interface LightsProps {
  /** World whose spawn drives the warm accent point light position. */
  world: World;
}

/** Sun position in world space — high and to the side for crisp angled shadows. */
const SUN_POSITION: [number, number, number] = [10, 20, 10];

/** Shadow camera half-extent; covers a 40×40 u area (sufficient for 60×36 grids). */
const SHADOW_HALF = 22;

/** Default fog color used when palette.sky is not provided. */
const DEFAULT_FOG_COLOR = "#c8d8f0";

/**
 * Resolves spawn world-space X and Z coordinates for both v1 (tile) and v2 (float) worlds.
 *
 * @param world - World definition containing spawn and optional biome marker.
 * @returns Tuple of [worldX, worldZ].
 */
function resolveSpawnPosition(world: World): [number, number] {
  if (world.biome != null) {
    // v2: spawn.x and spawn.z are direct world-space floats.
    // spawn.z may be absent on older v2 data; fall back to spawn.y.
    const wx = world.spawn.x;
    const wz = world.spawn.z ?? world.spawn.y;
    return [wx, wz];
  }
  // v1: spawn.x/y are tile coordinates.
  const [tx, , tz] = tileToWorld(world.spawn.x, world.spawn.y, 0);
  return [tx, tz];
}

/**
 * Sets up scene fog and renders the complete daytime lighting rig.
 *
 * @param world - World definition (spawn position for accent light, palette for fog color).
 */
export default function Lights({ world }: LightsProps) {
  const { scene } = useThree();
  const fogColor = world.palette.sky ?? DEFAULT_FOG_COLOR;

  // Light fog — far enough that the skyline is always visible.
  useEffect(() => {
    scene.fog = new THREE.Fog(fogColor, 30, 120);
    scene.background = null; // Sky component sets the background via shader.

    return () => {
      scene.fog = null;
    };
  }, [scene, fogColor]);

  const [spawnX, spawnZ] = resolveSpawnPosition(world);

  return (
    <>
      {/* Procedural daytime sky — no network requests. */}
      <Sky
        sunPosition={SUN_POSITION}
        turbidity={6}
        rayleigh={0.5}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />

      {/* Ambient fill — bright enough that back-lit / shadowed faces stay readable. */}
      <ambientLight intensity={0.9} color="#dce8ff" />

      {/* Sky/ground hemisphere for colour-correct indirect bounce. */}
      <hemisphereLight
        args={["#bcd4ff", "#caa97a", 1.1]}
      />

      {/* Main directional "sun" with a tuned shadow camera. */}
      <directionalLight
        position={SUN_POSITION}
        intensity={2.2}
        color="#fff8e8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={100}
        shadow-camera-left={-SHADOW_HALF}
        shadow-camera-right={SHADOW_HALF}
        shadow-camera-top={SHADOW_HALF}
        shadow-camera-bottom={-SHADOW_HALF}
        shadow-bias={-0.001}
        shadow-normalBias={0.02}
      />

      {/* Warm accent near spawn — subtle fill light only, no shadow. */}
      <pointLight
        position={[spawnX, 1.8, spawnZ]}
        intensity={0.4}
        color="#ffc880"
        distance={10}
        decay={2}
      />
    </>
  );
}
