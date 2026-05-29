import { Graph, FilterRegistry, loadGraph } from '../graph';
import { GraphNode, GraphEdge, GraphResponse, Route } from '../types';
import { config } from '../config';

export class GraphService {
  private readonly graph: Graph;
  private readonly filterRegistry: FilterRegistry;
  private readonly cachedRoutes: Route[];

  constructor() {
    const { nodes, edges } = loadGraph(config.dataPath);
    this.graph = new Graph(nodes, edges);
    this.filterRegistry = new FilterRegistry();
    this.cachedRoutes = this.graph.findAllRoutes();
  }

  getFullGraph(): { nodes: GraphNode[]; edges: GraphEdge[] } {
    return {
      nodes: this.graph.getAllNodes(),
      edges: this.graph.getAllEdges(),
    };
  }

  getRoutes(activeFilters: string[]): GraphResponse {
    const filtered = this.filterRegistry.apply(this.cachedRoutes, activeFilters, this.graph.getNodeMap());

    const usedNodeNames = new Set(filtered.flat());
    const nodes = this.graph.getAllNodes().filter((n) => usedNodeNames.has(n.name));
    const edges = this.graph
      .getAllEdges()
      .filter((e) => usedNodeNames.has(e.from) && usedNodeNames.has(e.to));

    return { nodes, edges, routes: filtered };
  }

  getAvailableFilters(): string[] {
    return this.filterRegistry.getAvailableFilters();
  }
}
