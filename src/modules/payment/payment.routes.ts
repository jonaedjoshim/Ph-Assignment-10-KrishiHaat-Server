import { Router } from "express";

import {
  verifyAdmin,
  verifyToken,
  verifyUser,
} from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import * as controller from "./payment.controller.js";

const router = Router();

// Gateway callbacks are public; authenticity comes from server-side validation.
router.post("/success", asyncHandler(controller.success));
router.post("/fail", asyncHandler(controller.fail));
router.post("/cancel", asyncHandler(controller.cancel));
router.post("/ipn", asyncHandler(controller.ipn));

router.use(verifyToken);
router.post("/init", verifyUser, asyncHandler(controller.initPayment));
router.get("/mine", verifyUser, asyncHandler(controller.listMyPayments));
router.get("/my", verifyUser, asyncHandler(controller.listMyPayments));
router.get("/all", verifyAdmin, asyncHandler(controller.listAllPayments));

export default router;
