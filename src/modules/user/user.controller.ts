import type { Request, Response } from "express";

import { HttpError } from "../../lib/http-error.js";
import * as userService from "./user.service.js";
import {
  listUsersQuerySchema,
  userIdSchema,
  verifyUserSchema,
} from "./user.validation.js";

const parseId = (params: Request["params"]) => {
  const result = userIdSchema.safeParse(params);
  if (!result.success) throw new HttpError(400, "Invalid user id");
  return result.data.id;
};

export const listUsers = async (req: Request, res: Response) => {
  const query = listUsersQuerySchema.parse(req.query);
  res.json({ success: true, ...(await userService.listUsers(query)) });
};

export const getAdminStats = async (_req: Request, res: Response) => {
  const stats = await userService.getAdminStats();
  res.json({ success: true, data: stats });
};

export const updateVerification = async (req: Request, res: Response) => {
  const id = parseId(req.params);
  const input = verifyUserSchema.parse(req.body);

  const user = await userService.setVerified(id, input.isVerified);
  res.json({ success: true, data: user });
};
