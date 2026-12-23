import { pool, query } from "../config/database";
import { newToken, sha256 } from "../utils/crypto";
import { notFound } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

type SqlValue = string | number | boolean | Date | null;
type MenuInput = { name?: string; description?: string | null; price?: number; category?: string; imageUrl?: string | null; isAvailable?: boolean };
type TableInput = { tableNumber?: string; isActive?: boolean; rotateQr?: boolean };

export async function createMenu(input: Required<Pick<MenuInput, "name" | "price" | "category" | "isAvailable">> & MenuInput) {
  const [result] = await pool.execute(
    "INSERT INTO menu (name, description, price, category, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?)",
    [input.name, input.description ?? null, input.price, input.category, input.imageUrl ?? null, input.isAvailable]
  );
  return { id: Number((result as { insertId: number }).insertId) };
}

export async function updateMenu(id: number, input: MenuInput) {
  const fields: Record<string, SqlValue | undefined> = {
    name: input.name,
    description: input.description,
    price: input.price,
    category: input.category,
    image_url: input.imageUrl,
    is_available: input.isAvailable
  };
  const updates = Object.entries(fields).filter((entry): entry is [string, SqlValue] => entry[1] !== undefined);
  const found = await query<(RowDataPacket & { id: number })[]>("SELECT id FROM menu WHERE id = ? LIMIT 1", [id]);
  if (!found[0]) throw notFound("Menu item not found");
  const [result] = await pool.execute(
    `UPDATE menu SET ${updates.map(([column]) => `\`${column}\` = ?`).join(", ")} WHERE id = ?`,
    [...updates.map(([, value]) => value), id]
  );
}

export async function deleteMenu(id: number) {
  const found = await query<(RowDataPacket & { id: number })[]>("SELECT id FROM menu WHERE id = ? LIMIT 1", [id]);
  if (!found[0]) throw notFound("Menu item not found");
  await pool.execute("UPDATE menu SET is_available = 0 WHERE id = ?", [id]);
}

export async function listTables() {
  return query<(RowDataPacket & { id: number; table_number: string; is_active: number; created_at?: Date })[]>(
    "SELECT id, table_number, is_active FROM dining_tables ORDER BY id"
  );
}

export async function createTable(input: { tableNumber: string; isActive: boolean }) {
  const token = newToken();
  const [result] = await pool.execute(
    "INSERT INTO dining_tables (table_number, qr_token, is_active) VALUES (?, ?, ?)",
    [input.tableNumber, sha256(token), input.isActive]
  );
  return { id: Number((result as { insertId: number }).insertId), qrToken: token };
}

export async function updateTable(id: number, input: TableInput) {
  const updates: Array<[string, SqlValue]> = [];
  if (input.tableNumber !== undefined) updates.push(["table_number", input.tableNumber]);
  if (input.isActive !== undefined) updates.push(["is_active", input.isActive]);
  let newQrToken: string | undefined;
  if (input.rotateQr) {
    newQrToken = newToken();
    updates.push(["qr_token", sha256(newQrToken)]);
  }
  if (updates.length === 0) {
    const found = await query<(RowDataPacket & { id: number })[]>("SELECT id FROM dining_tables WHERE id = ? LIMIT 1", [id]);
    if (!found[0]) throw notFound("Dining table not found");
    return { qrToken: undefined };
  }
  const found = await query<(RowDataPacket & { id: number })[]>("SELECT id FROM dining_tables WHERE id = ? LIMIT 1", [id]);
  if (!found[0]) throw notFound("Dining table not found");
  const [result] = await pool.execute(
    `UPDATE dining_tables SET ${updates.map(([column]) => `\`${column}\` = ?`).join(", ")} WHERE id = ?`,
    [...updates.map(([, value]) => value), id]
  );
  return { qrToken: newQrToken };
}

export async function deleteTable(id: number) {
  const found = await query<(RowDataPacket & { id: number })[]>("SELECT id FROM dining_tables WHERE id = ? LIMIT 1", [id]);
  if (!found[0]) throw notFound("Dining table not found");
  await pool.execute("UPDATE dining_tables SET is_active = 0 WHERE id = ?", [id]);
}

export async function dashboardStats() {
  const [orders, revenue, pending, menuCount] = await Promise.all([
    query<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM orders"),
    query<(RowDataPacket & { total: number })[]>("SELECT COALESCE(SUM(total_amount), 0) AS total FROM orders WHERE status = 'completed'"),
    query<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM orders WHERE payment_status IN ('unpaid', 'submitted')"),
    query<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM menu WHERE is_available = 1")
  ]);
  return { totalOrders: orders[0].total, completedRevenue: Number(revenue[0].total), pendingPayments: pending[0].total, availableMenuItems: menuCount[0].total };
}

export async function listOrders(page: number, limit: number) {
  const offset = (page - 1) * limit;
  const [orders, totals] = await Promise.all([
    query<(RowDataPacket & { id: number; status: string; payment_status: string; total_amount: number; customer_name: string | null; notes: string | null; created_at: Date })[]>(
      "SELECT id, status, payment_status, total_amount, customer_name, notes, created_at FROM orders ORDER BY id DESC LIMIT ? OFFSET ?",
      [limit, offset]
    ),
    query<(RowDataPacket & { total: number })[]>("SELECT COUNT(*) AS total FROM orders")
  ]);
  const ids = orders.map((order) => order.id);
  let lineItems: (RowDataPacket & { order_id: number; product_name: string; unit_price: number; quantity: number })[] = [];
  let payments: (RowDataPacket & { id: number; order_id: number; method: string; status: string; rejection_reason: string | null })[] = [];
  if (ids.length) {
    const placeholders = ids.map(() => "?").join(", ");
    [lineItems, payments] = await Promise.all([
      query<(RowDataPacket & { order_id: number; product_name: string; unit_price: number; quantity: number })[]>(
        `SELECT order_id, product_name, unit_price, quantity FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id`,
        ids
      ),
      query<(RowDataPacket & { id: number; order_id: number; method: string; status: string; rejection_reason: string | null })[]>(
        `SELECT id, order_id, method, status, rejection_reason FROM payments WHERE order_id IN (${placeholders}) ORDER BY id`,
        ids
      )
    ]);
  }
  const items = orders.map((order) => ({
    ...order,
    items: lineItems
      .filter((item) => item.order_id === order.id)
      .map((item) => ({ product_name: item.product_name, unit_price: item.unit_price, quantity: item.quantity })),
    payment: payments.find((payment) => payment.order_id === order.id) ?? null
  }));
  return { items, pagination: { page, limit, total: totals[0].total } };
}

export async function getOrderDetail(id: number) {
  const orders = await query<(RowDataPacket & { id: number; status: string; payment_status: string; total_amount: number; customer_name: string | null; notes: string | null; created_at: Date })[]>(
    "SELECT id, status, payment_status, total_amount, customer_name, notes, created_at FROM orders WHERE id = ?",
    [id]
  );
  if (!orders[0]) throw notFound("Order not found");
  const [items, history, payments] = await Promise.all([
    query<(RowDataPacket & { product_name: string; unit_price: number; quantity: number })[]>("SELECT product_name, unit_price, quantity FROM order_items WHERE order_id = ?", [id]),
    query<(RowDataPacket & { status: string; changed_by: string | null; note: string | null; created_at: Date })[]>("SELECT status, changed_by, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY id", [id]),
    query<(RowDataPacket & { id: number; method: string; status: string; proof_path: string | null; rejection_reason: string | null })[]>("SELECT id, method, status, proof_path, rejection_reason FROM payments WHERE order_id = ?", [id])
  ]);
  return { ...orders[0], items, history, payments };
}

export async function paymentProofPath(paymentId: number) {
  const rows = await query<(RowDataPacket & { proof_path: string | null })[]>(
    "SELECT proof_path FROM payments WHERE id = ? LIMIT 1",
    [paymentId]
  );
  if (!rows[0]) throw notFound("Payment not found");
  if (!rows[0].proof_path) throw notFound("Payment proof not found");
  return rows[0].proof_path;
}
