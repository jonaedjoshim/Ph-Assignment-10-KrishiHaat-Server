import mongoose, { Schema } from "mongoose";
import type { Model, Types } from "mongoose";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";
export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "refund_pending"
  | "refunded";

export interface IOrder {
  _id: Types.ObjectId;
  batchId: Types.ObjectId;
  batchTitle?: string;
  cropName?: string;
  image?: string;
  harvestDate?: Date;
  operatorEmail?: string;
  farmName?: string;
  buyerEmail: string;
  buyerName?: string;
  buyerPhone?: string;
  deliveryDistrict?: string;
  tranId: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentId?: Types.ObjectId;
  deliveryAddress?: string;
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
    // Snapshots copied from the batch at order time.
    batchTitle: { type: String, trim: true },
    cropName: { type: String, trim: true },
    image: { type: String, trim: true },
    harvestDate: { type: Date },
    operatorEmail: { type: String, trim: true },
    farmName: { type: String, trim: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true },
    buyerName: { type: String, trim: true },
    buyerPhone: { type: String, trim: true },
    deliveryDistrict: { type: String, trim: true },
    tranId: { type: String, required: true, unique: true, trim: true },
    quantityKg: { type: Number, required: true, min: 1 },
    // Snapshot of batch pricing; total is server-calculated with delivery.
    pricePerKg: { type: Number, required: true, min: 1 },
    deliveryCharge: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"],
      default: "pending",
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "paid", "failed", "refund_pending", "refunded"],
      default: "unpaid",
    },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    deliveryAddress: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  {
    collection: "orders",
    timestamps: true,
  },
);

orderSchema.index({ buyerEmail: 1, createdAt: -1 });
orderSchema.index({ batchId: 1, status: 1 });
orderSchema.index({ paymentStatus: 1 });

export const Order =
  ((mongoose.models as Record<string, Model<IOrder>>).Order) ||
  mongoose.model<IOrder>("Order", orderSchema);
