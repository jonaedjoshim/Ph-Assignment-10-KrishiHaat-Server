import mongoose, { Schema } from "mongoose";
import type { Model, Types } from "mongoose";

export type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

export interface IBatch {
  _id: Types.ObjectId;
  cropId: Types.ObjectId;
  operatorEmail: string;
  operatorName?: string;
  code: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  harvestDate: Date;
  district: string;
  location?: string;
  image?: string;
  description?: string;
  status: BatchStatus;
  createdAt: Date;
  updatedAt: Date;
}

const batchSchema = new Schema<IBatch>(
  {
    cropId: {
      type: Schema.Types.ObjectId,
      ref: "Crop",
      required: true,
      index: true,
    },
    operatorEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    operatorName: { type: String, trim: true },
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    totalKg: { type: Number, required: true, min: 0.5 },
    availableKg: { type: Number, required: true, min: 0 },
    pricePerKg: { type: Number, required: true, min: 1 },
    harvestDate: { type: Date, required: true },
    district: { type: String, required: true, trim: true },
    location: { type: String, trim: true },
    image: { type: String, trim: true },
    description: { type: String, trim: true },
    status: {
      type: String,
      enum: ["open", "dispatched", "delivered", "cancelled"],
      default: "open",
    },
  },
  {
    collection: "batches",
    timestamps: true,
  },
);

// Stock invariant for document writes; the atomic decrement in the payment
// service uses the same guard in its query filter.
batchSchema.pre("validate", function () {
  if (this.availableKg > this.totalKg) {
    this.invalidate("availableKg", "availableKg cannot exceed totalKg");
  }
});

batchSchema.index({ status: 1, harvestDate: -1 });
batchSchema.index({ operatorEmail: 1, status: 1 });
batchSchema.index({ cropId: 1, status: 1 });

export const Batch =
  ((mongoose.models as Record<string, Model<IBatch>>).Batch) ||
  mongoose.model<IBatch>("Batch", batchSchema);
