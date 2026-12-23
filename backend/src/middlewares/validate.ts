import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { badRequest } from "../utils/errors";

export const validate = (target: "body" | "query" | "params", schema: ZodType): RequestHandler =>
  (request, response, next) => {
    const result = schema.safeParse(request[target]);
    if (!result.success) {
      next(badRequest("Request validation failed", "VALIDATION_ERROR"));
      return;
    }
    if (target === "query") request.validatedQuery = result.data;
    else request[target] = result.data;
    next();
  };
