import { routeQuerySchema } from '../schemas/query.schema';

describe('routeQuerySchema', () => {
  it('parses empty query', () => {
    const result = routeQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({});
    }
  });

  it('parses "true" string as boolean true', () => {
    const result = routeQuerySchema.safeParse({ startPublic: 'true' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.startPublic).toBe(true);
    }
  });

  it('parses "false" string as boolean false', () => {
    const result = routeQuerySchema.safeParse({ endSink: 'false' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.endSink).toBe(false);
    }
  });

  it('parses all filters together', () => {
    const result = routeQuerySchema.safeParse({
      startPublic: 'true',
      endSink: 'true',
      hasVulnerability: 'false',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        startPublic: true,
        endSink: true,
        hasVulnerability: false,
      });
    }
  });

  it('rejects invalid boolean string', () => {
    const result = routeQuerySchema.safeParse({ startPublic: 'yes' });
    expect(result.success).toBe(false);
  });
});
