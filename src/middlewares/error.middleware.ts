import type { NextFunction, Request, Response } from "express";

import { HttpError } from "../utils/httpError.js";

export const notFoundMiddleware = (_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

export const errorMiddleware = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  const statusCode = err instanceof HttpError ? err.statusCode : 500;

  // Never leak internal error details to clients.
  const message =
    statusCode < 500 && err instanceof Error
      ? err.message
      : "Something went wrong";

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({ success: false, message });
};
