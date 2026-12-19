import type { Request, Response } from "express";

import { env } from "../../config/env.js";
import * as paymentService from "./payment.service.js";
import {
  callbackSchema,
  initPaymentSchema,
  listPaymentsQuerySchema,
  type CallbackInput,
} from "./payment.validation.js";

const redirectTo = (
  res: Response,
  path: string,
  result: Awaited<ReturnType<typeof paymentService.handlePaymentCallback>>,
) => {
  const orderId = (result.order as { _id?: unknown } | null)?._id;
  const query = new URLSearchParams({
    orderId: orderId ? String(orderId) : "",
    tranId: String(result.payment.tranId),
    status: String(result.payment.status),
  });
  const target = new URL(path, env.clientUrl);
  target.search = query.toString();
  res.redirect(303, target.toString());
};

export const initPayment = async (req: Request, res: Response) => {
  const { orderId } = initPaymentSchema.parse(req.body);
  const result = await paymentService.initPayment(orderId, req.user!.email);
  res.json({ success: true, data: result });
};

const handleCallback =
  (channel: "success" | "fail" | "cancel" | "ipn") =>
  async (req: Request, res: Response) => {
    const body: CallbackInput = callbackSchema.parse(req.body);
    const result = await paymentService.handlePaymentCallback(body, channel);

    if (channel === "ipn") {
      res.json({ success: true, data: result });
      return;
    }

    const path =
      channel === "success"
        ? "/payments/success"
        : channel === "fail"
          ? "/payments/fail"
          : "/payments/cancel";
    redirectTo(res, path, result);
  };

export const success = handleCallback("success");
export const fail = handleCallback("fail");
export const cancel = handleCallback("cancel");
export const ipn = handleCallback("ipn");

export const listMyPayments = async (req: Request, res: Response) => {
  const payments = await paymentService.listMyPayments(req.user!.email);
  res.json({ success: true, data: payments });
};

export const listAllPayments = async (req: Request, res: Response) => {
  const query = listPaymentsQuerySchema.parse(req.query);
  res.json({ success: true, ...(await paymentService.listAllPayments(query)) });
};
