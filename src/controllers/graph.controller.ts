import { Request, Response } from 'express';
import { GraphService } from '../services/graph.service';
import { routeQuerySchema } from '../schemas/query.schema';

export class GraphController {
  private readonly graphService: GraphService;

  constructor() {
    this.graphService = new GraphService();
  }

  getGraph = (_req: Request, res: Response): void => {
    const graph = this.graphService.getFullGraph();
    res.json(graph);
  };

  getRoutes = (req: Request, res: Response): void => {
    const parsed = routeQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query parameters', details: parsed.error.issues });
      return;
    }

    const activeFilters = Object.entries(parsed.data)
      .filter(([, value]) => value === true)
      .map(([key]) => key);

    const result = this.graphService.getRoutes(activeFilters);
    res.json(result);
  };

  getFilters = (_req: Request, res: Response): void => {
    const filters = this.graphService.getAvailableFilters();
    res.json({ filters });
  };
}
