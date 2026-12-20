import { HttpError } from "../../lib/http-error.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";
import { User, type IAuthUser } from "./user.model.js";
import type { ListUsersQuery } from "./user.validation.js";

/** Only public-safe fields; BetterAuth's hashes/tokens never leave the server. */
const safeFields =
  "_id name email image role phone district address farmName isVerified createdAt updatedAt";

export type SafeUser = Pick<
  IAuthUser,
  | "_id"
  | "name"
  | "email"
  | "role"
  | "isVerified"
  | "createdAt"
  | "updatedAt"
> & {
  image?: string;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
};

export const listUsers = async (
  query: ListUsersQuery,
): Promise<{
  items: SafeUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> => {
  const filter: Record<string, unknown> = {};
  if (query.role) filter.role = query.role;
  if (query.isVerified !== undefined) filter.isVerified = query.isVerified;

  const [items, total] = await Promise.all([
    User.find(filter)
      .select(safeFields)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  return {
    items: items as SafeUser[],
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
};

export const getAdminStats = async () => {
  const [totalUsers, totalOperators, pendingOperators, totalBatches, revenue] =
    await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: "operator" }),
      User.countDocuments({ role: "operator", isVerified: { $ne: true } }),
      Batch.countDocuments({}),
      Payment.aggregate([
        { $match: { status: "valid" } },
        { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
      ]),
    ]);

  const revenueByCategory = await Payment.aggregate([
    { $match: { status: "valid" } },
    {
      $lookup: {
        from: "batches",
        localField: "batchId",
        foreignField: "_id",
        as: "batch",
      },
    },
    { $unwind: { path: "$batch", preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: { $ifNull: ["$batch.category", "Uncategorised"] },
        revenue: { $sum: "$amount" },
        payments: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
  ]);

  return {
    totalUsers,
    totalOperators,
    pendingOperators,
    totalBatches,
    totalRevenue: revenue[0]?.totalRevenue ?? 0,
    revenueByCategory: revenueByCategory.map((row) => ({
      category: String(row._id),
      revenue: row.revenue,
      payments: row.payments,
    })),
  };
};

export const setVerified = async (
  id: string,
  isVerified: boolean,
): Promise<SafeUser> => {
  const user = await User.findByIdAndUpdate(
    id,
    { $set: { isVerified } },
    { new: true, runValidators: true },
  )
    .select(safeFields)
    .lean();
  if (!user) throw new HttpError(404, "User not found");
  return user as SafeUser;
};
