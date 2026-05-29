import { z } from 'zod';

const booleanParam = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const routeQuerySchema = z.object({
  startPublic: booleanParam,
  endSink: booleanParam,
  hasVulnerability: booleanParam,
});

export type RouteQuery = z.infer<typeof routeQuerySchema>;
