import { model, models, Schema, type Model, type Types } from "mongoose";

export type UserRole = "user" | "operator" | "admin";

export interface IAuthUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IAuthUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    image: { type: String },
    role: {
      type: String,
      enum: ["user", "operator", "admin"],
      default: "user",
    },
    phone: { type: String },
    district: { type: String },
    address: { type: String },
    farmName: { type: String },
    isVerified: { type: Boolean, default: false },
  },
  {
    // BetterAuth owns this collection and writes fields like emailVerified.
    collection: "user",
    strict: false,
    timestamps: true,
  },
);

export const User =
  (models.User as Model<IAuthUser>) || model<IAuthUser>("User", userSchema);
