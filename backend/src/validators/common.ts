import { z } from "zod";

export const idParam = z.object({ id: z.coerce.number().int().positive() });
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
