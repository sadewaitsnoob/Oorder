import { z } from "zod";

export const themeNames = ["emerald", "blue", "violet", "amber", "rose", "slate"] as const;

export const themeBody = z.object({
  theme: z.enum(themeNames)
});

export const logoBody = z.object({
  logo: z
    .string()
    .min(32)
    .max(950_000)
    .refine(
      (value) => /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value),
      "Logo must be a base64 image data URL"
    )
});
