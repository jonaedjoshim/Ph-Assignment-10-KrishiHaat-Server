import { z } from "zod";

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

export type CallbackInput = z.infer<typeof callbackSchema>;
