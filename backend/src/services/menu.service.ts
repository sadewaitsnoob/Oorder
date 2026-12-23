import { query } from "../config/database";
import { notFound } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

export interface MenuRow extends RowDataPacket {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: "food" | "snack" | "drink";
  image_url: string | null;
  is_available: number | boolean;
}

export interface MenuListOptions {
  category?: string;
  search?: string;
  page: number;
  limit: number;
}

export async function listMenu(options: MenuListOptions, availableOnly = true) {
  const where: string[] = [];
  const values: Array<string | number> = [];
  if (availableOnly) where.push("is_available = 1");
  if (options.category) {
    where.push("category = ?");
    values.push(options.category);
  }
  if (options.search) {
    where.push("(name LIKE ? OR description LIKE ?)");
    values.push(`%${options.search}%`, `%${options.search}%`);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const offset = (options.page - 1) * options.limit;
  const rows = await query<MenuRow[]>(
    `SELECT id, name, description, price, category, image_url, is_available FROM menu ${clause} ORDER BY name LIMIT ? OFFSET ?`,
    [...values, options.limit, offset]
  );
  const count = await query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM menu ${clause}`,
    values
  );
  return { items: rows, pagination: { page: options.page, limit: options.limit, total: count[0].total } };
}

export async function getMenuItem(id: number, availableOnly = true): Promise<MenuRow> {
  const rows = await query<MenuRow[]>(
    `SELECT id, name, description, price, category, image_url, is_available FROM menu WHERE id = ?${availableOnly ? " AND is_available = 1" : ""} LIMIT 1`,
    [id]
  );
  if (!rows[0]) throw notFound("Menu item not found");
  return rows[0];
}
