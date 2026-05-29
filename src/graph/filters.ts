import { GraphNode, RouteFilter } from '../types';

const startPublic: RouteFilter = (route, nodeMap) => {
  const first = nodeMap.get(route[0]);
  return first?.publicExposed === true;
};

const endSink: RouteFilter = (route, nodeMap) => {
  const last = nodeMap.get(route[route.length - 1]);
  return last?.kind !== 'service';
};

const hasVulnerability: RouteFilter = (route, nodeMap) => {
  return route.some((name) => {
    const node = nodeMap.get(name);
    return node?.vulnerabilities && node.vulnerabilities.length > 0;
  });
};

export class FilterRegistry {
  private readonly filters = new Map<string, RouteFilter>();

  constructor() {
    this.register('startPublic', startPublic);
    this.register('endSink', endSink);
    this.register('hasVulnerability', hasVulnerability);
  }

  register(name: string, filter: RouteFilter): void {
    this.filters.set(name, filter);
  }

  getAvailableFilters(): string[] {
    return Array.from(this.filters.keys());
  }

  apply(routes: string[][], activeFilters: string[], nodeMap: Map<string, GraphNode>): string[][] {
    if (activeFilters.length === 0) return routes;

    const predicates = activeFilters
      .map((name) => this.filters.get(name))
      .filter((f): f is RouteFilter => f !== undefined);

    return routes.filter((route) => predicates.every((predicate) => predicate(route, nodeMap)));
  }
}
