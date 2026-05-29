import { Graph } from '../graph/graph';
import { GraphNode, GraphEdge } from '../types';

function node(name: string, overrides: Partial<GraphNode> = {}): GraphNode {
  return { name, kind: 'service', ...overrides };
}

function edge(from: string, to: string): GraphEdge {
  return { from, to };
}

describe('Graph', () => {
  describe('constructor and accessors', () => {
    const nodes = [node('a'), node('b'), node('c')];
    const edges = [edge('a', 'b'), edge('b', 'c')];
    const graph = new Graph(nodes, edges);

    it('returns all nodes', () => {
      expect(graph.getAllNodes()).toEqual(nodes);
    });

    it('returns all edges', () => {
      expect(graph.getAllEdges()).toEqual(edges);
    });

    it('returns node by name', () => {
      expect(graph.getNode('a')).toEqual(node('a'));
    });

    it('returns undefined for unknown node', () => {
      expect(graph.getNode('unknown')).toBeUndefined();
    });

    it('returns nodeMap', () => {
      const map = graph.getNodeMap();
      expect(map.size).toBe(3);
      expect(map.get('b')).toEqual(node('b'));
    });
  });

  describe('getSourceNodes', () => {
    it('returns nodes with no incoming edges', () => {
      const nodes = [node('a'), node('b'), node('c')];
      const edges = [edge('a', 'b'), edge('b', 'c')];
      const graph = new Graph(nodes, edges);

      const sources = graph.getSourceNodes();
      expect(sources.map((n) => n.name)).toEqual(['a']);
    });

    it('returns multiple sources', () => {
      const nodes = [node('a'), node('b'), node('c')];
      const edges = [edge('a', 'c'), edge('b', 'c')];
      const graph = new Graph(nodes, edges);

      const sources = graph.getSourceNodes();
      expect(sources.map((n) => n.name)).toEqual(['a', 'b']);
    });
  });

  describe('getSinkNodes', () => {
    it('returns nodes with no outgoing edges', () => {
      const nodes = [node('a'), node('b'), node('c')];
      const edges = [edge('a', 'b'), edge('b', 'c')];
      const graph = new Graph(nodes, edges);

      const sinks = graph.getSinkNodes();
      expect(sinks.map((n) => n.name)).toEqual(['c']);
    });
  });

  describe('findAllRoutes', () => {
    it('finds linear route', () => {
      const nodes = [node('a'), node('b'), node('c')];
      const edges = [edge('a', 'b'), edge('b', 'c')];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([['a', 'b', 'c']]);
    });

    it('finds branching routes', () => {
      const nodes = [node('a'), node('b'), node('c'), node('d')];
      const edges = [edge('a', 'b'), edge('a', 'c'), edge('b', 'd'), edge('c', 'd')];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([
        ['a', 'b', 'd'],
        ['a', 'c', 'd'],
      ]);
    });

    it('handles diamond graph without duplicating visited nodes', () => {
      const nodes = [node('a'), node('b'), node('c'), node('d'), node('e')];
      const edges = [
        edge('a', 'b'),
        edge('a', 'c'),
        edge('b', 'd'),
        edge('c', 'd'),
        edge('d', 'e'),
      ];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([
        ['a', 'b', 'd', 'e'],
        ['a', 'c', 'd', 'e'],
      ]);
    });

    it('skips cycles', () => {
      const nodes = [node('a'), node('b'), node('c')];
      const edges = [edge('a', 'b'), edge('b', 'c'), edge('c', 'a')];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([]);
    });

    it('accepts custom start nodes', () => {
      const nodes = [node('a'), node('b'), node('c'), node('d')];
      const edges = [edge('a', 'b'), edge('b', 'c'), edge('c', 'd')];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes([node('b')]);
      expect(routes).toEqual([['b', 'c', 'd']]);
    });

    it('accepts custom end node names', () => {
      const nodes = [node('a'), node('b'), node('c'), node('d')];
      const edges = [edge('a', 'b'), edge('b', 'c'), edge('c', 'd')];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes(undefined, new Set(['c']));
      expect(routes).toEqual([['a', 'b', 'c']]);
    });

    it('returns empty for isolated graph', () => {
      const nodes = [node('a'), node('b')];
      const graph = new Graph(nodes, []);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([]);
    });

    it('skips already visited neighbor in current path', () => {
      const nodes = [node('a'), node('b'), node('c'), node('d')];
      const edges = [
        edge('a', 'b'),
        edge('b', 'c'),
        edge('c', 'b'),
        edge('c', 'd'),
      ];
      const graph = new Graph(nodes, edges);

      const routes = graph.findAllRoutes();
      expect(routes).toEqual([['a', 'b', 'c', 'd']]);
    });

    it('handles custom start pointing to unknown adjacency gracefully', () => {
      const nodes = [node('a'), node('b')];
      const edges = [edge('a', 'b')];
      const graph = new Graph(nodes, edges);

      const unknownNode: GraphNode = { name: 'unknown', kind: 'service' };
      const routes = graph.findAllRoutes([unknownNode], new Set(['b']));
      expect(routes).toEqual([]);
    });
  });
});
