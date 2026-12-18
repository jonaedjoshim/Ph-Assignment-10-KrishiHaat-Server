import type { Request, Response } from "express";

import { HttpError } from "../../utils/httpError.js";
import * as cropService from "./crop.service.js";
import {
  createCropSchema,
  cropIdSchema,
  updateCropSchema,
} from "./crop.validation.js";

const parseId = (params: Request["params"]) => {
  const result = cropIdSchema.safeParse(params);
  if (!result.success) throw new HttpError(400, "Invalid crop id");
  return result.data.id;
};

export const listCrops = async (_req: Request, res: Response) => {
  const crops = await cropService.listCrops(true);
  res.json({ success: true, data: crops });
};

export const listAllCrops = async (_req: Request, res: Response) => {
  const crops = await cropService.listCrops(false);
  res.json({ success: true, data: crops });
};

export const getCropById = async (req: Request, res: Response) => {
  const crop = await cropService.getCropById(parseId(req.params));
  res.json({ success: true, data: crop });
};

export const getAnyCropById = async (req: Request, res: Response) => {
  const crop = await cropService.getCropById(parseId(req.params), false);
  res.json({ success: true, data: crop });
};

export const createCrop = async (req: Request, res: Response) => {
  const input = createCropSchema.parse(req.body);
  const crop = await cropService.createCrop(input);
  res.status(201).json({ success: true, data: crop });
};

export const updateCrop = async (req: Request, res: Response) => {
  const id = parseId(req.params);
  const input = updateCropSchema.parse(req.body);
  const crop = await cropService.updateCrop(id, input);
  res.json({ success: true, data: crop });
};

export const deleteCrop = async (req: Request, res: Response) => {
  const result = await cropService.deleteCrop(parseId(req.params));
  res.json({
    success: true,
    message: result.deactivated
      ? "Crop is used by a batch and was deactivated"
      : "Crop deleted",
    data: result.crop,
  });
};
