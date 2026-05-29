import { GraphNode, GraphEdge, Route } from '../types';

export class Graph {
  private readonly nodeMap: Map<string, GraphNode>;
  private readonly adjacency: Map<string, string[]>;
  private readonly incomingCount: Map<string, number>;

  constructor(
    private readonly nodes: GraphNode[],
    private readonly edges: GraphEdge[],
  ) {
    this.nodeMap = new Map(nodes.map((n) => [n.name, n]));
    this.adjacency = new Map();
    this.incomingCount = new Map();

    for (const node of nodes) {
      this.adjacency.set(node.name, []);
      this.incomingCount.set(node.name, 0);
    }

    for (const edge of edges) {
      this.adjacency.get(edge.from)?.push(edge.to);
      this.incomingCount.set(edge.to, (this.incomingCount.get(edge.to) || 0) + 1);
    }
  }

  getNode(name: string): GraphNode | undefined {
    return this.nodeMap.get(name);
  }

  getNodeMap(): Map<string, GraphNode> {
    return this.nodeMap;
  }

  getAllNodes(): GraphNode[] {
    return this.nodes;
  }

  getAllEdges(): GraphEdge[] {
    return this.edges;
  }

  getSourceNodes(): GraphNode[] {
    return this.nodes.filter((n) => (this.incomingCount.get(n.name) || 0) === 0);
  }

  getSinkNodes(): GraphNode[] {
    return this.nodes.filter((n) => {
      const neighbors = this.adjacency.get(n.name);
      return !neighbors || neighbors.length === 0;
    });
  }

  findAllRoutes(startNodes?: GraphNode[], endNodeNames?: Set<string>): Route[] {
    const sources = startNodes || this.getSourceNodes();
    const sinks = endNodeNames || new Set(this.getSinkNodes().map((n) => n.name));

    const routes: Route[] = [];

    for (const source of sources) {
      this.collectRoutes(source.name, sinks, [source.name], new Set([source.name]), routes);
    }

    return routes;
  }

  private collectRoutes(
    current: string,
    sinks: Set<string>,
    path: string[],
    visited: Set<string>,
    routes: Route[],
  ): void {
    if (sinks.has(current) && path.length > 1) {
      routes.push([...path]);
      return;
    }

    const neighbors = this.adjacency.get(current);
    if (!neighbors) return;

    for (const neighbor of neighbors) {
      if (visited.has(neighbor)) continue;

      visited.add(neighbor);
      path.push(neighbor);

      this.collectRoutes(neighbor, sinks, path, visited, routes);

      path.pop();
      visited.delete(neighbor);
    }
  }
}
