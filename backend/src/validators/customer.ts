import { z } from "zod";

export const guestSessionBody = z.object({
  qrToken: z.string().min(16).max(256)
});
export const addCartItemBody = z.object({
  menuId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99)
});
export const updateCartItemBody = z.object({
  quantity: z.coerce.number().int().min(1).max(99)
});
export const checkoutBody = z.object({
  customerName: z.string().trim().min(1).max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
  paymentMethod: z.enum(["transfer", "cash"]),
  idempotencyKey: z.string().min(16).max(128)
});
export const menuQuery = z.object({
  category: z.enum(["food", "snack", "drink"]).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});
