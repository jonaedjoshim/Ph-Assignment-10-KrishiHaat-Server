import type { Request, Response } from "express";

import { HttpError } from "../../lib/http-error.js";
import * as orderService from "../order/order.service.js";
import { listOrdersQuerySchema } from "../order/order.validation.js";
import * as batchService from "./batch.service.js";
import {
  batchIdSchema,
  batchStatusSchema,
  createBatchSchema,
  listBatchesQuerySchema,
  updateBatchSchema,
} from "./batch.validation.js";

const parseId = (params: Request["params"]) => {
  const result = batchIdSchema.safeParse(params);
  if (!result.success) throw new HttpError(400, "Invalid batch id");
  return result.data.id;
};

export const listBatches = async (req: Request, res: Response) => {
  const query = listBatchesQuerySchema.parse(req.query);
  const result = await batchService.listBatches(query, { publicOnly: true });
  res.json({ success: true, ...result });
};

export const listMyBatches = async (req: Request, res: Response) => {
  const query = listBatchesQuerySchema.parse(req.query);
  const result = await batchService.listBatches(query, {
    operatorEmail: req.user!.email,
  });
  res.json({ success: true, ...result });
};

export const listAllBatches = async (req: Request, res: Response) => {
  const query = listBatchesQuerySchema.parse(req.query);
  const result = await batchService.listBatches(query, { all: true });
  res.json({ success: true, ...result });
};

export const getBatchById = async (req: Request, res: Response) => {
  const batch = await batchService.getBatchById(parseId(req.params), {
    publicOnly: true,
  });
  res.json({ success: true, data: batch });
};

export const createBatch = async (req: Request, res: Response) => {
  const input = createBatchSchema.parse(req.body);
  const batch = await batchService.createBatch(input, req.user!.email);
  res.status(201).json({ success: true, data: batch });
};

export const updateBatch = async (req: Request, res: Response) => {
  const input = updateBatchSchema.parse(req.body);
  const batch = await batchService.updateBatch(
    parseId(req.params),
    input,
    req.user!.email,
  );
  res.json({ success: true, data: batch });
};

export const deleteBatch = async (req: Request, res: Response) => {
  const result = await batchService.deleteBatch(parseId(req.params), req.user!.email);
  res.json({ success: true, message: "Batch deleted", data: result });
};

export const listBatchOrders = async (req: Request, res: Response) => {
  const query = listOrdersQuerySchema.parse(req.query);
  const result = await orderService.listBatchOrders(
    parseId(req.params),
    req.user!.email,
    query,
  );
  res.json({ success: true, ...result });
};

export const getOperatorStats = async (req: Request, res: Response) => {
  const stats = await batchService.getOperatorStats(req.user!.email);
  res.json({ success: true, data: stats });
};

export const changeBatchStatus = async (req: Request, res: Response) => {
  const input = batchStatusSchema.parse(req.body);
  const batch = await batchService.changeBatchStatus(
    parseId(req.params),
    input,
    req.user!.email,
  );
  res.json({ success: true, data: batch });
};
