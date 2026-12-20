import { randomUUID } from "node:crypto";

import { Batch } from "../batch/batch.model.js";
import { User } from "../user/user.model.js";
import { HttpError } from "../../lib/http-error.js";
import { Order, type IOrder } from "./order.model.js";
import type { CreateOrderInput, ListOrdersQuery } from "./order.validation.js";

const orderPopulate = {
  path: "batchId",
  populate: { path: "cropId", select: "name nameBn image" },
};

const paginate = async (
  filter: Record<string, unknown>,
  query: ListOrdersQuery,
) => {
  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate(orderPopulate)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
};

export const createOrder = async (
  input: CreateOrderInput,
  userEmail: string,
): Promise<IOrder> => {
  const batch = await Batch.findById(input.batchId).lean();
  if (!batch) throw new HttpError(404, "Batch not found");
  if (batch.status !== "open") throw new HttpError(409, "Batch is not open");
  if (batch.harvestDate && new Date(batch.harvestDate).getTime() < Date.now()) {
    throw new HttpError(409, "Harvest date has passed; ordering is closed");
  }
  const minOrderKg = batch.minOrderKg ?? 1;
  if (input.quantityKg < minOrderKg) {
    throw new HttpError(400, `Minimum order is ${minOrderKg} kg`);
  }
  if (batch.availableKg < input.quantityKg) {
    throw new HttpError(409, "Not enough stock available");
  }

  const user = await User.findOne({ email: userEmail }).lean();
  const pricePerKg = batch.pricePerKg;
  const deliveryCharge = batch.deliveryCharge ?? 0;
  // Server owns pricing; the client never sends an amount.
  const totalAmount =
    Math.round((input.quantityKg * pricePerKg + deliveryCharge) * 100) / 100;

  return Order.create({
    batchId: batch._id,
    batchTitle: batch.title ?? batch.cropName,
    cropName: batch.cropName,
    ...(batch.image ? { image: batch.image } : {}),
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    ...(batch.farmName ? { farmName: batch.farmName } : {}),
    buyerEmail: userEmail,
    ...(user?.name ? { buyerName: user.name } : {}),
    ...(input.phone !== undefined ? { buyerPhone: input.phone } : {}),
    ...(input.deliveryDistrict !== undefined
      ? { deliveryDistrict: input.deliveryDistrict }
      : {}),
    tranId: `KH-${randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`,
    quantityKg: input.quantityKg,
    pricePerKg,
    deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    ...stripFields(input),
  });
};

const stripFields = (input: CreateOrderInput) => ({
  ...(input.deliveryAddress !== undefined
    ? { deliveryAddress: input.deliveryAddress }
    : {}),
  ...(input.note !== undefined ? { note: input.note } : {}),
});

export const listMyOrders = async (
  userEmail: string,
  query: ListOrdersQuery,
) => {
  const filter: Record<string, unknown> = { buyerEmail: userEmail };
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  return paginate(filter, query);
};

export const getMyOrderById = async (
  id: string,
  userEmail: string,
): Promise<IOrder> => {
  const order = await Order.findOne({ _id: id, buyerEmail: userEmail })
    .populate(orderPopulate)
    .lean();
  if (!order) throw new HttpError(404, "Order not found");
  return order as unknown as IOrder;
};

export const getMyStats = async (userEmail: string) => {
  const [totals, paid] = await Promise.all([
    Order.aggregate([
      { $match: { buyerEmail: userEmail } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          activeOrders: {
            $sum: {
              $cond: [
                { $in: ["$status", ["confirmed", "dispatched"]] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: { buyerEmail: userEmail, paymentStatus: "paid" } },
      {
        $group: {
          _id: null,
          totalKgPurchased: { $sum: "$quantityKg" },
          totalSpent: { $sum: "$totalAmount" },
        },
      },
    ]),
  ]);

  return {
    totalOrders: totals[0]?.totalOrders ?? 0,
    activeOrders: totals[0]?.activeOrders ?? 0,
    totalKgPurchased: paid[0]?.totalKgPurchased ?? 0,
    totalSpent: paid[0]?.totalSpent ?? 0,
  };
};

const assertBatchOwner = async (batchId: string, operatorEmail: string) => {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) throw new HttpError(404, "Batch not found");
  if (batch.operatorEmail !== operatorEmail) {
    throw new HttpError(403, "You can only view orders for your own batches");
  }
};

export const listBatchOrders = async (
  batchId: string,
  operatorEmail: string,
  query: ListOrdersQuery,
) => {
  await assertBatchOwner(batchId, operatorEmail);
  const filter: Record<string, unknown> = { batchId };
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  return paginate(filter, query);
};
