import { HttpError } from "../../utils/httpError.js";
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
