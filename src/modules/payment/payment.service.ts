import { randomUUID } from "node:crypto";

import axios from "axios";

import { env } from "../../config/env.js";
import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";
import { User } from "../user/user.model.js";
import { HttpError } from "../../lib/http-error.js";
import { Payment, type IPayment } from "./payment.model.js";
import type {
  CallbackInput,
  ListPaymentsQuery,
} from "./payment.validation.js";

type GatewayInitResponse = {
  status?: string;
  failedreason?: string;
  sessionkey?: string;
  // SSLCommerz returns the checkout page as "GatewayPageURL" (capitalised).
  GatewayPageURL?: string;
  gatewaypageurl?: string;
};

type GatewayValidationResponse = {
  status?: string;
  tran_id?: string;
  card_type?: string;
  amount?: string | number;
  currency?: string;
  store_id?: string;
} & Record<string, unknown>;

type CallbackResult = {
  payment: IPayment;
  order: unknown;
  alreadyProcessed: boolean;
  refundPending?: boolean;
};

const finalStatuses: IPayment["status"][] = [
  "valid",
  "failed",
  "cancelled",
  "refund_pending",
  "refunded",
];

const logGatewayError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("SSLCommerz error", {
      status: error.response?.status,
      message: error.message,
    });
    return;
  }
  console.error("SSLCommerz error", error);
};

