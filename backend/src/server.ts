import { app } from "./app";
import { pool, verifyDatabaseSchema } from "./config/database";
import { env } from "./config/env";

async function start() {
  await pool.query("SELECT 1");
  await verifyDatabaseSchema();
  const server = app.listen(env.PORT, () => {
    console.log(`Oorder API listening on ${env.BASE_URL}`);
  });
  const shutdown = (signal: string) => {
    console.log(`${signal} received; closing server`);
    server.close((error) => {
      if (error) {
        console.error("HTTP server shutdown failed", error);
        process.exitCode = 1;
      }
      void pool.end();
    });
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch(async (error: unknown) => {
  console.error("Oorder API startup failed", error);
  await pool.end();
  process.exitCode = 1;
});
