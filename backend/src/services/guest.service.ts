import { env } from "../config/env";
import { query, withTransaction } from "../config/database";
import { newId, newToken, sha256 } from "../utils/crypto";
import { badRequest, notFound } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

interface TableRow extends RowDataPacket { id: number; }

export async function createGuestSession(qrToken: string) {
  const tables = await query<TableRow[]>(
    "SELECT id FROM dining_tables WHERE qr_token = ? AND is_active = 1 LIMIT 1",
    [sha256(qrToken)]
  );
  if (!tables[0]) throw notFound("QR token is invalid or table is inactive");
  const token = newToken();
  const guestId = newId();
  await withTransaction(async (connection) => {
    await connection.execute(
      "INSERT INTO guest_sessions (id, table_id, token_hash, expires_at) VALUES (?, ?, ?, DATE_ADD(CURRENT_TIMESTAMP, INTERVAL ? HOUR))",
      [guestId, tables[0].id, sha256(token), env.GUEST_SESSION_HOURS]
    );
    await connection.execute("INSERT INTO carts (guest_session_id, status) VALUES (?, 'active')", [guestId]);
  });
  return { guestSessionId: guestId, guestToken: token, expiresInHours: env.GUEST_SESSION_HOURS, tableId: tables[0].id };
}
