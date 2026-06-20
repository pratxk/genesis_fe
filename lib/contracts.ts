// Shared FE contracts for the Genesis API.
// MUST stay in sync with the backend SSE v2 events + topology -> app/agent/events.py.
// Extended in P1 (world_spec), P3 (asset_ready), P4 (npc_*), P5 (graph_init/node_*).

export type NodeKind = "input" | "agent" | "mcp" | "tool" | "output";
export type EdgeKind = "flow" | "tool";

export interface TopologyNode {
  id: string;
  label: string;
  sublabel: string;
  icon: string; // lucide-react icon name, resolved on the client
  kind: NodeKind;
}

export interface TopologyEdge {
  from: string;
  to: string;
  kind?: EdgeKind;
}

export interface Topology {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

// Minimal event union — grows as phases land their domain events.
export type SSEv2 =
  | { type: "graph_init"; topology: Topology; seq?: number }
  | { type: "done"; seq?: number }
  | { type: "error"; message: string; seq?: number };

// World contract types (P2) — mirrors backend app/schemas/world.py exactly
export interface Palette { floor: string; wall: string; accent: string; player: string; objective: string; npc: string; entity: string; }
export interface Grid { width: number; height: number; }
export interface Pos { x: number; y: number; }
export interface Objective { x: number; y: number; label: string; }
export interface Entity { id: string; kind: string; x: number; y: number; label: string; }
export interface NPC { id: string; name: string; role: string; x: number; y: number; persona: string; greeting: string; }
export interface GenReport { model: string; tokens: number; ms: number; reachable: boolean; }
export interface World {
  id: string; theme: string; seed: number; title: string; mood: string;
  palette: Palette; grid: Grid; tiles: number[][];
  spawn: Pos; objective: Objective; entities: Entity[]; npcs: NPC[]; report: GenReport;
}
export interface CreateWorldRequest { theme: string; seed?: number | null; }
