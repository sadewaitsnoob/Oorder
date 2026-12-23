import { betterAuth } from "better-auth";
import { pool } from "../config/database";
import { env, trustedOrigins } from "../config/env";

async function main() {
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD to a unique password of at least 12 characters.");
  }
  const bootstrapAuth = betterAuth({
    database: pool,
    baseURL: env.BASE_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins,
    emailAndPassword: { enabled: true, disableSignUp: false },
    user: {
      additionalFields: {
        role: { type: "string", required: false, input: false, defaultValue: "user" }
      }
    }
  });
  const result = await bootstrapAuth.api.signUpEmail({
    body: { name: "Oorder Admin", email: env.ADMIN_EMAIL, password }
  });
  if (!result.user?.id) throw new Error("Better Auth did not return the new admin user.");
  await pool.execute("UPDATE `user` SET role = 'admin' WHERE id = ?", [result.user.id]);
  console.log(`Administrator account created for ${env.ADMIN_EMAIL}. Remove BOOTSTRAP_ADMIN_PASSWORD from the environment.`);
}

main()
  .then(async () => {
    await pool.end();
  })
  .catch(async (error: unknown) => {
    console.error("Admin bootstrap failed", error);
    await pool.end();
    process.exitCode = 1;
  });
