import type { NextFunction, Request, Response } from "express";

import { verifyBearerToken } from "../config/jwt.js";
import { User } from "../modules/user/user.model.js";
import { HttpError } from "../utils/httpError.js";

export const verifyToken = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "Unauthorized: missing or invalid token");
    }

    const token = header.slice(7).trim();
    const claims = await verifyBearerToken(token).catch(() => {
      throw new HttpError(401, "Unauthorized: invalid or expired token");
    });

    // Always read the current role/verification state from the DB.
    const user = await User.findOne({ email: claims.email }).lean();
    if (!user) throw new HttpError(401, "Unauthorized: user not found");

    req.user = {
      id: String(user._id),
      email: user.email,
      role: user.role ?? "user",
      isVerified: user.isVerified ?? false,
    };

    next();
  } catch (error) {
    next(error);
  }
};

const requireRole =
  (role: "user" | "operator" | "admin") =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (req.user?.role !== role) {
      return next(new HttpError(403, `Forbidden: ${role} role required`));
    }
    return next();
  };

export const verifyUser = requireRole("user");
export const verifyOperator = requireRole("operator");
export const verifyAdmin = requireRole("admin");

/** Batch create/update/delete/status only: operator must be verified. */
export const verifyVerifiedOperator = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (req.user?.role !== "operator") {
    return next(new HttpError(403, "Forbidden: operator role required"));
  }
  if (!req.user.isVerified) {
    return next(
      new HttpError(403, "Forbidden: operator account is not verified yet"),
    );
  }
  return next();
};
