import mongoose, { Schema } from "mongoose";
import type { Model, Types } from "mongoose";

export type OrderStatus = "pending" | "confirmed" | "cancelled";
export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refund_pending"
  | "refunded";

export interface IOrder {
  _id: Types.ObjectId;
  batchId: Types.ObjectId;
  userEmail: string;
  userName?: string;
  quantityKg: number;
  unitPrice: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentId?: Types.ObjectId;
  deliveryAddress?: string;
  phone?: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    batchId: {
      type: Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
      index: true,
    },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    userName: { type: String, trim: true },
    quantityKg: { type: Number, required: true, min: 0.5 },
    // Snapshot of the batch price and server-calculated total at order time.
    unitPrice: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refund_pending", "refunded"],
      default: "pending",
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    deliveryAddress: { type: String, trim: true },
    phone: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  {
    collection: "orders",
    timestamps: true,
  },
);

orderSchema.index({ userEmail: 1, createdAt: -1 });
orderSchema.index({ batchId: 1, status: 1 });
orderSchema.index({ paymentStatus: 1 });

export const Order =
  ((mongoose.models as Record<string, Model<IOrder>>).Order) ||
  mongoose.model<IOrder>("Order", orderSchema);
