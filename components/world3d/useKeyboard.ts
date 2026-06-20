/**
 * useKeyboard — WASD and arrow-key state hook for 3D player movement.
 *
 * Returns a stable ref object (never causes re-renders) whose properties
 * reflect the current pressed/released state of movement keys. Listeners
 * are added on mount and removed on unmount.
 */

import { useEffect, useRef, type MutableRefObject } from "react";

/** Snapshot of which movement keys are currently held down. */
export interface KeyState {
  forward: boolean;  // W or ArrowUp
  backward: boolean; // S or ArrowDown
  left: boolean;     // A or ArrowLeft
  right: boolean;    // D or ArrowRight
  /** Shift held — player runs at 2x speed. */
  run: boolean;
  /** Space pressed — player jumps. */
  jump: boolean;
}

const INITIAL: KeyState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false,
  jump: false,
};

/** Mapping from KeyboardEvent.code to a KeyState property. */
const KEY_MAP: Record<string, keyof KeyState> = {
  KeyW: "forward",
  ArrowUp: "forward",
  KeyS: "backward",
  ArrowDown: "backward",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "run",
  ShiftRight: "run",
  Space: "jump",
};

/**
 * Returns a ref containing the live state of WASD / arrow movement keys.
 *
 * The ref object is mutated in-place on every keydown/keyup event so that
 * `useFrame` callbacks can read it without stale-closure issues.
 *
 * @returns A React ref whose `.current` is always a fresh KeyState.
 */
export function useKeyboard(): MutableRefObject<KeyState> {
  const keys = useRef<KeyState>({ ...INITIAL });

  useEffect(() => {
    const onDown = (e: KeyboardEvent): void => {
      const prop = KEY_MAP[e.code];
      if (prop) keys.current[prop] = true;
    };

    const onUp = (e: KeyboardEvent): void => {
      const prop = KEY_MAP[e.code];
      if (prop) keys.current[prop] = false;
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  return keys;
}
