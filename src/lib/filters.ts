import { PLACE_CATEGORIES, PLACE_TAGS } from "./constants";
import type { Place } from "./schemas";

export interface PlaceFilter {
  category: string;
  tags: string[];
}

export const ALL_CATEGORIES = "all";

/** Places matching the category ("all" = no category filter) and containing every selected tag. */
export function filterPlaces(places: Place[], filter: PlaceFilter): Place[] {
  return places.filter((p) => {
    if (filter.category !== ALL_CATEGORIES && p.category !== filter.category) return false;
    if (filter.tags.length > 0 && !filter.tags.every((t) => p.tags.includes(t as never))) {
      return false;
    }
    return true;
  });
}

/** Categories present in the list, in canonical order. */
export function placeCategories(places: Place[]): (typeof PLACE_CATEGORIES)[number][] {
  const present = new Set(places.map((p) => p.category));
  return PLACE_CATEGORIES.filter((c) => present.has(c));
}

/** Tags present in the list, in canonical order. */
export function placeTags(places: Place[]): (typeof PLACE_TAGS)[number][] {
  const present = new Set(places.flatMap((p) => p.tags));
  return PLACE_TAGS.filter((t) => present.has(t));
}
