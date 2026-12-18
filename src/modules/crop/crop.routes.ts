import { Router } from "express";

import { verifyAdmin, verifyToken } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createCrop,
  deleteCrop,
  getAnyCropById,
  getCropById,
  listAllCrops,
  listCrops,
  updateCrop,
} from "./crop.controller.js";

const router = Router();

// Public: buyers only see active crops.
router.get("/", asyncHandler(listCrops));

// Admin management (registered before /:id so "admin" is not read as an id).
router.get("/admin", verifyToken, verifyAdmin, asyncHandler(listAllCrops));
router.get("/admin/:id", verifyToken, verifyAdmin, asyncHandler(getAnyCropById));
router.get("/:id", asyncHandler(getCropById));
router.post("/", verifyToken, verifyAdmin, asyncHandler(createCrop));
router.patch("/:id", verifyToken, verifyAdmin, asyncHandler(updateCrop));
router.delete("/:id", verifyToken, verifyAdmin, asyncHandler(deleteCrop));

export default router;
