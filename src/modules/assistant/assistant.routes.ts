import { Router } from "express";

import { verifyToken } from "../../middleware/auth.middleware.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import * as controller from "./assistant.controller.js";

const router = Router();

// Signed-in dashboard assistant. Identity/role come from the verified
// token (DB-backed), never from the request body.
router.post("/", verifyToken, asyncHandler(controller.askAssistant));

export default router;
