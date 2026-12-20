import { Router } from "express";

import { verifyAdmin, verifyOperator, verifyToken, verifyUser } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../lib/asyncHandler.js";
import * as batchController from "../modules/batch/batch.controller.js";
import batchRoutes from "../modules/batch/batch.routes.js";
import cropRoutes from "../modules/crop/crop.routes.js";
import * as orderController from "../modules/order/order.controller.js";
import orderRoutes from "../modules/order/order.routes.js";
import * as paymentController from "../modules/payment/payment.controller.js";
import paymentRoutes from "../modules/payment/payment.routes.js";
import assistantRoutes from "../modules/assistant/assistant.routes.js";
import * as userController from "../modules/user/user.controller.js";
import userRoutes from "../modules/user/user.routes.js";

const router = Router();

router.use("/crops", cropRoutes);
router.use("/batches", batchRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/users", userRoutes);
router.use("/assistant", assistantRoutes);

// Role dashboard stats (assignment API paths).
router.get("/user/stats", verifyToken, verifyUser, asyncHandler(orderController.getMyStats));
router.get(
  "/operator/stats",
  verifyToken,
  verifyOperator,
  asyncHandler(batchController.getOperatorStats),
);
router.get("/admin/stats", verifyToken, verifyAdmin, asyncHandler(userController.getAdminStats));

// Admin aliases under /api/admin/* (same handlers, assignment paths).
router.use("/admin/users", userRoutes);
router.get("/admin/batches", verifyToken, verifyAdmin, asyncHandler(batchController.listAllBatches));
router.get("/admin/payments", verifyToken, verifyAdmin, asyncHandler(paymentController.listAllPayments));

export default router;
