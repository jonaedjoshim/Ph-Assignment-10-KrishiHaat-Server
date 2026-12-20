import { z } from "zod";

export const cropIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid crop id"),
});

const cropFields = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  nameBn: z.string().trim().max(80),
  category: z.enum([
    "Fruit",
    "Vegetable",
    "Rice & Grain",
    "Fish",
    "Honey & Dairy",
    "Spice",
  ]),
  season: z.string().trim().max(60),
  image: z.string().trim().max(500),
  description: z.string().trim().max(500),
  isActive: z.boolean(),
});

type CropFields = z.infer<typeof cropFields>;
type CropFieldsInput = { [K in keyof CropFields]?: CropFields[K] | undefined };

// exactOptionalPropertyTypes: strip explicit undefined before Mongoose writes.
const withoutUndefined = (data: CropFieldsInput) => ({
  ...(data.name !== undefined ? { name: data.name } : {}),
  ...(data.nameBn !== undefined ? { nameBn: data.nameBn } : {}),
  ...(data.category !== undefined ? { category: data.category } : {}),
  ...(data.season !== undefined ? { season: data.season } : {}),
  ...(data.image !== undefined ? { image: data.image } : {}),
  ...(data.description !== undefined ? { description: data.description } : {}),
  ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
});

export const createCropSchema = cropFields.transform((data) => ({
  name: data.name,
  ...withoutUndefined(data),
}));

export const updateCropSchema = cropFields
  .partial()
  .transform(withoutUndefined)
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export type CreateCropInput = z.infer<typeof createCropSchema>;
export type UpdateCropInput = z.infer<typeof updateCropSchema>;
