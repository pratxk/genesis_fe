import { describe, it, expect } from "vitest";
import { parseWorld } from "./worldLoader";
import fixture from "./world.fixture.json";

describe("parseWorld", () => {
  it("accepts a valid v1 world and matches grid dims to tiles", () => {
    const w = parseWorld(fixture);
    // v1 world must have tiles and grid
    expect(w.tiles).toBeDefined();
    expect(w.grid).toBeDefined();
    expect(w.tiles!.length).toBe(w.grid!.height);
    expect(w.tiles![0].length).toBe(w.grid!.width);
    expect(w.tiles![w.spawn.y][w.spawn.x]).toBe(0);
  });

  it("rejects a v1 world whose tiles do not match grid height", () => {
    expect(() => parseWorld({ ...fixture, grid: { width: 12, height: 99 } })).toThrow();
  });

  it("accepts a v2 biome world without tiles", () => {
    const v2World = {
      id: "v2-test",
      theme: "enchanted forest",
      seed: 999,
      title: "Test Biome",
      mood: "calm",
      palette: {
        floor: "#000", wall: "#111", accent: "#222",
        player: "#333", objective: "#444", npc: "#555", entity: "#666",
        grass: "#6a9a3f", terrain: "#7d6b4f", rock: "#8a8a8a",
      },
      biome: "forest",
      terrain: { size: 80, hilliness: 0.4, waterLevel: null, seed: 999 },
      placements: [],
      spawn: { x: 0, y: 0, z: 0 },
      objective: { x: 20, y: 0, z: -14, label: "Reach the grove" },
      entities: [],
      npcs: [],
      report: { model: "test", tokens: 0, ms: 0, reachable: true },
    };
    const w = parseWorld(v2World);
    expect(w.biome).toBe("forest");
    expect(w.terrain?.size).toBe(80);
  });
});
