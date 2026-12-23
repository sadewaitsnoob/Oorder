import { z } from "zod";

export const analyticsQuery = z.object({
  range: z.enum(["today", "7d", "30d", "90d"]).default("30d")
});
