import { model, models, Schema, type Model, type Types } from "mongoose";

export type CropCategory = "vegetable" | "fruit" | "grain" | "herb" | "other";

export interface ICrop {
  _id: Types.ObjectId;
  name: string;
  nameBn?: string;
  category: CropCategory;
  image?: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const cropSchema = new Schema<ICrop>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    nameBn: { type: String, trim: true },
    category: {
      type: String,
      enum: ["vegetable", "fruit", "grain", "herb", "other"],
      default: "vegetable",
    },
    image: { type: String, trim: true },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  {
    collection: "crops",
    timestamps: true,
  },
);

cropSchema.index({ isActive: 1, name: 1 });

export const Crop = (models.Crop as Model<ICrop>) || model<ICrop>("Crop", cropSchema);
