import { z } from "zod";

import { stripUndefined } from "../../utils/stripUndefined.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const orderIdSchema = z.object({ id: objectId });
export const batchParamSchema = z.object({ batchId: objectId });

const orderFields = z.object({
  batchId: objectId,
  quantityKg: z.number().positive().max(10_000),
  deliveryAddress: z.string().trim().max(160),
  phone: z.string().trim().max(20),
  note: z.string().trim().max(500),
});

export const createOrderSchema = orderFields.transform((data) => ({
  batchId: data.batchId,
  quantityKg: data.quantityKg,
  ...stripUndefined({
    deliveryAddress: data.deliveryAddress,
    phone: data.phone,
    note: data.note,
  }),
}));

export const listOrdersQuerySchema = z
  .object({
    status: z.enum(["pending", "confirmed", "cancelled"]),
    paymentStatus: z.enum([
      "pending",
      "paid",
      "failed",
      "refund_pending",
      "refunded",
    ]),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .transform((data) => ({
    ...stripUndefined({
      status: data.status,
      paymentStatus: data.paymentStatus,
    }),
    page: data.page,
    limit: data.limit,
  }));

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
