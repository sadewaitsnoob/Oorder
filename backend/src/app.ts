import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth";
import { frontendOrigins } from "./config/env";
import customerRoutes from "./routes/customer.routes";
import adminRoutes from "./routes/admin.routes";
import analyticsRoutes from "./routes/analytics.routes";
import settingsRoutes from "./routes/settings.routes";
import { errorHandler } from "./middlewares/error-handler";
import { forbidden, notFound } from "./utils/errors";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || frontendOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(forbidden("Origin is not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Guest-Token"]
}));
const authHandler = toNodeHandler(auth);
app.use("/api/auth/sign-in/email", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false }));
app.all("/api/auth", authHandler);
app.all("/api/auth/*", authHandler);

app.use(express.json({ limit: "2mb" }));
app.get("/health", (_request, response) => response.json({ success: true, data: { status: "ok" } }));
app.use("/api/analytics", analyticsRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", customerRoutes);
app.use((_request, _response, next) => next(notFound("Endpoint not found")));
app.use(errorHandler);
