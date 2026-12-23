import { z } from "zod";

// Accepts absolute http(s) URLs or site-relative paths such as /menu/burger.png.
const menuImageUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => /^https?:\/\//i.test(value) || /^\/[^\s]+$/.test(value), "Image URL must be an http(s) URL or an absolute path")
  .nullable()
  .optional();

export const menuBody = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  price: z.number().positive().max(100000000),
  category: z.enum(["food", "snack", "drink"]),
  imageUrl: menuImageUrl,
  isAvailable: z.boolean().default(true)
});

// Partial patch fields intentionally have no defaults so omitted fields stay untouched.
export const menuPatchBody = z
  .object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).nullable(),
    price: z.number().positive().max(100000000),
    category: z.enum(["food", "snack", "drink"]),
    imageUrl: menuImageUrl,
    isAvailable: z.boolean()
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0);
export const tableBody = z.object({
  tableNumber: z.string().trim().min(1).max(40),
  isActive: z.boolean().default(true)
});
export const tablePatchBody = z.object({
  tableNumber: z.string().trim().min(1).max(40).optional(),
  isActive: z.boolean().optional(),
  rotateQr: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);
export const orderStatusBody = z.object({
  status: z.enum(["confirmed", "preparing", "ready", "completed", "cancelled"]),
  note: z.string().trim().max(500).optional()
});
export const rejectionBody = z.object({
  reason: z.string().trim().min(3).max(500)
});
