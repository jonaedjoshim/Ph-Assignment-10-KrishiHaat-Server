import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

const start = async () => {
  await connectDB(env.mongodbUri);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`KrishiHaat server listening on port ${env.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
