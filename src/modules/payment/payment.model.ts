import mongoose, { Schema } from "mongoose";
import type { Model, Types } from "mongoose";

export type PaymentStatus =
  | "pending"
  | "processing"
  | "valid"
  | "failed"
  | "cancelled"
  | "refund_pending"
  | "refunded";

export interface IPayment {
  _id: Types.ObjectId;
  orderId: Types.ObjectId;
  batchId?: Types.ObjectId;
  buyerEmail?: string;
  operatorEmail?: string;
  cropName?: string;
  cardType?: string;
  tranId: string;
  valId?: string;
  sessionKey?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gatewayResponse?: unknown;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    batchId: { type: Schema.Types.ObjectId, ref: "Batch", index: true },
    buyerEmail: { type: String, trim: true },
    operatorEmail: { type: String, trim: true },
    cropName: { type: String, trim: true },
    cardType: { type: String, trim: true },
    tranId: { type: String, required: true, unique: true, trim: true },
    valId: { type: String, trim: true },
    sessionKey: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "BDT" },
    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "valid",
        "failed",
        "cancelled",
        "refund_pending",
        "refunded",
      ],
      default: "pending",
    },
    gatewayResponse: { type: Schema.Types.Mixed },
    paidAt: { type: Date },
  },
  {
    collection: "payments",
    timestamps: true,
  },
);

paymentSchema.index({ status: 1, createdAt: -1 });

export const Payment =
  ((mongoose.models as Record<string, Model<IPayment>>).Payment) ||
  mongoose.model<IPayment>("Payment", paymentSchema);
