import { FilterRegistry } from '../graph/filters';
import { GraphNode } from '../types';

function makeNodeMap(nodes: GraphNode[]): Map<string, GraphNode> {
  return new Map(nodes.map((n) => [n.name, n]));
}

describe('FilterRegistry', () => {
  let registry: FilterRegistry;

  beforeEach(() => {
    registry = new FilterRegistry();
  });

  describe('getAvailableFilters', () => {
    it('returns default registered filters', () => {
      expect(registry.getAvailableFilters()).toEqual([
        'startPublic',
        'endSink',
        'hasVulnerability',
      ]);
    });
  });

  describe('register', () => {
    it('adds a custom filter', () => {
      registry.register('custom', () => true);
      expect(registry.getAvailableFilters()).toContain('custom');
    });
  });

  describe('apply', () => {
    it('returns all routes when no filters active', () => {
      const nodeMap = makeNodeMap([{ name: 'a', kind: 'service' }]);
      const routes = [['a']];

      expect(registry.apply(routes, [], nodeMap)).toEqual(routes);
    });

    it('ignores unknown filter names', () => {
      const nodeMap = makeNodeMap([{ name: 'a', kind: 'service' }]);
      const routes = [['a']];

      expect(registry.apply(routes, ['nonexistent'], nodeMap)).toEqual(routes);
    });
  });

  describe('startPublic filter', () => {
    const nodeMap = makeNodeMap([
      { name: 'public', kind: 'service', publicExposed: true },
      { name: 'private', kind: 'service', publicExposed: false },
      { name: 'sink', kind: 'rds' },
    ]);

    it('keeps routes starting with public node', () => {
      const routes = [
        ['public', 'sink'],
        ['private', 'sink'],
      ];

      const result = registry.apply(routes, ['startPublic'], nodeMap);
      expect(result).toEqual([['public', 'sink']]);
    });

    it('rejects route starting with node without publicExposed', () => {
      const nodeMap = makeNodeMap([
        { name: 'a', kind: 'service' },
        { name: 'b', kind: 'rds' },
      ]);
      const result = registry.apply([['a', 'b']], ['startPublic'], nodeMap);
      expect(result).toEqual([]);
    });
  });

  describe('endSink filter', () => {
    const nodeMap = makeNodeMap([
      { name: 'a', kind: 'service' },
      { name: 'db', kind: 'rds' },
      { name: 'queue', kind: 'sqs' },
      { name: 'b', kind: 'service' },
    ]);

    it('keeps routes ending with non-service node', () => {
      const routes = [
        ['a', 'db'],
        ['a', 'queue'],
        ['a', 'b'],
      ];

      const result = registry.apply(routes, ['endSink'], nodeMap);
      expect(result).toEqual([
        ['a', 'db'],
        ['a', 'queue'],
      ]);
    });
  });

  describe('hasVulnerability filter', () => {
    const nodeMap = makeNodeMap([
      {
        name: 'vuln',
        kind: 'service',
        vulnerabilities: [
          { file: 'f', severity: 'high', message: 'm', metadata: { cwe: 'CWE-1' } },
        ],
      },
      { name: 'safe', kind: 'service' },
      { name: 'db', kind: 'rds' },
    ]);

    it('keeps routes containing a vulnerable node', () => {
      const routes = [
        ['vuln', 'db'],
        ['safe', 'db'],
      ];

      const result = registry.apply(routes, ['hasVulnerability'], nodeMap);
      expect(result).toEqual([['vuln', 'db']]);
    });

    it('rejects route with empty vulnerabilities array', () => {
      const nodeMap = makeNodeMap([
        { name: 'a', kind: 'service', vulnerabilities: [] },
        { name: 'b', kind: 'rds' },
      ]);

      const result = registry.apply([['a', 'b']], ['hasVulnerability'], nodeMap);
      expect(result).toEqual([]);
    });
  });

  describe('combined filters (AND logic)', () => {
    const nodeMap = makeNodeMap([
      {
        name: 'public-vuln',
        kind: 'service',
        publicExposed: true,
        vulnerabilities: [
          { file: 'f', severity: 'high', message: 'm', metadata: { cwe: 'CWE-1' } },
        ],
      },
      { name: 'public-safe', kind: 'service', publicExposed: true },
      { name: 'db', kind: 'rds' },
      { name: 'svc', kind: 'service' },
    ]);

    it('applies all filters with AND', () => {
      const routes = [
        ['public-vuln', 'db'],
        ['public-vuln', 'svc'],
        ['public-safe', 'db'],
      ];

      const result = registry.apply(
        routes,
        ['startPublic', 'endSink', 'hasVulnerability'],
        nodeMap,
      );
      expect(result).toEqual([['public-vuln', 'db']]);
    });
  });
});
