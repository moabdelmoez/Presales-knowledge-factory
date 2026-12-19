import type { GraphData } from "@/api/wiki"

// Graphs carry the API response. Other artifacts keep the identifiers needed to fetch them.
export type Artifact =
  | { type: "deck"; kb: string; name: string; status: string; path: string }
  | { type: "skill"; kb: string; name: string; status: string; path: string }
  | { type: "graph"; kb: string; graph: GraphData }
  | { type: "file"; kb: string; name: string; path: string }

/** Stable identity for a viewable artifact (graph is one-per-kb; deck by name). */
export function artifactKey(a: Artifact): string {
  if (a.type === "graph") return `graph:${a.kb}`
  if (a.type === "file") return `file:${a.kb}/${a.path}`
  return `${a.type}:${a.kb}/${a.name}`
}
