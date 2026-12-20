import { z } from "zod";

import { stripUndefined } from "../../lib/strip-undefined.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const orderIdSchema = z.object({ id: objectId });
export const batchParamSchema = z.object({ batchId: objectId });

const orderFields = z.object({
  batchId: objectId,
  quantityKg: z.number().int("Quantity must be a whole number of kg").positive().max(10_000),
  deliveryAddress: z.string().trim().max(160),
  deliveryDistrict: z.string().trim().max(60),
  phone: z.string().trim().max(20),
  note: z.string().trim().max(500),
});

export const createOrderSchema = orderFields.transform((data) => ({
  batchId: data.batchId,
  quantityKg: data.quantityKg,
  ...stripUndefined({
    deliveryAddress: data.deliveryAddress,
    deliveryDistrict: data.deliveryDistrict,
    phone: data.phone,
    note: data.note,
  }),
}));

export const listOrdersQuerySchema = z
  .object({
    status: z.enum([
      "pending",
      "confirmed",
      "dispatched",
      "delivered",
      "failed",
      "cancelled",
    ]),
    paymentStatus: z.enum([
      "unpaid",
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
