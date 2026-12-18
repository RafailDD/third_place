import { z } from "zod";
import { linkSchema } from "../lib/schemas";

export const countrySchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().regex(/^[A-Z]{2}$/, "ISO 3166-1 alpha-2 country code"),
  links: z
    .array(linkSchema)
    .min(5, "at least 5 national links")
    .max(12, "at most 12 national links"),
});

export type Country = z.infer<typeof countrySchema>;
