/**
 * Keyboard input wiring for the Phaser World scene.
 *
 * Registers a `keydown` listener on `window` and translates arrow/WASD keys
 * into (dx, dy) deltas passed to `onMove`. Also registers Phaser key objects
 * (disabled) so Phaser does not propagate the same events internally.
 *
 * The listener is removed when the scene emits its `destroy` event, preventing
 * memory leaks after the game is torn down.
 *
 * Phaser types are imported as `type` (erased at runtime) so this module
 * stays SSR-safe.
 */

import type Phaser from "phaser";

/** Callback type for movement: receives horizontal and vertical tile deltas. */
export type MoveHandler = (dx: number, dy: number) => void;

/**
 * Phaser KeyCode integers for arrow + WASD keys.
 * These match `Phaser.Input.Keyboard.KeyCodes.*` but are inlined so this
 * module never references the Phaser namespace at runtime.
 *
 * @see https://newdocs.phaser.io/docs/3.60.0/Phaser.Input.Keyboard.KeyCodes
 */
const KEY_CODES = {
  UP:    38,
  DOWN:  40,
  LEFT:  37,
  RIGHT: 39,
  W:     87,
  S:     83,
  A:     65,
  D:     68,
} as const;

/**
 * Wires up keyboard input for the scene.
 * Arrow keys and WASD all map to cardinal movement directions.
 * Phaser's own key-repeat is suppressed (keys are registered but disabled).
 *
 * @param scene  - The active Phaser scene (must have `input.keyboard` available).
 * @param onMove - Callback invoked with (dx, dy) for each recognized key press.
 */
export function setupInput(scene: Phaser.Scene, onMove: MoveHandler): void {
  // Register keys with Phaser so it captures them and suppresses browser defaults,
  // but immediately disable each so Phaser never fires its own repeat events.
  const keys = scene.input.keyboard!.addKeys({
    up:    KEY_CODES.UP,
    down:  KEY_CODES.DOWN,
    left:  KEY_CODES.LEFT,
    right: KEY_CODES.RIGHT,
    w:     KEY_CODES.W,
    s:     KEY_CODES.S,
    a:     KEY_CODES.A,
    d:     KEY_CODES.D,
  }) as Record<string, Phaser.Input.Keyboard.Key>;

  Object.values(keys).forEach((k) => { k.enabled = false; });

  // Native keydown listener: translates key codes into movement deltas.
  const handleKey = (event: KeyboardEvent): void => {
    switch (event.code) {
      case "ArrowUp":    case "KeyW": onMove(0, -1);  break;
      case "ArrowDown":  case "KeyS": onMove(0, 1);   break;
      case "ArrowLeft":  case "KeyA": onMove(-1, 0);  break;
      case "ArrowRight": case "KeyD": onMove(1, 0);   break;
    }
  };

  window.addEventListener("keydown", handleKey);

  // Clean up the native listener when the Phaser scene is destroyed.
  scene.events.on("destroy", () => {
    window.removeEventListener("keydown", handleKey);
  });
}
