import type { RequestHandler } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../config/auth";
import { forbidden, unauthorized } from "../utils/errors";

export const authenticateAdmin: RequestHandler = async (request, _response, next) => {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session) throw unauthorized();
    if (session.user.role !== "admin") {
      throw forbidden("Administrator access required");
    }
    request.admin = { user: { ...session.user, role: session.user.role ?? undefined }, session: session.session };
    next();
  } catch (error) {
    next(error);
  }
};
