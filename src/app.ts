import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware.js';

export const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: [env.clientUrl, 'http://localhost:3000'],
      credentials: true,
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ success: true, message: 'KrishiHaat server is running' });
  });

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
