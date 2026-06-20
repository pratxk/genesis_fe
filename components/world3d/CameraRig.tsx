"use client";

/**
 * CameraRig — first-person or third-person camera driven by a `mode` prop.
 *
 * First-person (mode="first"):
 *   Camera is positioned at the player's eye height (posRef.y + FP_EYE_OFFSET).
 *   Mouse-look is provided by drei's PointerLockControls.
 *   The camera's world-forward direction (XZ, normalised) is written into
 *   `camDirRef` each frame so Player can move camera-relative.
 *
 * Third-person (mode="third"):
 *   Camera lerps to an offset behind and above the player each frame.
 *   No pointer lock. `camDirRef` is set to (0,0,-1) — world forward.
 */

import {
  useRef,
  useEffect,
  type MutableRefObject,
  type ElementRef,
} from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import * as THREE from "three";
/** Eye-height offset above the player capsule center for first-person view. */
const FP_EYE_OFFSET = 0.4;

/** Runtime shape of the drei PointerLockControls instance (subset we use). */
interface PLCHandle {
  isLocked?: boolean;
  unlock?: () => void;
}

/** Derive the ref element type from drei's forwarded component. */
type PLCRef = ElementRef<typeof PointerLockControls>;

/**
 * Third-person camera offset relative to the player (behind and above).
 * Raised from (0,5,8) to (0,7,10) so the full town skyline is visible.
 */
const TP_OFFSET = new THREE.Vector3(0, 5, 9);

/** Lerp factor for third-person camera smoothing (per frame, 60 fps target). */
const TP_LERP = 0.08;

/** Props for CameraRig. */
interface CameraRigProps {
  /** Camera mode: "first" for first-person, "third" for third-person. */
  mode: "first" | "third";
  /**
   * Ref to the player's current world-space position.
   * Written by Player.tsx every frame; read here every frame.
   */
  playerPosRef: MutableRefObject<THREE.Vector3>;
  /**
   * Receives the camera's horizontal forward direction (XZ plane, length ≈ 1).
   * Written each frame; read by Player.tsx for camera-relative WASD movement.
   * Set to (0,0,-1) in third-person mode.
   */
  camDirRef: MutableRefObject<THREE.Vector3>;
}

/** Scratch vector — reused each frame to avoid allocations. */
const _dir = new THREE.Vector3();

/**
 * Positions and animates the R3F camera each frame based on `mode`.
 *
 * @param mode         - "first" or "third" camera mode.
 * @param playerPosRef - Shared ref containing the player's world position.
 * @param camDirRef    - Shared ref receiving the camera's XZ forward direction.
 */
export default function CameraRig({ mode, playerPosRef, camDirRef }: CameraRigProps) {
  const { camera } = useThree();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drei ForwardRefComponent ref type requires any cast; PLCHandle interface narrows usage
  const plcRef = useRef<PLCRef>(null);

  // When switching to third-person, unlock the pointer if it was locked.
  useEffect(() => {
    const plc = plcRef.current as unknown as PLCHandle | null;
    if (mode === "third" && plc?.isLocked && plc.unlock) {
      plc.unlock();
    }
  }, [mode]);

  useFrame(() => {
    const pos = playerPosRef.current;
    if (!pos) return;

    if (mode === "first") {
      // Keep camera at eye height (capsule center + offset) at the player's XZ.
      camera.position.x = pos.x;
      camera.position.y = pos.y + FP_EYE_OFFSET;
      camera.position.z = pos.z;

      // Tighten near plane to avoid clipping in close quarters.
      if (camera.near !== 0.05) {
        camera.near = 0.05;
        camera.updateProjectionMatrix();
      }

      // Extract camera forward direction and project onto XZ plane.
      camera.getWorldDirection(_dir);
      _dir.y = 0;

      if (_dir.lengthSq() > 0.0001) {
        _dir.normalize();
      } else {
        _dir.set(0, 0, -1);
      }

      camDirRef.current.copy(_dir);
    } else {
      // Third-person: lerp to offset behind the player.
      const target = new THREE.Vector3(
        pos.x + TP_OFFSET.x,
        pos.y + TP_OFFSET.y,
        pos.z + TP_OFFSET.z,
      );
      camera.position.lerp(target, TP_LERP);
      camera.lookAt(pos.x, pos.y + 0.8, pos.z);

      // World-forward so Player defaults to world-axis movement.
      camDirRef.current.set(0, 0, -1);
    }
  });

  if (mode !== "first") return null;

  return <PointerLockControls ref={plcRef} />;
}
