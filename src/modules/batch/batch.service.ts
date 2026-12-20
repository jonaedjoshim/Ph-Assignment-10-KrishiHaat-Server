import { randomUUID } from "node:crypto";

import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { Payment } from "../payment/payment.model.js";
import { User } from "../user/user.model.js";
import { HttpError } from "../../lib/http-error.js";
import { Batch, type IBatch } from "./batch.model.js";
import type {
  BatchStatusInput,
  CreateBatchInput,
  ListBatchesQuery,
  UpdateBatchInput,
} from "./batch.validation.js";

type BatchScope = {
  publicOnly?: boolean;
  operatorEmail?: string;
  all?: boolean;
};

const generateCode = (cropName: string, harvestDate: Date) => {
  const date = harvestDate.toISOString().slice(2, 10).replace(/-/g, "");
  const prefix =
    cropName
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "")
      .slice(0, 4) || "CROP";
  return `KH-${date}-${prefix}-${randomUUID().slice(0, 6).toUpperCase()}`;
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildFilter = async (
  query: ListBatchesQuery,
  scope: BatchScope,
): Promise<Record<string, unknown>> => {
  const filter: Record<string, unknown> = {};

  if (scope.publicOnly) {
    // Open batches include sold-out ones; the client badges those.
    filter.status = "open";
  }
  if (scope.operatorEmail) filter.operatorEmail = scope.operatorEmail;
  if (query.status && !scope.publicOnly) filter.status = query.status;
  if (query.district) filter.district = new RegExp(`^${escapeRegex(query.district)}$`, "i");
  if (query.cropId) filter.cropId = query.cropId;
  if (query.category && !query.cropId) {
    const crops = await Crop.find({ category: query.category })
      .select("_id")
      .lean();
    filter.$or = [
      { cropId: { $in: crops.map((crop) => crop._id) } },
      { category: new RegExp(`^${escapeRegex(query.category)}$`, "i") },
    ];
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    const crops = await Crop.find({
      $or: [{ name: pattern }, { nameBn: pattern }],
    })
      .select("_id")
      .lean();
    const cropIds = crops.map((crop) => crop._id);
    const searchOr = [
      { code: pattern },
      { title: pattern },
      { cropName: pattern },
      { category: pattern },
      { farmName: pattern },
      { district: pattern },
      { location: pattern },
      { description: pattern },
      { operatorName: pattern },
      ...(cropIds.length > 0 ? [{ cropId: { $in: cropIds } }] : []),
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  return filter;
};

export const listBatches = async (
  query: ListBatchesQuery,
  scope: BatchScope = {},
) => {
  const filter = await buildFilter(query, scope);
  const sort: Record<string, 1 | -1> = {
    [query.sort]: query.order === "asc" ? 1 : -1,
  };

  const [items, total] = await Promise.all([
    Batch.find(filter)
      .populate("cropId", "name nameBn image")
      .sort(sort)
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Batch.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
};

export const getBatchById = async (
  id: string,
  scope: BatchScope = {},
): Promise<IBatch> => {
  const filter: Record<string, unknown> = { _id: id };
  if (scope.publicOnly) {
    filter.status = "open";
  }
  if (scope.operatorEmail) filter.operatorEmail = scope.operatorEmail;

  const batch = await Batch.findOne(filter)
    .populate("cropId", "name nameBn image")
    .lean();
  if (!batch) throw new HttpError(404, "Batch not found");
  return batch as unknown as IBatch;
};

export const createBatch = async (
  input: CreateBatchInput,
  operatorEmail: string,
): Promise<IBatch> => {
  const crop = await Crop.findOne({ _id: input.cropId, isActive: true }).lean();
  if (!crop) throw new HttpError(400, "Selected crop is not available");

  const operator = await User.findOne({ email: operatorEmail }).lean();
  const code = generateCode(crop.name, input.harvestDate);

  const { location, image, description, ...requiredFields } = input;

  return Batch.create({
    ...requiredFields,
    ...(location ? { location } : {}),
    ...(image ? { image } : {}),
    ...(description ? { description } : {}),
    cropName: crop.name,
    category: crop.category,
    code,
    operatorEmail,
    ...(operator?.name ? { operatorName: operator.name } : {}),
    ...(operator?.farmName ? { farmName: operator.farmName } : {}),
    availableKg: input.totalKg,
    status: "open",
  });
};

const assertEditable = async (id: string, operatorEmail: string) => {
  const batch = await Batch.findById(id);
  if (!batch) throw new HttpError(404, "Batch not found");
  if (batch.operatorEmail !== operatorEmail) {
    throw new HttpError(403, "You can only edit your own batches");
  }
  if (batch.status !== "open") {
    throw new HttpError(409, "Only open batches can be edited");
  }
  return batch;
};

export const updateBatch = async (
  id: string,
  input: UpdateBatchInput,
  operatorEmail: string,
): Promise<IBatch> => {
  const batch = await assertEditable(id, operatorEmail);
  const soldKg = batch.totalKg - batch.availableKg;
  if (input.totalKg !== undefined && input.totalKg < soldKg) {
    throw new HttpError(400, "totalKg cannot be lower than already sold stock");
  }

  batch.set(input);
  await batch.save();
  return batch;
};

export const deleteBatch = async (id: string, operatorEmail: string) => {
  const batch = await assertEditable(id, operatorEmail);
  const activeOrders = await Order.exists({
    batchId: batch._id,
    status: { $ne: "cancelled" },
  });
  if (activeOrders) {
    throw new HttpError(409, "Batch has orders and cannot be deleted");
  }

  await Batch.findByIdAndDelete(id);
  return { id };
};

export const getOperatorStats = async (operatorEmail: string) => {
  const [batchStats, revenue] = await Promise.all([
    Batch.aggregate([
      { $match: { operatorEmail } },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
          totalKgSold: { $sum: { $subtract: ["$totalKg", "$availableKg"] } },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { operatorEmail, status: "valid" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    totalBatches: batchStats[0]?.totalBatches ?? 0,
    openBatches: batchStats[0]?.openBatches ?? 0,
    totalKgSold: Math.max(0, batchStats[0]?.totalKgSold ?? 0),
    totalRevenue: revenue[0]?.totalRevenue ?? 0,
  };
};

const transitions: Record<BatchStatusInput["status"], "open" | "dispatched"> = {
  dispatched: "open",
  delivered: "dispatched",
  cancelled: "open",
};

const cascadeOrderStatus = async (batchId: IBatch["_id"], status: BatchStatusInput["status"]) => {
  if (status === "dispatched") {
    await Order.updateMany(
      { batchId, status: "confirmed" },
      { $set: { status: "dispatched" } },
    );
  } else if (status === "delivered") {
    await Order.updateMany(
      { batchId, status: "dispatched" },
      { $set: { status: "delivered" } },
    );
  } else {
    await Order.updateMany(
      { batchId, status: "confirmed" },
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
    );
    await Order.updateMany(
      { batchId, status: "pending" },
      { $set: { status: "cancelled" } },
    );
  }
};

export const changeBatchStatus = async (
  id: string,
  input: BatchStatusInput,
  operatorEmail: string,
): Promise<IBatch> => {
  const requiredFrom = transitions[input.status];
  const batch = await Batch.findOneAndUpdate(
    { _id: id, operatorEmail, status: requiredFrom },
    { status: input.status },
    { new: true },
  ).lean();

  if (!batch) {
    const existing = await Batch.findById(id).lean();
    if (!existing) throw new HttpError(404, "Batch not found");
    if (existing.operatorEmail !== operatorEmail) {
      throw new HttpError(403, "You can only manage your own batches");
    }
    throw new HttpError(
      409,
      `Cannot move a ${existing.status} batch to ${input.status}`,
    );
  }

  await cascadeOrderStatus(batch._id, input.status);
  return batch;
};
