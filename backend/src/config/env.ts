import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  BASE_URL: z.string().url().default("http://localhost:3000"),
  FRONTEND_ORIGINS: z.string().default("http://localhost:5173"),
  TRUSTED_ORIGINS: z.string().default("http://localhost:5173,http://localhost:3000"),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string().default("oorder"),
  DB_CONNECTION_LIMIT: z.coerce.number().int().positive().default(10),
  AUTH_SECRET: z.string().min(32),
  ADMIN_EMAIL: z.string().email(),
  UPLOAD_DIR: z.string().default("uploads/payment-proofs"),
  MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  GUEST_SESSION_HOURS: z.coerce.number().int().positive().default(12)
});

export const env = schema.parse(process.env);
export const frontendOrigins = env.FRONTEND_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean);
export const trustedOrigins = env.TRUSTED_ORIGINS.split(",").map((value) => value.trim()).filter(Boolean);
