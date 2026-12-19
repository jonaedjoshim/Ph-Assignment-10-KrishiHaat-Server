import { Router } from "express";

import { verifyAdmin, verifyToken } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import * as controller from "./user.controller.js";

const router = Router();

router.use(verifyToken, verifyAdmin);

router.get("/", asyncHandler(controller.listUsers));
router.patch("/:id/verify", asyncHandler(controller.updateVerification));

export default router;
