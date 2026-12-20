import type { Request, Response } from "express";

import { HttpError } from "../../lib/http-error.js";
import * as orderService from "./order.service.js";
import {
  batchParamSchema,
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdSchema,
} from "./order.validation.js";

export const createOrder = async (req: Request, res: Response) => {
  const input = createOrderSchema.parse(req.body);
  const order = await orderService.createOrder(input, req.user!.email);
  res.status(201).json({ success: true, data: order });
};

export const listMyOrders = async (req: Request, res: Response) => {
  const query = listOrdersQuerySchema.parse(req.query);
  const result = await orderService.listMyOrders(req.user!.email, query);
  res.json({ success: true, ...result });
};

export const getMyOrderById = async (req: Request, res: Response) => {
  const parsed = orderIdSchema.safeParse(req.params);
  if (!parsed.success) throw new HttpError(400, "Invalid order id");
  const order = await orderService.getMyOrderById(parsed.data.id, req.user!.email);
  res.json({ success: true, data: order });
};

export const getMyStats = async (req: Request, res: Response) => {
  const stats = await orderService.getMyStats(req.user!.email);
  res.json({ success: true, data: stats });
};

export const listBatchOrders = async (req: Request, res: Response) => {
  const parsed = batchParamSchema.safeParse(req.params);
  if (!parsed.success) throw new HttpError(400, "Invalid batch id");
  const query = listOrdersQuerySchema.parse(req.query);
  const result = await orderService.listBatchOrders(
    parsed.data.batchId,
    req.user!.email,
    query,
  );
  res.json({ success: true, ...result });
};
