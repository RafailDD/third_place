import { z } from "zod";
import { LINK_TYPES, PLACE_CATEGORIES, PLACE_TAGS } from "./constants";

export {
  LINK_TYPES,
  LINK_TYPE_LABELS,
  PLACE_CATEGORIES,
  PLACE_CATEGORY_LABELS,
  PLACE_TAGS,
} from "./constants";

export const httpsUrl = z
  .string()
  .url("must be a valid URL")
  .refine((u) => u.startsWith("https://"), { message: "URL must use https://" });

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "must be an ISO date (YYYY-MM-DD)")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "must be a real calendar date");

export const linkSchema = z.object({
  title: z.string().min(1).max(200),
  url: httpsUrl,
  type: z.enum(LINK_TYPES),
  language: z.string().regex(/^[a-z]{2}(-[A-Za-z]{2})?$/, "ISO 639 language code"),
  description: z.string().min(1).max(300),
  free: z.boolean(),
  verified: isoDate,
  status: z.enum(["broken"]).optional(),
});

export function isLinkVisible(link: { status?: string }): boolean {
  return link.status !== "broken";
}

export const placeSchema = z
  .object({
    name: z.string().min(1).max(200),
    category: z.enum(PLACE_CATEGORIES),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    url: httpsUrl.optional(),
    tags: z.array(z.enum(PLACE_TAGS)).default([]),
    note: z.string().max(300).default(""),
    source: z.enum(["curated", "osm"]),
    osmId: z.string().optional(),
    verified: isoDate,
  })
  .refine((p) => p.source !== "osm" || (p.osmId !== undefined && p.osmId.length > 0), {
    message: "osm places must include osmId",
    path: ["osmId"],
  });

export const citySchema = z.object({
  name: z.string().min(1).max(100),
  country: z.string().regex(/^[A-Z]{2}$/, "ISO 3166-1 alpha-2 country code"),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase kebab-case slug"),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  links: z.array(linkSchema),
  places: z.array(placeSchema),
});

export type Link = z.infer<typeof linkSchema>;
export type Place = z.infer<typeof placeSchema>;
export type City = z.infer<typeof citySchema>;