export const initPayment = async (
  orderId: string,
  userEmail: string,
) => {
  const order = await Order.findOne({ _id: orderId, buyerEmail: userEmail }).lean();
  if (!order) throw new HttpError(404, "Order not found");
  if (
    order.status !== "pending" ||
    (order.paymentStatus !== "unpaid" && order.paymentStatus !== "pending")
  ) {
    throw new HttpError(409, "Order is not awaiting payment");
  }

  const activePayment = await Payment.exists({
    orderId: order._id,
    status: { $in: ["pending", "processing", "valid", "refund_pending"] },
  });
  if (activePayment) {
    throw new HttpError(409, "A payment is already in progress for this order");
  }

  const user = await User.findOne({ email: userEmail }).lean();
  const tranId =
    order.tranId ??
    `KH-${order._id.toString()}-${randomUUID().slice(0, 8).toUpperCase()}`;

  const payment = await Payment.create({
    orderId: order._id,
    batchId: order.batchId,
    buyerEmail: userEmail,
    ...(order.operatorEmail ? { operatorEmail: order.operatorEmail } : {}),
    ...(order.cropName ? { cropName: order.cropName } : {}),
    tranId,
    amount: order.totalAmount,
    currency: "BDT",
    status: "pending",
  });

  const payload = new URLSearchParams({
    store_id: env.sslcommerzStoreId,
    store_passwd: env.sslcommerzStorePassword,
    total_amount: order.totalAmount.toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${env.serverUrl}/api/payments/success`,
    fail_url: `${env.serverUrl}/api/payments/fail`,
    cancel_url: `${env.serverUrl}/api/payments/cancel`,
    ipn_url: `${env.serverUrl}/api/payments/ipn`,
    cus_name: user?.name ?? "KrishiHaat Buyer",
    cus_email: userEmail,
    cus_phone: user?.phone || "01700000000",
    cus_add1: user?.address || "N/A",
    cus_city: user?.district || "Dhaka",
    cus_country: "Bangladesh",
    shipping_method: "NO",
    product_name: "KrishiHaat harvest pre-order",
    product_category: "food",
    product_profile: "general",
    num_of_item: "1",
    value_a: order._id.toString(),
    value_b: userEmail,
  });

  try {
    const { data } = await axios.post<GatewayInitResponse>(
      `${env.sslcommerzBaseUrl}/gwprocess/v4/api.php`,
      payload.toString(),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout: 15_000,
      },
    );

    const gatewayUrl = data.GatewayPageURL ?? data.gatewaypageurl;
    if (data.status !== "SUCCESS" || !gatewayUrl) {
      throw new Error(
        `Gateway rejected the session${data.failedreason ? `: ${data.failedreason}` : ""}`,
      );
    }

    await Payment.findByIdAndUpdate(payment._id, {
      $set: {
        sessionKey: data.sessionkey,
        gatewayResponse: { status: data.status },
      },
    });

    return { gatewayUrl, tranId, paymentId: payment._id };
  } catch (error) {
    logGatewayError(error);
    await Payment.findByIdAndUpdate(payment._id, { $set: { status: "failed" } });
    throw new HttpError(502, "Payment gateway is unavailable right now");
  }
};

const validateWithGateway = async (valId: string) => {
  try {
    const { data } = await axios.get<GatewayValidationResponse>(
      `${env.sslcommerzBaseUrl}/validator/api/validationserverAPI.php`,
      {
        params: {
          val_id: valId,
          store_id: env.sslcommerzStoreId,
          store_passwd: env.sslcommerzStorePassword,
          v: 1,
          format: "json",
        },
        timeout: 15_000,
      },
    );
    return data;
  } catch (error) {
    logGatewayError(error);
    throw new HttpError(502, "Payment verification is unavailable right now");
  }
};

const markFailed = async (
  payment: IPayment,
  body: CallbackInput,
  status: "failed" | "cancelled",
  reason: string,
): Promise<CallbackResult> => {
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "processing" },
    {
      $set: {
        status,
        valId: body.val_id,
        gatewayResponse: { reason, callback: body },
      },
    },
    { new: true },
  ).lean();

  await Order.updateOne(
    { _id: payment.orderId, status: "pending" },
    { $set: { status: "failed" } },
  );

  return {
    payment: updated as IPayment,
    order: await Order.findById(payment.orderId).lean(),
    alreadyProcessed: false,
  };
};

export const handlePaymentCallback = async (
  body: CallbackInput,
  channel: "success" | "fail" | "cancel" | "ipn",
): Promise<CallbackResult> => {
  const existing = await Payment.findOne({ tranId: body.tran_id }).lean();
  if (!existing) throw new HttpError(404, "Payment not found");

  if (finalStatuses.includes(existing.status) || existing.status === "processing") {
    return {
      payment: existing,
      order: await Order.findById(existing.orderId).lean(),
      alreadyProcessed: true,
    };
  }

  const locked = await Payment.findOneAndUpdate(
    { _id: existing._id, status: "pending" },
    { $set: { status: "processing" } },
    { new: true },
  ).lean();
  if (!locked) {
    const current = await Payment.findById(existing._id).lean();
    return {
      payment: current as IPayment,
      order: await Order.findById(existing.orderId).lean(),
      alreadyProcessed: true,
    };
  }

  try {
    const gatewayReportedFailure =
      channel === "fail" ||
      channel === "cancel" ||
      (channel === "ipn" &&
        Boolean(body.status) &&
        !["VALID", "VALIDATED"].includes(body.status!.toUpperCase()));

    if (gatewayReportedFailure) {
      return markFailed(
        locked as IPayment,
        body,
        channel === "cancel" ? "cancelled" : "failed",
        "Gateway reported failure",
      );
    }

    if (!body.val_id) {
      return markFailed(
        locked as IPayment,
        body,
        "failed",
        "Missing validation id",
      );
    }

    const validation = await validateWithGateway(body.val_id);
    const gatewayAmount = Number(validation.amount ?? body.amount ?? locked.amount);
    const isValid =
      (validation.status === "VALID" || validation.status === "VALIDATED") &&
      (!validation.tran_id || validation.tran_id === locked.tranId) &&
      Math.abs(gatewayAmount - locked.amount) < 0.01 &&
      (!validation.currency || validation.currency === "BDT") &&
      (!validation.store_id || validation.store_id === env.sslcommerzStoreId);

    if (!isValid) {
      return markFailed(
        locked as IPayment,
        body,
        "failed",
        "Gateway validation mismatch",
      );
    }

    const order = await Order.findById(locked.orderId);
    if (!order) throw new HttpError(404, "Order not found");

    if (order.paymentStatus === "paid") {
      const paid = await Payment.findByIdAndUpdate(
        locked._id,
        {
          $set: {
            status: "valid",
            valId: body.val_id,
            paidAt: new Date(),
            gatewayResponse: validation, ...(validation.card_type ? { cardType: validation.card_type } : {}),
          },
        },
        { new: true },
      ).lean();
      return {
        payment: paid as IPayment,
        order,
        alreadyProcessed: true,
      };
    }

    // The only place stock moves: atomic, guarded by the query filter.
    const updatedBatch = await Batch.findOneAndUpdate(
      {
        _id: order.batchId,
        status: "open",
        availableKg: { $gte: order.quantityKg },
      },
      { $inc: { availableKg: -order.quantityKg } },
      { new: true },
    ).lean();

    if (!updatedBatch) {
      await Order.findByIdAndUpdate(order._id, {
        $set: { status: "cancelled", paymentStatus: "refund_pending" },
      });
      const refund = await Payment.findByIdAndUpdate(
        locked._id,
        {
          $set: {
            status: "refund_pending",
            valId: body.val_id,
            paidAt: new Date(),
            gatewayResponse: validation, ...(validation.card_type ? { cardType: validation.card_type } : {}),
          },
        },
        { new: true },
      ).lean();
      return {
        payment: refund as IPayment,
        order: await Order.findById(order._id).lean(),
        alreadyProcessed: false,
        refundPending: true,
      };
    }

    const confirmedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: { $in: ["unpaid", "pending"] },
      },
      {
        $set: {
          status: "confirmed",
          paymentStatus: "paid",
          paymentId: locked._id,
        },
      },
      { new: true },
    ).lean();

    const paid = await Payment.findByIdAndUpdate(
      locked._id,
      {
        $set: {
          status: "valid",
          valId: body.val_id,
          paidAt: new Date(),
          gatewayResponse: validation, ...(validation.card_type ? { cardType: validation.card_type } : {}),
        },
      },
      { new: true },
    ).lean();

    return {
      payment: paid as IPayment,
      order: confirmedOrder ?? (await Order.findById(order._id).lean()),
      alreadyProcessed: false,
    };
  } catch (error) {
    await Payment.findByIdAndUpdate(locked._id, { $set: { status: "pending" } });
    throw error;
  }
};

export const listMyPayments = async (userEmail: string) => {
  const orders = await Order.find({ buyerEmail: userEmail }).select("_id").lean();
  const orderIds = orders.map((order) => order._id);

  return Payment.find({ orderId: { $in: orderIds } })
    .populate({
      path: "orderId",
      select: "cropName batchTitle quantityKg totalAmount status paymentStatus harvestDate image",
    })
    .sort({ createdAt: -1 })
    .lean();
};

/** Admin view: no gateway secrets/responses are exposed. */
const adminPaymentFields =
  "_id orderId batchId buyerEmail operatorEmail cropName cardType tranId valId amount currency status paidAt createdAt updatedAt";

export const listAllPayments = async (query: ListPaymentsQuery) => {
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Payment.find(filter)
      .select(adminPaymentFields)
      .populate({
        path: "orderId",
        select: "buyerEmail buyerName quantityKg totalAmount status paymentStatus batchId tranId",
        populate: {
          path: "batchId",
          select: "code district cropId",
          populate: { path: "cropId", select: "name nameBn" },
        },
      })
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Payment.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
};
