import { Router } from "express";

import {
  verifyAdmin,
  verifyOperator,
  verifyToken,
  verifyVerifiedOperator,
} from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import * as controller from "./batch.controller.js";

const router = Router();

// Public harvest browsing.
router.get("/", asyncHandler(controller.listBatches));

// Role-scoped lists (before /:id).
router.get(
  "/mine",
  verifyToken,
  verifyOperator,
  asyncHandler(controller.listMyBatches),
);
router.get("/all", verifyToken, verifyAdmin, asyncHandler(controller.listAllBatches));
router.get(
  "/:id/orders",
  verifyToken,
  verifyOperator,
  asyncHandler(controller.listBatchOrders),
);

router.get("/:id", asyncHandler(controller.getBatchById));

// Operator writes require a verified operator account.
router.post("/", verifyToken, verifyVerifiedOperator, asyncHandler(controller.createBatch));
router.patch(
  "/:id",
  verifyToken,
  verifyVerifiedOperator,
  asyncHandler(controller.updateBatch),
);
router.patch(
  "/:id/status",
  verifyToken,
  verifyVerifiedOperator,
  asyncHandler(controller.changeBatchStatus),
);
router.delete(
  "/:id",
  verifyToken,
  verifyVerifiedOperator,
  asyncHandler(controller.deleteBatch),
);

export default router;
