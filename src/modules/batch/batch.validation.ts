import { z } from "zod";

import { stripUndefined } from "../../lib/strip-undefined.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const batchIdSchema = z.object({ id: objectId });

const batchFields = z.object({
  cropId: objectId,
  title: z.string().trim().min(3).max(120),
  totalKg: z.number().positive().max(100_000),
  pricePerKg: z.number().positive().max(100_000),
  minOrderKg: z.number().int().positive().max(100_000),
  deliveryCharge: z.number().nonnegative().max(100_000),
  harvestDate: z.coerce.date(),
  district: z.string().trim().min(2).max(60),
  location: z.string().trim().max(160).optional(),
  image: z.string().trim().max(500).optional(),
  description: z.string().trim().max(1000).optional(),
});

const editableFields = batchFields.omit({ cropId: true });

export const createBatchSchema = batchFields.transform((data) => ({
  cropId: data.cropId,
  title: data.title,
  totalKg: data.totalKg,
  pricePerKg: data.pricePerKg,
  minOrderKg: data.minOrderKg,
  deliveryCharge: data.deliveryCharge,
  harvestDate: data.harvestDate,
  district: data.district,
  ...stripUndefined({
    location: data.location,
    image: data.image,
    description: data.description,
  }),
}));

export const updateBatchSchema = editableFields
  .partial()
  .transform(stripUndefined)
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const batchStatusSchema = z.object({
  status: z.enum(["dispatched", "delivered", "cancelled"]),
});

export const listBatchesQuerySchema = z
  .object({
    search: z.string().trim().max(80).optional(),
    district: z.string().trim().max(60).optional(),
    category: z
      .enum(["Fruit", "Vegetable", "Rice & Grain", "Fish", "Honey & Dairy", "Spice"])
      .optional(),
    cropId: objectId.optional(),
    status: z.enum(["open", "dispatched", "delivered", "cancelled"]).optional(),
    sort: z.enum(["harvestDate", "pricePerKg", "createdAt"]).default("harvestDate"),
    order: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(9),
  })
  .transform((data) => ({
    ...stripUndefined({
      search: data.search,
      district: data.district,
      category: data.category,
      cropId: data.cropId,
      status: data.status,
    }),
    sort: data.sort,
    order: data.order,
    page: data.page,
    limit: data.limit,
  }));

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
export type BatchStatusInput = z.infer<typeof batchStatusSchema>;
export type ListBatchesQuery = z.infer<typeof listBatchesQuerySchema>;
