import { Router } from "express";

import {
  verifyAdmin,
  verifyOperator,
  verifyToken,
  verifyVerifiedOperator,
} from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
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
