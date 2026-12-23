import { test } from "node:test";
import assert from "node:assert/strict";

test("health endpoint responds without opening database connections", async () => {
  process.env.NODE_ENV = "test";
  process.env.DB_HOST ??= "127.0.0.1";
  process.env.DB_USER ??= "test";
  process.env.DB_PASSWORD ??= "";
  process.env.AUTH_SECRET ??= "test-secret-with-more-than-thirty-two-characters";
  process.env.ADMIN_EMAIL ??= "admin@example.com";
  const { app } = require("../app") as typeof import("../app");
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true, data: { status: "ok" } });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("CORS rejects unconfigured browser origins", async () => {
  process.env.NODE_ENV = "test";
  process.env.DB_HOST ??= "127.0.0.1";
  process.env.DB_USER ??= "test";
  process.env.DB_PASSWORD ??= "";
  process.env.AUTH_SECRET ??= "test-secret-with-more-than-thirty-two-characters";
  process.env.ADMIN_EMAIL ??= "admin@example.com";
  const { app } = require("../app") as typeof import("../app");
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/health`, { headers: { Origin: "https://untrusted.example" } });
    assert.equal(response.status, 403);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
