"use client";

/**
 * CameraRig — first-person or third-person camera driven by a `mode` prop.
 *
 * First-person (mode="first"):
 *   Camera is positioned at the player's eye height (EYE_H).
 *   Mouse-look is provided by drei's PointerLockControls which also makes
 *   the movement direction relative to where the player is looking.
 *
 * Third-person (mode="third"):
 *   Camera lerps to an offset behind and above the player each frame.
 *   No pointer lock — mouse is free to interact with the scene.
 */

import { useRef, useEffect, type ElementRef, type MutableRefObject } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import * as THREE from "three";
import { EYE_H } from "./grid3d";

/** Ref type for drei's PointerLockControls (derived from the component to avoid a three-stdlib import). */
type PointerLockHandle = ElementRef<typeof PointerLockControls>;

/** Third-person camera offset relative to the player (behind and above). */
const TP_OFFSET = new THREE.Vector3(0, 5, 8);

/** Lerp factor for third-person camera smoothing (per frame, 60 fps target). */
const TP_LERP = 0.08;

interface CameraRigProps {
  /** Camera mode: "first" for first-person, "third" for third-person. */
  mode: "first" | "third";
  /**
   * Ref to the player's current world-space position.
   * Written by Player.tsx every frame; read here every frame.
   */
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

/**
 * Positions and animates the R3F camera each frame based on `mode`.
 *
 * @param mode         - "first" or "third" camera mode.
 * @param playerPosRef - Shared ref containing the player's world position.
 */
export default function CameraRig({ mode, playerPosRef }: CameraRigProps) {
  const { camera } = useThree();
  const plcRef = useRef<PointerLockHandle>(null);

  // When switching to third-person, unlock the pointer if it was locked.
  useEffect(() => {
    if (mode === "third" && plcRef.current?.isLocked) {
      plcRef.current.unlock();
    }
  }, [mode]);

  useFrame(() => {
    const pos = playerPosRef.current;
    if (!pos) return;

    if (mode === "first") {
      // In first-person, PointerLockControls owns look direction.
      // We only need to keep the camera's XZ in sync with the player.
      camera.position.x = pos.x;
      camera.position.y = pos.y - (pos.y - EYE_H) + EYE_H;
      camera.position.z = pos.z;
    } else {
      // Third-person: lerp to offset behind the player.
      const target = new THREE.Vector3(
        pos.x + TP_OFFSET.x,
        pos.y + TP_OFFSET.y,
        pos.z + TP_OFFSET.z,
      );
      camera.position.lerp(target, TP_LERP);
      camera.lookAt(pos.x, pos.y + 0.5, pos.z);
    }
  });

  return mode === "first" ? (
    <PointerLockControls ref={plcRef} />
  ) : null;
}
