import { query, withTransaction } from "../config/database";
import { sha256, trackingTokenForCheckout } from "../utils/crypto";
import { badRequest, conflict, notFound, unauthorized } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";
import type { PoolConnection } from "mysql2/promise";

export const statusTransitions: Record<string, string[]> = {
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: []
};

interface OrderRow extends RowDataPacket {
  id: number;
  tracking_token_hash: string;
  status: string;
  payment_status: string;
  payment_method: string;
  total_amount: number;
  guest_session_id?: string;
}

export async function checkout(guestId: string, input: { customerName?: string; notes?: string; paymentMethod: "transfer" | "cash"; idempotencyKey: string }) {
  const trackingToken = trackingTokenForCheckout(guestId, input.idempotencyKey);
  const trackingHash = sha256(trackingToken);
  const order = await withTransaction(async (connection) => {
    const [sessions] = await connection.execute<(RowDataPacket & { id: string })[]>(
      "SELECT id FROM guest_sessions WHERE id = ? AND expires_at > CURRENT_TIMESTAMP FOR UPDATE",
      [guestId]
    );
    if (!sessions[0]) throw unauthorized("Guest session expired or invalid");
    const [prior] = await connection.execute<OrderRow[]>(
      "SELECT id, tracking_token_hash, status, payment_status, total_amount FROM orders WHERE guest_session_id = ? AND idempotency_key = ? LIMIT 1 FOR UPDATE",
      [guestId, input.idempotencyKey]
    );
    if (prior[0]) return { row: prior[0] };

    const [carts] = await connection.execute<(RowDataPacket & { id: number })[]>(
      "SELECT id FROM carts WHERE guest_session_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1 FOR UPDATE",
      [guestId]
    );
    if (!carts[0]) throw conflict("Cart is no longer active", "CART_CLOSED");
    const [items] = await connection.execute<(RowDataPacket & { id: number; menu_id: number; quantity: number; name: string; price: number; is_available: number })[]>(
      "SELECT ci.id, ci.menu_id, ci.quantity, m.name, m.price, m.is_available FROM cart_items ci JOIN menu m ON m.id = ci.menu_id WHERE ci.cart_id = ? FOR UPDATE",
      [carts[0].id]
    );
    if (!items.length) throw badRequest("Cannot checkout an empty cart");
    if (items.some((item) => !item.is_available)) throw conflict("One or more menu items are unavailable", "MENU_UNAVAILABLE");
    const total = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
    const [insert] = await connection.execute(
      "INSERT INTO orders (guest_session_id, status, payment_status, customer_name, notes, total_amount, payment_method, idempotency_key, tracking_token_hash) VALUES (?, ?, 'unpaid', ?, ?, ?, ?, ?, ?)",
      [guestId, input.paymentMethod === "cash" ? "confirmed" : "pending_payment", input.customerName ?? null, input.notes ?? null, total, input.paymentMethod, input.idempotencyKey, trackingHash]
    );
    const orderId = Number((insert as { insertId: number }).insertId);
    for (const item of items) {
      await connection.execute(
        "INSERT INTO order_items (order_id, menu_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)",
        [orderId, item.menu_id, item.name, item.price, item.quantity]
      );
    }
    await connection.execute("INSERT INTO payments (order_id, method, status) VALUES (?, ?, 'unpaid')", [orderId, input.paymentMethod]);
    await addStatusHistory(connection, orderId, input.paymentMethod === "cash" ? "confirmed" : "pending_payment", null);
    await connection.execute("UPDATE carts SET status = 'checked_out' WHERE id = ?", [carts[0].id]);
    await connection.execute("DELETE FROM cart_items WHERE cart_id = ?", [carts[0].id]);
    const [created] = await connection.execute<OrderRow[]>(
      "SELECT id, tracking_token_hash, status, payment_status, total_amount FROM orders WHERE id = ?",
      [orderId]
    );
    return { row: created[0] };
  });
  if (sha256(trackingToken) !== order.row.tracking_token_hash) {
    throw new Error("Stored tracking token hash does not match the derived token");
  }
  const response = {
    id: order.row.id,
    status: order.row.status,
    paymentStatus: order.row.payment_status,
    total: Number(order.row.total_amount),
    trackingToken
  };
  return response;
}

export async function addStatusHistory(connection: PoolConnection, orderId: number, status: string, changedBy: string | null, note?: string) {
  await connection.execute(
    "INSERT INTO order_status_history (order_id, status, changed_by, note) VALUES (?, ?, ?, ?)",
    [orderId, status, changedBy, note ?? null]
  );
}

export async function getTrackedOrder(token: string) {
  const rows = await query<(OrderRow & { customer_name: string | null; notes: string | null; created_at: Date })[]>(
    "SELECT id, status, payment_status, payment_method, total_amount, customer_name, notes, created_at FROM orders WHERE tracking_token_hash = ? LIMIT 1",
    [sha256(token)]
  );
  if (!rows[0]) throw notFound("Order not found");
  const [items, history, payments] = await Promise.all([
    query<(RowDataPacket & { product_name: string; unit_price: number; quantity: number })[]>(
      "SELECT product_name, unit_price, quantity FROM order_items WHERE order_id = ?",
      [rows[0].id]
    ),
    query<(RowDataPacket & { status: string; note: string | null; created_at: Date })[]>(
      "SELECT status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY id",
      [rows[0].id]
    ),
    query<(RowDataPacket & { method: string; status: string; rejection_reason: string | null })[]>(
      "SELECT method, status, rejection_reason FROM payments WHERE order_id = ? LIMIT 1",
      [rows[0].id]
    )
  ]);
  const payment = payments[0];
  return {
    id: rows[0].id,
    status: rows[0].status,
    paymentStatus: rows[0].payment_status,
    paymentMethod: rows[0].payment_method,
    payment: payment ? { method: payment.method, status: payment.status, rejectionReason: payment.rejection_reason } : null,
    total: Number(rows[0].total_amount),
    customerName: rows[0].customer_name,
    notes: rows[0].notes,
    createdAt: rows[0].created_at,
    items,
    history
  };
}

export async function changeOrderStatus(orderId: number, nextStatus: string, changedBy: string, note?: string) {
  await withTransaction(async (connection) => {
    const [orders] = await connection.execute<OrderRow[]>(
      "SELECT id, status, payment_status, payment_method, total_amount FROM orders WHERE id = ? FOR UPDATE",
      [orderId]
    );
    const current = orders[0];
    if (!current) throw notFound("Order not found");
    if (!statusTransitions[current.status]?.includes(nextStatus)) throw conflict(`Invalid order status transition: ${current.status} -> ${nextStatus}`, "INVALID_STATUS_TRANSITION");
    if (nextStatus === "confirmed" && current.payment_status !== "verified" && current.payment_method !== "cash") {
      throw conflict("Payment must be verified before confirming this order");
    }
    if (nextStatus === "completed" && current.payment_status !== "verified") {
      throw conflict("Payment must be verified before completing this order");
    }
    await connection.execute("UPDATE orders SET status = ? WHERE id = ?", [nextStatus, orderId]);
    await addStatusHistory(connection, orderId, nextStatus, changedBy, note);
  });
}
