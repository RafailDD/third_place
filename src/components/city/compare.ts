import { LINK_TYPES, PLACE_CATEGORIES } from "../../lib/constants";
import type { City } from "../../lib/schemas";
import type { OsmPlace } from "../../lib/places";

export interface CompareCity {
  id: string;
  name: string;
  country: string;
  totalLinks: number;
  totalPlaces: number;
  links: Record<string, number>;
  places: Record<string, number>;
}

export function makeCompareCity(
  city: City,
  cc: string,
  slug: string,
  osmPlaces: OsmPlace[],
): CompareCity {
  const links = Object.fromEntries(LINK_TYPES.map((type) => [type, 0]));
  const places = Object.fromEntries(PLACE_CATEGORIES.map((category) => [category, 0]));
  for (const link of city.links) links[link.type] += 1;
  for (const place of [...city.places, ...osmPlaces]) places[place.category] += 1;
  return {
    id: `${cc}/${slug}`,
    name: city.name,
    country: city.country,
    totalLinks: city.links.length,
    totalPlaces: city.places.length + osmPlaces.length,
    links,
    places,
  };
}

export function normalizeSelection(ids: string[]): string[] {
  return [...new Set(ids.map((id) => id.trim()).filter(Boolean))].slice(0, 3);
}
