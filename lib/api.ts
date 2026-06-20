/**
 * Thin HTTP client for the Genesis backend.
 *
 * Base URL is resolved from the `NEXT_PUBLIC_API_URL` environment variable so
 * the same build works in local dev and on Vercel without code changes.
 */

/** Base URL for all Genesis API requests. Falls back to localhost for local dev. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:7860";

/**
 * Checks whether the backend is reachable and healthy.
 *
 * @returns A promise resolving to `{ status: "ok" }` on success.
 * @throws  `Error` if the response status is not 2xx.
 */
export async function getHealth(): Promise<{ status: string }> {
  const res = await fetch(`${API_URL}/health`, { cache: "no-store" });

  if (!res.ok) throw new Error(`health ${res.status}`);

  return res.json();
}
