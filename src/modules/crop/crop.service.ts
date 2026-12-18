import { Batch } from "../batch/batch.model.js";
import { HttpError } from "../../utils/httpError.js";
import { Crop, type ICrop } from "./crop.model.js";
import type { CreateCropInput, UpdateCropInput } from "./crop.validation.js";

const isDuplicateKeyError = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === 11000;

const handleWriteError = (error: unknown): never => {
  if (isDuplicateKeyError(error)) {
    throw new HttpError(409, "A crop with this name already exists");
  }
  throw error;
};

export const listCrops = async (activeOnly = true): Promise<ICrop[]> =>
  Crop.find(activeOnly ? { isActive: true } : {})
    .sort({ name: 1 })
    .lean();

export const getCropById = async (
  id: string,
  activeOnly = true,
): Promise<ICrop> => {
  const crop = await Crop.findOne(
    activeOnly ? { _id: id, isActive: true } : { _id: id },
  ).lean();
  if (!crop) throw new HttpError(404, "Crop not found");
  return crop;
};

export const createCrop = async (input: CreateCropInput): Promise<ICrop> => {
  try {
    return await Crop.create(input);
  } catch (error) {
    return handleWriteError(error);
  }
};

export const updateCrop = async (
  id: string,
  input: UpdateCropInput,
): Promise<ICrop> => {
  try {
    const crop = await Crop.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    }).lean();
    if (!crop) throw new HttpError(404, "Crop not found");
    return crop;
  } catch (error) {
    return handleWriteError(error);
  }
};

/** A crop in any batch is deactivated instead of deleted to keep history. */
export const deleteCrop = async (
  id: string,
): Promise<{ crop: ICrop; deactivated: boolean }> => {
  const usedByBatch = await Batch.exists({ cropId: id });
  const crop = usedByBatch
    ? await Crop.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean()
    : await Crop.findByIdAndDelete(id).lean();

  if (!crop) throw new HttpError(404, "Crop not found");
  return { crop, deactivated: Boolean(usedByBatch) };
};
