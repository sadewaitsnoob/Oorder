import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";
import { env } from "../config/env";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Request validation failed", details: error.issues } });
    return;
  }
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ success: false, error: { code: error.code, message: error.message } });
    return;
  }
  if (error?.code === "LIMIT_FILE_SIZE") {
    response.status(413).json({ success: false, error: { code: "FILE_TOO_LARGE", message: "Payment proof exceeds the upload size limit" } });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({ success: false, error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } });
    return;
  }
  console.error("Unhandled request error", error);
  response.status(500).json({
    success: false,
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred", ...(env.NODE_ENV === "development" ? { details: String(error) } : {}) }
  });
};
