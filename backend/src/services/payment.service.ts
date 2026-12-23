import { pool, query, withTransaction } from "../config/database";
import { addStatusHistory } from "./order.service";
import { sha256 } from "../utils/crypto";
import { conflict, notFound } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

export async function submitPaymentProof(trackingToken: string, filePath: string) {
  const [result] = await pool.execute(
    "UPDATE payments p JOIN orders o ON o.id = p.order_id SET p.proof_path = ?, p.status = 'submitted', o.payment_status = 'submitted' WHERE o.tracking_token_hash = ? AND p.method = 'transfer' AND p.status IN ('unpaid', 'rejected') AND o.status = 'pending_payment'",
    [filePath, sha256(trackingToken)]
  );
  if (!("affectedRows" in result) || result.affectedRows === 0) throw conflict("Order cannot accept a payment proof");
}

export async function listPayments() {
  return query<(RowDataPacket & { id: number; order_id: number; method: string; status: string; proof_path: string | null; total_amount: number })[]>(
    "SELECT p.id, p.order_id, p.method, p.status, p.proof_path, o.total_amount FROM payments p JOIN orders o ON o.id = p.order_id ORDER BY p.id DESC"
  );
}

export async function verifyPayment(paymentId: number, adminId: string) {
  await withTransaction(async (connection) => {
    const [rows] = await connection.execute<(RowDataPacket & { id: number; order_id: number; method: string; status: string })[]>(
      "SELECT id, order_id, method, status FROM payments WHERE id = ? FOR UPDATE",
      [paymentId]
    );
    const payment = rows[0];
    if (!payment) throw notFound("Payment not found");
    if (payment.method !== "transfer" && payment.method !== "cash") throw conflict("Unsupported payment method");
    const expectedStatus = payment.method === "transfer" ? "submitted" : "unpaid";
    if (payment.status !== expectedStatus) throw conflict("Payment is not awaiting verification");
    await connection.execute(
      "UPDATE payments SET status = 'verified', verified_by = ?, verified_at = CURRENT_TIMESTAMP, rejection_reason = NULL WHERE id = ?",
      [adminId, paymentId]
    );
    const [orders] = await connection.execute<(RowDataPacket & { status: string })[]>(
      "SELECT status FROM orders WHERE id = ? FOR UPDATE",
      [payment.order_id]
    );
    if (!orders[0]) throw notFound("Order not found");
    if (orders[0].status === "pending_payment") {
      await connection.execute("UPDATE orders SET payment_status = 'verified', status = 'confirmed' WHERE id = ?", [payment.order_id]);
      await addStatusHistory(connection, payment.order_id, "confirmed", adminId, "Transfer payment verified");
    } else if (payment.method === "cash" && ["confirmed", "preparing", "ready"].includes(orders[0].status)) {
      await connection.execute("UPDATE orders SET payment_status = 'verified' WHERE id = ?", [payment.order_id]);
    } else {
      throw conflict("Order is not eligible for payment verification");
    }
  });
}

export async function rejectPayment(paymentId: number, reason: string, adminId: string) {
  await withTransaction(async (connection) => {
    const [rows] = await connection.execute<(RowDataPacket & { id: number; order_id: number; method: string; status: string })[]>(
      "SELECT id, order_id, method, status FROM payments WHERE id = ? FOR UPDATE",
      [paymentId]
    );
    const payment = rows[0];
    if (!payment) throw notFound("Payment not found");
    if (payment.method !== "transfer" || payment.status !== "submitted") throw conflict("Only submitted transfer payments can be rejected");
    await connection.execute(
      "UPDATE payments SET status = 'rejected', rejection_reason = ?, verified_by = ? WHERE id = ?",
      [reason, adminId, paymentId]
    );
    await connection.execute("UPDATE orders SET payment_status = 'rejected' WHERE id = ?", [payment.order_id]);
  });
}
