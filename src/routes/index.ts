import { Router } from "express";

import batchRoutes from "../modules/batch/batch.routes.js";
import cropRoutes from "../modules/crop/crop.routes.js";
import orderRoutes from "../modules/order/order.routes.js";
import paymentRoutes from "../modules/payment/payment.routes.js";
import assistantRoutes from "../modules/assistant/assistant.routes.js";
import userRoutes from "../modules/user/user.routes.js";

const router = Router();

router.use("/crops", cropRoutes);
router.use("/batches", batchRoutes);
router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);
router.use("/users", userRoutes);
router.use("/assistant", assistantRoutes);

export default router;