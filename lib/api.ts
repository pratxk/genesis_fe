// Thin client for the Genesis backend. Base URL from env (Vercel/Local).
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:7860";

export async function getHealth(): Promise<{ status: string }> {
  const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
  if (!res.ok) throw new Error(`health ${res.status}`);
  return res.json();
}
