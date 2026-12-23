import type { NextFunction, Request, Response } from "express";

import { HttpError } from "../lib/http-error.js";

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

  // HttpError messages are curated and safe to show; never leak internals.
  const message =
    err instanceof HttpError && err instanceof Error
      ? err.message
      : statusCode < 500 && err instanceof Error
        ? err.message
        : "Something went wrong";

  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({ success: false, message });
};
