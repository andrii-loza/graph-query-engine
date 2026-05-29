import { Router } from 'express';
import { GraphController } from '../controllers/graph.controller';

export function createGraphRouter(): Router {
  const router = Router();
  const controller = new GraphController();

  router.get('/graph', controller.getGraph);
  router.get('/routes', controller.getRoutes);
  router.get('/filters', controller.getFilters);

  return router;
}
