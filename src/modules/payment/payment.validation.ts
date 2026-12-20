import { z } from "zod";

import { stripUndefined } from "../../lib/strip-undefined.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const initPaymentSchema = z.object({
  orderId: objectId,
});

export const callbackSchema = z
  .object({
    tran_id: z.string().trim().min(1),
    val_id: z.string().trim().min(1).optional(),
    amount: z.coerce.number().optional(),
    currency: z.string().optional(),
    status: z.string().optional(),
  })
  .passthrough();

export const paymentIdSchema = z.object({ id: objectId });

const paymentStatuses = [
  "pending",
  "processing",
  "valid",
  "failed",
  "cancelled",
  "refund_pending",
  "refunded",
] as const;

export const listPaymentsQuerySchema = z
  .object({
    status: z.enum(paymentStatuses).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .transform((data) => ({
    ...stripUndefined({ status: data.status }),
    page: data.page,
    limit: data.limit,
  }));

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
export type CallbackInput = z.infer<typeof callbackSchema>;
