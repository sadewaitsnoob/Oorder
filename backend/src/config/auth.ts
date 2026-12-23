import { betterAuth } from "better-auth";
import { pool } from "./database";
import { env, trustedOrigins } from "./env";

export const auth = betterAuth({
  database: pool,
  baseURL: env.BASE_URL,
  basePath: "/api/auth",
  secret: env.AUTH_SECRET,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true
  },
  user: {
    additionalFields: {
      role: { type: "string", required: false, input: false, defaultValue: "user" }
    }
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production"
    }
  }
});
