import { Batch } from "../batch/batch.model.js";
import { User } from "../user/user.model.js";
import { HttpError } from "../../utils/httpError.js";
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
  if (batch.availableKg < input.quantityKg) {
    throw new HttpError(409, "Not enough stock available");
  }

  const user = await User.findOne({ email: userEmail }).lean();
  const unitPrice = batch.pricePerKg;
  // Server owns pricing; the client never sends an amount.
  const totalAmount = Math.round(input.quantityKg * unitPrice * 100) / 100;

  return Order.create({
    batchId: batch._id,
    userEmail,
    ...(user?.name ? { userName: user.name } : {}),
    quantityKg: input.quantityKg,
    unitPrice,
    totalAmount,
    status: "pending",
    paymentStatus: "pending",
    ...stripFields(input),
  });
};

const stripFields = (input: CreateOrderInput) => ({
  ...(input.deliveryAddress !== undefined
    ? { deliveryAddress: input.deliveryAddress }
    : {}),
  ...(input.phone !== undefined ? { phone: input.phone } : {}),
  ...(input.note !== undefined ? { note: input.note } : {}),
});

export const listMyOrders = async (
  userEmail: string,
  query: ListOrdersQuery,
) => {
  const filter: Record<string, unknown> = { userEmail };
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  return paginate(filter, query);
};

export const getMyOrderById = async (
  id: string,
  userEmail: string,
): Promise<IOrder> => {
  const order = await Order.findOne({ _id: id, userEmail })
    .populate(orderPopulate)
    .lean();
  if (!order) throw new HttpError(404, "Order not found");
  return order as unknown as IOrder;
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
