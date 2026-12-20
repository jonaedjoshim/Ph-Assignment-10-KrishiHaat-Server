import { Router } from "express";

import { verifyAdmin, verifyToken } from "../../middleware/require-role.js";
import { asyncHandler } from "../../lib/async-handler.js";
import * as controller from "./user.controller.js";

const router = Router();

router.use(verifyToken, verifyAdmin);

router.get("/", asyncHandler(controller.listUsers));
router.patch("/:id/verify", asyncHandler(controller.updateVerification));

export default router;
