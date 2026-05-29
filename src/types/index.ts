export interface Vulnerability {
  file: string;
  severity: string;
  message: string;
  metadata: {
    cwe: string;
  };
}

export interface GraphNode {
  name: string;
  kind: string;
  language?: string;
  path?: string;
  publicExposed?: boolean;
  vulnerabilities?: Vulnerability[];
  metadata?: Record<string, unknown>;
}

export interface RawEdge {
  from: string;
  to: string | string[];
}

export interface GraphEdge {
  from: string;
  to: string;
}

export interface RawGraphData {
  nodes: GraphNode[];
  edges: RawEdge[];
}

export type Route = string[];

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
  routes: Route[];
}

export type RouteFilter = (route: Route, nodeMap: Map<string, GraphNode>) => boolean;
