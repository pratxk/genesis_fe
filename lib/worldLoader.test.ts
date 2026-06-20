import { describe, it, expect } from "vitest";
import { parseWorld } from "./worldLoader";
import fixture from "./world.fixture.json";

describe("parseWorld", () => {
  it("accepts a valid world and matches grid dims to tiles", () => {
    const w = parseWorld(fixture);
    expect(w.tiles.length).toBe(w.grid.height);
    expect(w.tiles[0].length).toBe(w.grid.width);
    expect(w.tiles[w.spawn.y][w.spawn.x]).toBe(0);
  });
  it("rejects a world whose tiles do not match grid height", () => {
    expect(() => parseWorld({ ...fixture, grid: { width: 12, height: 99 } })).toThrow();
  });
});
