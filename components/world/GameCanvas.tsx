"use client";

/**
 * GameCanvas — thin React wrapper around the Phaser game.
 *
 * Responsibilities:
 *  - Provides a stable DOM container ref for Phaser to mount into.
 *  - Lazily boots the game on first mount via `buildGame` (dynamic Phaser
 *    import keeps SSR safe).
 *  - Keeps `onTalkRef` in sync so NPC callbacks always reference the latest
 *    prop without restarting the game.
 *  - Destroys the Phaser game on unmount to prevent memory leaks.
 */

import { useEffect, useRef } from "react";
import type { World, NPC } from "@/lib/contracts";
import { TILE } from "./phaser/constants";
import { buildGame } from "./phaser/createGame";

interface GameCanvasProps {
  world: World;
  onTalk: (npc: NPC) => void;
}

/**
 * Renders a Phaser-powered game canvas for the provided world.
 * The canvas is mounted once and destroyed when the component unmounts.
 *
 * @param world   - The world to render (grid, tiles, entities, NPCs, …).
 * @param onTalk  - Called when the player approaches or clicks an NPC.
 */
export default function GameCanvas({ world, onTalk }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef      = useRef<unknown>(null);
  const worldRef     = useRef(world);
  const onTalkRef    = useRef(onTalk);

  // Keep the callback ref fresh without restarting the game.
  useEffect(() => { onTalkRef.current = onTalk; }, [onTalk]);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    let destroyed = false;

    (async () => {
      if (destroyed || !containerRef.current) return;

      gameRef.current = await buildGame(
        containerRef.current,
        worldRef.current,
        onTalkRef,
      );
    })();

    return () => {
      destroyed = true;

      if (gameRef.current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (gameRef.current as any).destroy(true);
        gameRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // mount once

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-lg border border-ink-muted"
      style={{
        width: world.grid.width * TILE,
        height: world.grid.height * TILE,
        maxWidth: "100%",
      }}
    />
  );
}
