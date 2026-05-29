import fs from 'node:fs';
import { loadGraph } from '../graph/loader';

jest.mock('../logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}));

const { logger } = jest.requireMock('../logger');

describe('loadGraph', () => {
  const tmpFile = '/tmp/test-graph.json';

  afterEach(() => {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  });

  it('loads nodes and normalizes edges with array targets', () => {
    const data = {
      nodes: [
        { name: 'a', kind: 'service' },
        { name: 'b', kind: 'service' },
        { name: 'c', kind: 'rds' },
      ],
      edges: [{ from: 'a', to: ['b', 'c'] }],
    };
    fs.writeFileSync(tmpFile, JSON.stringify(data));

    const result = loadGraph(tmpFile);

    expect(result.nodes).toHaveLength(3);
    expect(result.edges).toEqual([
      { from: 'a', to: 'b' },
      { from: 'a', to: 'c' },
    ]);
  });

  it('normalizes string edge target to array', () => {
    const data = {
      nodes: [
        { name: 'a', kind: 'service' },
        { name: 'b', kind: 'service' },
      ],
      edges: [{ from: 'a', to: 'b' }],
    };
    fs.writeFileSync(tmpFile, JSON.stringify(data));

    const result = loadGraph(tmpFile);

    expect(result.edges).toEqual([{ from: 'a', to: 'b' }]);
  });

  it('skips edges with unknown target and logs warning', () => {
    const data = {
      nodes: [
        { name: 'a', kind: 'service' },
        { name: 'b', kind: 'service' },
      ],
      edges: [{ from: 'a', to: ['b', 'unknown-node'] }],
    };
    fs.writeFileSync(tmpFile, JSON.stringify(data));

    const result = loadGraph(tmpFile);

    expect(result.edges).toEqual([{ from: 'a', to: 'b' }]);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('unknown-node'),
    );
  });

  it('logs loaded graph info', () => {
    const data = {
      nodes: [{ name: 'a', kind: 'service' }],
      edges: [],
    };
    fs.writeFileSync(tmpFile, JSON.stringify(data));

    loadGraph(tmpFile);

    expect(logger.info).toHaveBeenCalledWith(expect.stringContaining('1 nodes'));
  });
});
