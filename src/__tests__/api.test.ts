import request from 'supertest';

jest.mock('../logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
    child: jest.fn().mockReturnValue({
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
    }),
  },
}));

jest.mock('pino-http', () => {
  return jest.fn(() => (_req: unknown, _res: unknown, next: () => void) => next());
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createApp } = require('../index');
const app = createApp();

describe('GET /health', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('GET /api/graph', () => {
  it('returns all nodes and edges', async () => {
    const res = await request(app).get('/api/graph');
    expect(res.status).toBe(200);
    expect(res.body.nodes).toBeInstanceOf(Array);
    expect(res.body.edges).toBeInstanceOf(Array);
    expect(res.body.nodes.length).toBe(46);
    expect(res.body.edges.length).toBe(96);
  });

  it('each node has name and kind', async () => {
    const res = await request(app).get('/api/graph');
    for (const node of res.body.nodes) {
      expect(node).toHaveProperty('name');
      expect(node).toHaveProperty('kind');
    }
  });

  it('each edge has from and to', async () => {
    const res = await request(app).get('/api/graph');
    for (const edge of res.body.edges) {
      expect(edge).toHaveProperty('from');
      expect(edge).toHaveProperty('to');
      expect(typeof edge.to).toBe('string');
    }
  });
});

describe('GET /api/routes', () => {
  it('returns routes, nodes and edges without filters', async () => {
    const res = await request(app).get('/api/routes');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('routes');
    expect(res.body).toHaveProperty('nodes');
    expect(res.body).toHaveProperty('edges');
    expect(res.body.routes.length).toBeGreaterThan(0);
  });

  it('each route is a non-empty array of strings', async () => {
    const res = await request(app).get('/api/routes');
    for (const route of res.body.routes) {
      expect(route.length).toBeGreaterThanOrEqual(2);
      for (const name of route) {
        expect(typeof name).toBe('string');
      }
    }
  });

  describe('startPublic filter', () => {
    it('returns only routes starting from public nodes', async () => {
      const res = await request(app).get('/api/routes?startPublic=true');
      expect(res.status).toBe(200);
      expect(res.body.routes.length).toBeGreaterThan(0);

      const graphRes = await request(app).get('/api/graph');
      const nodeMap = new Map(graphRes.body.nodes.map((n: { name: string }) => [n.name, n]));

      for (const route of res.body.routes) {
        const first = nodeMap.get(route[0]) as { publicExposed?: boolean };
        expect(first?.publicExposed).toBe(true);
      }
    });

    it('false value does not activate filter', async () => {
      const all = await request(app).get('/api/routes');
      const res = await request(app).get('/api/routes?startPublic=false');
      expect(res.body.routes.length).toBe(all.body.routes.length);
    });
  });

  describe('endSink filter', () => {
    it('returns only routes ending at non-service nodes', async () => {
      const res = await request(app).get('/api/routes?endSink=true');
      expect(res.status).toBe(200);
      expect(res.body.routes.length).toBeGreaterThan(0);

      const graphRes = await request(app).get('/api/graph');
      const nodeMap = new Map(graphRes.body.nodes.map((n: { name: string }) => [n.name, n]));

      for (const route of res.body.routes) {
        const last = nodeMap.get(route[route.length - 1]) as { kind: string };
        expect(last?.kind).not.toBe('service');
      }
    });
  });

  describe('hasVulnerability filter', () => {
    it('returns only routes with at least one vulnerable node', async () => {
      const res = await request(app).get('/api/routes?hasVulnerability=true');
      expect(res.status).toBe(200);
      expect(res.body.routes.length).toBeGreaterThan(0);

      const graphRes = await request(app).get('/api/graph');
      const nodeMap = new Map(graphRes.body.nodes.map((n: { name: string }) => [n.name, n]));

      for (const route of res.body.routes) {
        const hasVuln = route.some((name: string) => {
          const node = nodeMap.get(name) as { vulnerabilities?: unknown[] };
          return node?.vulnerabilities && node.vulnerabilities.length > 0;
        });
        expect(hasVuln).toBe(true);
      }
    });
  });

  describe('combined filters', () => {
    it('applies AND logic across all filters', async () => {
      const res = await request(app).get(
        '/api/routes?startPublic=true&endSink=true',
      );
      expect(res.status).toBe(200);

      const graphRes = await request(app).get('/api/graph');
      const nodeMap = new Map(graphRes.body.nodes.map((n: { name: string }) => [n.name, n]));

      for (const route of res.body.routes) {
        const first = nodeMap.get(route[0]) as { publicExposed?: boolean };
        const last = nodeMap.get(route[route.length - 1]) as { kind: string };
        expect(first?.publicExposed).toBe(true);
        expect(last?.kind).not.toBe('service');
      }
    });

    it('returns only nodes and edges from matched routes', async () => {
      const res = await request(app).get('/api/routes?endSink=true');
      const nodeNames = new Set(res.body.routes.flat());

      for (const node of res.body.nodes) {
        expect(nodeNames.has(node.name)).toBe(true);
      }
      for (const edge of res.body.edges) {
        expect(nodeNames.has(edge.from)).toBe(true);
        expect(nodeNames.has(edge.to)).toBe(true);
      }
    });
  });

  describe('validation', () => {
    it('returns 400 for invalid boolean value', async () => {
      const res = await request(app).get('/api/routes?startPublic=yes');
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
      expect(res.body).toHaveProperty('details');
    });
  });
});

describe('GET /api/filters', () => {
  it('returns available filter names', async () => {
    const res = await request(app).get('/api/filters');
    expect(res.status).toBe(200);
    expect(res.body.filters).toEqual(
      expect.arrayContaining(['startPublic', 'endSink', 'hasVulnerability']),
    );
  });
});
