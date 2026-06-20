import type { World } from "./contracts";
import { API_URL } from "./api";

export function parseWorld(data: unknown): World {
  const w = data as World;
  if (!w || typeof w !== "object") throw new Error("world: not an object");
  if (!w.grid || w.tiles?.length !== w.grid.height) throw new Error("world: tiles/height mismatch");
  if (w.tiles.some((row) => row.length !== w.grid.width)) throw new Error("world: row width mismatch");
  if (!w.spawn || !w.objective || !w.palette) throw new Error("world: missing core fields");
  return w;
}

export async function createWorld(theme: string, seed?: number | null): Promise<World> {
  const res = await fetch(`${API_URL}/worlds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme, seed: seed ?? null }),
  });
  if (!res.ok) throw new Error(`createWorld ${res.status}`);
  return parseWorld(await res.json());
}
