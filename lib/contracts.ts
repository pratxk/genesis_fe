/**
 * Shared TypeScript contracts for the Genesis API.
 *
 * These types MUST stay in sync with the backend Python schemas
 * (`app/schemas/world.py`) and the SSE event models (`app/agent/events.py`).
 * Extended in:
 *   P1 — world_spec
 *   P3 — asset_ready
 *   P4 — npc_*
 *   P5 — graph_init / node_*
 */

// ---------------------------------------------------------------------------
// SSE / topology types
// ---------------------------------------------------------------------------

/** Categories of nodes in the agent topology graph. */
export type NodeKind = "input" | "agent" | "mcp" | "tool" | "output";

/** Edge relationship type within the topology graph. */
export type EdgeKind = "flow" | "tool";

/** A single node in the rendered agent topology. */
export interface TopologyNode {
  id: string;
  /** Human-readable display label. */
  label: string;
  sublabel: string;
  /** Lucide-react icon name, resolved on the client. */
  icon: string;
  kind: NodeKind;
}

/** A directed edge connecting two topology nodes. */
export interface TopologyEdge {
  from: string;
  to: string;
  kind?: EdgeKind;
}

/** Full topology graph: nodes + directed edges. */
export interface Topology {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

/**
 * Minimal SSE event union — grows as phases land their domain events.
 * Discriminated by the `type` field.
 */
export type SSEv2 =
  | { type: "graph_init"; topology: Topology; seq?: number }
  | { type: "done"; seq?: number }
  | { type: "error"; message: string; seq?: number };

// ---------------------------------------------------------------------------
// World contract types (P2) — mirrors backend app/schemas/world.py exactly
// ---------------------------------------------------------------------------

/** Six-color palette used to render map elements. */
export interface Palette {
  floor: string;
  wall: string;
  accent: string;
  player: string;
  objective: string;
  npc: string;
  entity: string;
}

/** Width × height of the tile grid. */
export interface Grid { width: number; height: number; }

/** A 2-D tile coordinate. */
export interface Pos { x: number; y: number; }

/** The win-condition tile with a descriptive label. */
export interface Objective { x: number; y: number; label: string; }

/** A non-interactive world entity (item, prop, etc.). */
export interface Entity { id: string; kind: string; x: number; y: number; label: string; }

/** An interactive NPC with a dialogue persona. */
export interface NPC {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  persona: string;
  greeting: string;
}

/** Metadata about the generation run (for debugging / HUD). */
export interface GenReport { model: string; tokens: number; ms: number; reachable: boolean; }

/** A fully generated game world. */
export interface World {
  id: string;
  theme: string;
  seed: number;
  title: string;
  mood: string;
  palette: Palette;
  grid: Grid;
  tiles: number[][];
  spawn: Pos;
  objective: Objective;
  entities: Entity[];
  npcs: NPC[];
  report: GenReport;
  /** AI-generated art assets for P3 texture rendering. Absent on older worlds. */
  assets?: Assets | null;
}

/** Request body for the POST /worlds endpoint. */
export interface CreateWorldRequest { theme: string; seed?: number | null; }

// ---------------------------------------------------------------------------
// P3 — AI-generated asset manifest (optional on World)
// ---------------------------------------------------------------------------

/**
 * AI-generated image URLs for a world's visual theme.
 * Produced by the backend via Pollinations; all fields are present when the
 * `assets` object itself is non-null.
 */
export interface Assets {
  /** Prompt description used to derive every image in this set. */
  style: string;
  /** Seamless floor-tile image URL (64×64). */
  floor: string;
  /** Seamless wall-tile image URL (64×64). */
  wall: string;
  /** Top-down player sprite URL (64×64). */
  player: string;
  /** Top-down NPC sprite URL (64×64). */
  npc: string;
  /** Ambient backdrop image URL (512×512). */
  background: string;
}

// ---------------------------------------------------------------------------
// P4 — NPC conversation request / response
// ---------------------------------------------------------------------------

/**
 * Request body for `POST /worlds/{worldId}/npc/{npcId}/say`.
 */
export interface SayRequest {
  /** The player's message to the NPC. */
  message: string;
}

/**
 * Response body for `POST /worlds/{worldId}/npc/{npcId}/say`.
 * All fields except `thought` are always present; `thought` may be null.
 */
export interface SayResponse {
  /** The NPC's in-character reply. */
  npc_id: string;
  /** The NPC's in-character reply text. */
  reply: string;
  /** Optional short first-person reasoning line (may be null). */
  thought: string | null;
  /** Model id used to generate the reply, or `"fallback"`. */
  model: string;
  /** Memory snippets retrieved to inform the reply (may be empty). */
  memory_used: string[];
}
