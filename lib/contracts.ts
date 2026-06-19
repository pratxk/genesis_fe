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
