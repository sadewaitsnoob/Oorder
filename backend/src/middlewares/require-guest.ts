import type { RequestHandler } from "express";
import { query } from "../config/database";
import { sha256 } from "../utils/crypto";
import { unauthorized } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

interface GuestRow extends RowDataPacket {
  id: string;
  table_id: number;
}

export const requireGuest: RequestHandler = async (request, _response, next) => {
  try {
    const header = request.header("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7) : request.header("x-guest-token");
    if (!token || token.length < 32) throw unauthorized("Valid guest session required");
    const rows = await query<GuestRow[]>(
      "SELECT id, table_id FROM guest_sessions WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP LIMIT 1",
      [sha256(token)]
    );
    if (!rows[0]) throw unauthorized("Guest session expired or invalid");
    request.guest = { id: rows[0].id, tableId: rows[0].table_id };
    next();
  } catch (error) {
    next(error);
  }
};
