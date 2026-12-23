import { query, withTransaction } from "../config/database";
import { conflict, notFound } from "../utils/errors";
import type { RowDataPacket } from "mysql2/promise";

interface CartRow extends RowDataPacket { id: number; }

async function lockActiveCart(connection: import("mysql2/promise").PoolConnection, guestId: string): Promise<CartRow> {
  const [rows] = await connection.execute<CartRow[]>(
    "SELECT id FROM carts WHERE guest_session_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1 FOR UPDATE",
    [guestId]
  );
  if (!rows[0]) throw conflict("Cart is no longer active", "CART_CLOSED");
  return rows[0];
}

export async function getCart(guestId: string) {
  const carts = await query<CartRow[]>(
    "SELECT id FROM carts WHERE guest_session_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1",
    [guestId]
  );
  if (!carts[0]) throw conflict("Cart is no longer active", "CART_CLOSED");
  const cart = carts[0];
  const items = await query<(RowDataPacket & { id: number; menu_id: number; name: string; price: number; quantity: number; line_total: number; is_available: number; image_url: string | null })[]>(
    "SELECT ci.id, ci.menu_id, m.name, m.price, ci.quantity, (m.price * ci.quantity) AS line_total, m.is_available, m.image_url FROM cart_items ci JOIN menu m ON m.id = ci.menu_id WHERE ci.cart_id = ? ORDER BY ci.id",
    [cart.id]
  );
  return {
    id: cart.id,
    items: items.map((item) => ({ ...item, is_available: Boolean(item.is_available) })),
    subtotal: items.reduce((total, item) => total + Number(item.line_total), 0)
  };
}

export async function addItem(guestId: string, menuId: number, quantity: number) {
  return withTransaction(async (connection) => {
    const cart = await lockActiveCart(connection, guestId);
    const [menus] = await connection.execute<(RowDataPacket & { name: string; is_available: number })[]>(
      "SELECT name, is_available FROM menu WHERE id = ? FOR UPDATE",
      [menuId]
    );
    if (!menus[0] || !menus[0].is_available) throw notFound("Available menu item not found");
    const [existing] = await connection.execute<(RowDataPacket & { id: number; quantity: number })[]>(
      "SELECT id, quantity FROM cart_items WHERE cart_id = ? AND menu_id = ? FOR UPDATE",
      [cart.id, menuId]
    );
    if (existing[0]) {
      const next = existing[0].quantity + quantity;
      if (next > 99) throw conflict("Maximum quantity per item is 99");
      await connection.execute("UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?", [next, existing[0].id, cart.id]);
    } else {
      await connection.execute("INSERT INTO cart_items (cart_id, menu_id, quantity) VALUES (?, ?, ?)", [cart.id, menuId, quantity]);
    }
    return { menuId, name: menus[0].name };
  });
}

export async function updateItem(guestId: string, itemId: number, quantity: number) {
  await withTransaction(async (connection) => {
    const cart = await lockActiveCart(connection, guestId);
    const [items] = await connection.execute<(RowDataPacket & { id: number })[]>(
      "SELECT id FROM cart_items WHERE id = ? AND cart_id = ? FOR UPDATE",
      [itemId, cart.id]
    );
    if (!items[0]) throw notFound("Cart item not found");
    await connection.execute("UPDATE cart_items SET quantity = ? WHERE id = ? AND cart_id = ?", [quantity, itemId, cart.id]);
  });
}

export async function removeItem(guestId: string, itemId: number) {
  await withTransaction(async (connection) => {
    const cart = await lockActiveCart(connection, guestId);
    const [items] = await connection.execute<(RowDataPacket & { id: number })[]>(
      "SELECT id FROM cart_items WHERE id = ? AND cart_id = ? FOR UPDATE",
      [itemId, cart.id]
    );
    if (!items[0]) throw notFound("Cart item not found");
    await connection.execute("DELETE FROM cart_items WHERE id = ? AND cart_id = ?", [itemId, cart.id]);
  });
}
