import { test } from "node:test";
import assert from "node:assert/strict";

process.env.DB_HOST ??= "127.0.0.1";
process.env.DB_USER ??= "test";
process.env.DB_PASSWORD ??= "";
process.env.AUTH_SECRET ??= "test-secret-with-more-than-thirty-two-characters";
process.env.ADMIN_EMAIL ??= "admin@example.com";

test("order status transitions only allow the expected lifecycle", () => {
  const { statusTransitions } = require("../services/order.service") as typeof import("../services/order.service");
  assert.deepEqual(statusTransitions.pending_payment, ["confirmed", "cancelled"]);
  assert.deepEqual(statusTransitions.confirmed, ["preparing", "cancelled"]);
  assert.deepEqual(statusTransitions.preparing, ["ready", "cancelled"]);
  assert.deepEqual(statusTransitions.ready, ["completed"]);
  assert.deepEqual(statusTransitions.completed, []);
  assert.deepEqual(statusTransitions.cancelled, []);
  assert.equal(statusTransitions.completed.length, 0);
});

test("tracking token derivation is stable for idempotent retry and scoped by guest", () => {
  const { trackingTokenForCheckout, sha256 } = require("../utils/crypto") as typeof import("../utils/crypto");
  const token = trackingTokenForCheckout("guest-1", "client-key-1234567890");
  assert.equal(token, trackingTokenForCheckout("guest-1", "client-key-1234567890"));
  assert.notEqual(token, trackingTokenForCheckout("guest-2", "client-key-1234567890"));
  assert.equal(sha256(token).length, 64);
  assert.ok(token.length >= 40);
});
