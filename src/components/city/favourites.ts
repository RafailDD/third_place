export interface FavouriteCity {
  cc: string;
  slug: string;
  name: string;
  country: string;
}

export interface FavouriteStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const FAVOURITES_KEY = "third-places:favourites";

function isFavourite(value: unknown): value is FavouriteCity {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.cc === "string" &&
    /^[a-z]{2}$/.test(candidate.cc) &&
    typeof candidate.slug === "string" &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(candidate.slug) &&
    typeof candidate.name === "string" &&
    typeof candidate.country === "string" &&
    /^[A-Z]{2}$/.test(candidate.country)
  );
}

export function loadFavourites(storage: FavouriteStorage | undefined): FavouriteCity[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(FAVOURITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter(isFavourite).filter((city) => {
      const id = `${city.cc}/${city.slug}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  } catch {
    return [];
  }
}

export function saveFavourites(
  storage: FavouriteStorage | undefined,
  favourites: FavouriteCity[],
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
    return true;
  } catch {
    return false;
  }
}

export function toggleFavourite(
  storage: FavouriteStorage | undefined,
  city: FavouriteCity,
): { favourites: FavouriteCity[]; added: boolean; saved: boolean } {
  const current = loadFavourites(storage);
  const id = `${city.cc}/${city.slug}`;
  const exists = current.some((candidate) => `${candidate.cc}/${candidate.slug}` === id);
  const favourites = exists
    ? current.filter((candidate) => `${candidate.cc}/${candidate.slug}` !== id)
    : [...current, city];
  return { favourites, added: !exists, saved: saveFavourites(storage, favourites) };
}
