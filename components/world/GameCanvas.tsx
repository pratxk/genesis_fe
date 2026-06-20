"use client";

import { useEffect, useRef } from "react";
import type { World, NPC } from "@/lib/contracts";

const TILE = 24;

interface GameCanvasProps {
  world: World;
  onTalk: (npc: NPC) => void;
}

export default function GameCanvas({ world, onTalk }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<unknown>(null);
  const worldRef = useRef(world);
  const onTalkRef = useRef(onTalk);

  useEffect(() => { onTalkRef.current = onTalk; }, [onTalk]);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    let destroyed = false;

    (async () => {
      const Phaser = (await import("phaser")).default;

      if (destroyed || !containerRef.current) return;

      const w = worldRef.current;
      const canvasW = w.grid.width * TILE;
      const canvasH = w.grid.height * TILE;

      type PlayerData = { tileX: number; tileY: number; rect: Phaser.GameObjects.Rectangle };

      const scene: Phaser.Types.Scenes.SceneType = {
        key: "World",
        create(this: Phaser.Scene) {
          // Draw tiles
          for (let row = 0; row < w.grid.height; row++) {
            for (let col = 0; col < w.grid.width; col++) {
              const color = w.tiles[row][col] === 0
                ? parseInt(w.palette.floor.slice(1), 16)
                : parseInt(w.palette.wall.slice(1), 16);
              this.add.rectangle(col * TILE + TILE / 2, row * TILE + TILE / 2, TILE - 1, TILE - 1, color);
            }
          }

          // Draw objective
          this.add.rectangle(
            w.objective.x * TILE + TILE / 2, w.objective.y * TILE + TILE / 2,
            TILE - 2, TILE - 2, parseInt(w.palette.objective.slice(1), 16)
          );

          // Draw entities
          for (const ent of w.entities) {
            this.add.rectangle(
              ent.x * TILE + TILE / 2, ent.y * TILE + TILE / 2,
              TILE - 4, TILE - 4, parseInt(w.palette.entity.slice(1), 16)
            );
          }

          // Draw NPCs
          const npcRects: Map<string, Phaser.GameObjects.Rectangle> = new Map();
          for (const npc of w.npcs) {
            const rect = this.add.rectangle(
              npc.x * TILE + TILE / 2, npc.y * TILE + TILE / 2,
              TILE - 4, TILE - 4, parseInt(w.palette.npc.slice(1), 16)
            ).setInteractive();
            rect.on("pointerdown", () => { onTalkRef.current(npc); });
            npcRects.set(npc.id, rect);
          }

          // Player
          const player: PlayerData = {
            tileX: w.spawn.x,
            tileY: w.spawn.y,
            rect: this.add.rectangle(
              w.spawn.x * TILE + TILE / 2, w.spawn.y * TILE + TILE / 2,
              TILE - 4, TILE - 4, parseInt(w.palette.player.slice(1), 16)
            ),
          };
          player.rect.setDepth(10);

          // Camera
          this.cameras.main.setBounds(0, 0, canvasW, canvasH);
          this.cameras.main.startFollow(player.rect, true, 0.1, 0.1);

          // Win banner
          const winText = this.add.text(canvasW / 2, canvasH / 2, "YOU WIN!", {
            fontSize: "32px", color: "#4ade80", backgroundColor: "#000000aa",
            padding: { x: 16, y: 8 },
          }).setOrigin(0.5).setDepth(20).setVisible(false);
          // Screen-fixed banner: scrollFactor 0 keeps it centered as the camera
          // follows the player; depth 20 draws it above everything. (Single
          // camera — avoids a fragile two-camera ignore-list snapshot.)
          winText.setScrollFactor(0);

          let lastAdjacentNpc: string | null = null;
          const movePlayer = (dx: number, dy: number) => {
            const nx = player.tileX + dx;
            const ny = player.tileY + dy;
            if (nx < 0 || ny < 0 || nx >= w.grid.width || ny >= w.grid.height) return;
            if (w.tiles[ny][nx] !== 0) return;
            player.tileX = nx;
            player.tileY = ny;
            player.rect.setPosition(nx * TILE + TILE / 2, ny * TILE + TILE / 2);

            // Check win
            if (nx === w.objective.x && ny === w.objective.y) {
              winText.setVisible(true);
            }

            // Check NPC adjacency — fire once per approach, not every step.
            const adjacent = w.npcs.find((npc) => {
              const adjDx = Math.abs(npc.x - nx);
              const adjDy = Math.abs(npc.y - ny);
              return (adjDx === 1 && adjDy === 0) || (adjDx === 0 && adjDy === 1);
            });
            if (adjacent && adjacent.id !== lastAdjacentNpc) {
              lastAdjacentNpc = adjacent.id;
              onTalkRef.current(adjacent);
            } else if (!adjacent) {
              lastAdjacentNpc = null;
            }
          };

          // Keyboard
          const keys = this.input.keyboard!.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.UP,
            down: Phaser.Input.Keyboard.KeyCodes.DOWN,
            left: Phaser.Input.Keyboard.KeyCodes.LEFT,
            right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            s: Phaser.Input.Keyboard.KeyCodes.S,
            a: Phaser.Input.Keyboard.KeyCodes.A,
            d: Phaser.Input.Keyboard.KeyCodes.D,
          }) as Record<string, Phaser.Input.Keyboard.Key>;

          const handleKey = (event: KeyboardEvent) => {
            switch (event.code) {
              case "ArrowUp": case "KeyW": movePlayer(0, -1); break;
              case "ArrowDown": case "KeyS": movePlayer(0, 1); break;
              case "ArrowLeft": case "KeyA": movePlayer(-1, 0); break;
              case "ArrowRight": case "KeyD": movePlayer(1, 0); break;
            }
          };
          window.addEventListener("keydown", handleKey);
          this.events.on("destroy", () => window.removeEventListener("keydown", handleKey));

          // suppress phaser key handling to avoid double-move
          Object.values(keys).forEach((k) => k.enabled = false);
        },
      };

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        width: canvasW,
        height: canvasH,
        parent: containerRef.current!,
        backgroundColor: w.palette.wall,
        scene: [scene],
        physics: { default: "arcade" },
        audio: { noAudio: true },
      });

      gameRef.current = game;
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
  }, []); // only mount once

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-lg border border-ink-muted"
      style={{ width: world.grid.width * TILE, height: world.grid.height * TILE, maxWidth: "100%" }}
    />
  );
}
