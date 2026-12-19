import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";

import { env } from "./config/env.js";
import {
  errorMiddleware,
  notFoundMiddleware,
} from "./middlewares/error.middleware.js";
import batchRoutes from "./modules/batch/batch.routes.js";
import cropRoutes from "./modules/crop/crop.routes.js";
import orderRoutes from "./modules/order/order.routes.js";
import paymentRoutes from "./modules/payment/payment.routes.js";
import userRoutes from "./modules/user/user.routes.js";

const allowedOrigins = [
  env.clientUrl,
  ...(env.nodeEnv === "development" ? ["http://localhost:3000"] : []),
];

export const createApp = () => {
  const app = express();

  // Render / reverse proxies terminate TLS before the request reaches Express.
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  app.use("/api", apiLimiter);

  app.get("/health", (_req, res) => {
    res.json({ success: true, message: "KrishiHaat server is running" });
  });

  app.use("/api/crops", cropRoutes);
  app.use("/api/batches", batchRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/users", userRoutes);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
