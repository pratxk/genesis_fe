"use client";

/**
 * Lights — daytime sky atmosphere and full light rig for the town scene.
 *
 * Provides a bright, readable look using:
 *  - drei Sky (procedural, no CDN/HDRI) for a real daylight background.
 *  - Light fog, far and blue-tinted, for atmospheric depth without muddiness.
 *  - AmbientLight for gentle fill (intensity 0.5).
 *  - HemisphereLight sky/ground pair for colour-correct indirect light.
 *  - A strong DirectionalLight "sun" with a 2 048×2 048 shadow map.
 *
 * NOTE: do NOT use <Environment preset=...> — it fetches an HDRI over the
 * network and breaks offline use. HemisphereLight + DirectionalLight is enough.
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

/**
 * Sets up scene fog and renders the complete daytime lighting rig.
 *
 * @param world - World definition (spawn position for accent light).
 */
export default function Lights({ world }: LightsProps) {
  const { scene } = useThree();

  // Light, blue-tinted fog — far enough that the skyline is always visible.
  useEffect(() => {
    scene.fog = new THREE.Fog("#c8d8f0", 30, 120);
    scene.background = null; // Sky component sets the background via shader.

    return () => {
      scene.fog = null;
    };
  }, [scene]);

  const [spawnX, , spawnZ] = tileToWorld(world.spawn.x, world.spawn.y, 0);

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
