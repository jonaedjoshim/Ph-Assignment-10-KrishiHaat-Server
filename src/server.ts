import dns from "node:dns";

import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import { env } from "./config/env.js";

// Hardcoded public DNS for local networks where system DNS breaks MongoDB SRV lookups.
dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);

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
