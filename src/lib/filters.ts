import { ALL_PLACE_TAGS, PLACE_CATEGORIES } from "./constants";

export interface FilterablePlace {
  category: string;
  tags?: readonly string[];
}

export interface PlaceFilter {
  category: string;
  tags: string[];
}

export const ALL_CATEGORIES = "all";

/** Places matching the category ("all" = no category filter) and containing every selected tag. */
export function filterPlaces<T extends FilterablePlace>(places: T[], filter: PlaceFilter): T[] {
  return places.filter((p) => {
    if (filter.category !== ALL_CATEGORIES && p.category !== filter.category) return false;
    const tags = p.tags ?? [];
    if (filter.tags.length > 0 && !filter.tags.every((t) => tags.includes(t))) {
      return false;
    }
    return true;
  });
}

/** Categories present in the list, in canonical order. */
export function placeCategories<T extends FilterablePlace>(
  places: T[],
): (typeof PLACE_CATEGORIES)[number][] {
  const present = new Set(places.map((p) => p.category));
  return PLACE_CATEGORIES.filter((c) => present.has(c));
}

/** Tags present in the list, in canonical order. */
export function placeTags<T extends FilterablePlace>(
  places: T[],
): (typeof ALL_PLACE_TAGS)[number][] {
  const present = new Set(places.flatMap((p) => p.tags ?? []));
  return ALL_PLACE_TAGS.filter((t) => present.has(t));
}
