import fs from 'node:fs';
import { GraphNode, GraphEdge, RawGraphData } from '../types';
import { logger } from '../logger';

export interface LoadedGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function loadGraph(filePath: string): LoadedGraph {
  const raw: RawGraphData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

  const nodeNames = new Set(raw.nodes.map((n) => n.name));

  const edges: GraphEdge[] = raw.edges.flatMap((edge) => {
    const targets = Array.isArray(edge.to) ? edge.to : [edge.to];
    return targets
      .filter((target) => {
        if (!nodeNames.has(target)) {
          logger.warn(`Edge target "${target}" from "${edge.from}" not found in nodes, skipping`);
          return false;
        }
        return true;
      })
      .map((target) => ({ from: edge.from, to: target }));
  });

  logger.info(`Loaded graph: ${raw.nodes.length} nodes, ${edges.length} edges`);

  return { nodes: raw.nodes, edges };
}
