import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";
import { resolveMongoUri } from "./lib/mongo-uri.js";

const start = async () => {
  // Resolve Atlas SRV records with public resolvers before connecting;
  // local resolvers can refuse SRV lookups (querySrv ECONNREFUSED).
  const mongoUri = await resolveMongoUri(env.mongodbUri);
  await connectDB(mongoUri);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`KrishiHaat server listening on port ${env.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
