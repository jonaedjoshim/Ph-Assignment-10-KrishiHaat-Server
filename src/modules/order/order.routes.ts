import { Router } from "express";

import {
  verifyOperator,
  verifyToken,
  verifyUser,
} from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import * as controller from "./order.controller.js";

const router = Router();

router.use(verifyToken);

router.post("/", verifyUser, asyncHandler(controller.createOrder));
router.get("/", verifyUser, asyncHandler(controller.listMyOrders));
router.get("/my", verifyUser, asyncHandler(controller.listMyOrders));
router.get("/mine/:id", verifyUser, asyncHandler(controller.getMyOrderById));
router.get(
  "/batch/:batchId",
  verifyOperator,
  asyncHandler(controller.listBatchOrders),
);

export default router;
