/**
 * World loading helpers — runtime validation + remote fetch.
 *
 * `parseWorld` is the single validation gate; every code path that receives
 * raw JSON from the API should pass it through here before treating the data
 * as a typed `World`.
 */

import type { World } from "./contracts";
import { API_URL } from "./api";

/**
 * Validates and narrows an unknown JSON value to a typed `World`.
 * Throws a descriptive `Error` if any required field is missing or inconsistent.
 *
 * @param data - Raw value received from JSON.parse or `res.json()`.
 * @returns    A fully typed `World` object.
 * @throws     `Error` when structure is invalid (tiles/grid mismatch, missing fields).
 */
export function parseWorld(data: unknown): World {
  const w = data as World;

  if (!w || typeof w !== "object") throw new Error("world: not an object");
  if (!w.spawn || !w.objective || !w.palette) throw new Error("world: missing core fields");

  const isV2 = Boolean(w.biome && w.terrain);

  if (!isV2) {
    // v1 validation: tiles must match grid dimensions exactly.
    if (!w.grid || !w.tiles || w.tiles.length !== w.grid.height) throw new Error("world: tiles/height mismatch");
    const gridWidth = w.grid.width;
    if (w.tiles.some((row) => row.length !== gridWidth)) throw new Error("world: row width mismatch");
  }

  return w;
}

/**
 * Sends a POST request to the backend to generate a new world from a theme.
 * Validates the response with `parseWorld` before returning.
 *
 * @param theme  - A short theme string (e.g. "haunted candy forest").
 * @param seed   - Optional deterministic seed; pass `null` for a random world.
 * @returns      A promise that resolves to a validated `World`.
 * @throws       `Error` on HTTP error or malformed response.
 */
export async function createWorld(theme: string, seed?: number | null): Promise<World> {
  const res = await fetch(`${API_URL}/worlds`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme, seed: seed ?? null }),
  });

  if (!res.ok) throw new Error(`createWorld ${res.status}`);

  return parseWorld(await res.json());
}
