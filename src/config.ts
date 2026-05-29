import path from 'node:path';

export const config = {
  port: Number(process.env.PORT) || 3000,
  logLevel: process.env.LOG_LEVEL || 'info',
  dataPath: path.resolve(__dirname, '..', 'data', 'train-ticket-be.json'),
};
