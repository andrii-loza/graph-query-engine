import express, { Express } from 'express';
import cors from 'cors';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { config } from './config';
import { logger } from './logger';
import { createGraphRouter } from './routes/graph.routes';
import { errorMiddleware } from './middleware/error.middleware';
import swaggerUi from 'swagger-ui-express';
import openApiSpec from '../docs/openapi.json';

function createApp(): Express {
  const app = express();

  app.use(cors());
  app.use(compression());
  app.use(pinoHttp({ logger }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.get('/api/docs.json', (_req, res) => res.json(openApiSpec));

  app.use('/api', createGraphRouter());
  app.use(errorMiddleware);
  return app;
}

function bootstrap(): void {
  const app = createApp();
  app.listen(config.port, () => logger.info(`Server running on port ${config.port}`));
}

bootstrap();

export { createApp };
