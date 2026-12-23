import { distanceKm } from "../../lib/geo";

export interface LocatedCity {
  name: string;
  cc: string;
  slug: string;
  lat: number;
  lon: number;
}

export function nearestCities<T extends LocatedCity>(
  lat: number,
  lon: number,
  cities: T[],
  limit = 1,
): T[] {
  return cities
    .filter((city) => Number.isFinite(city.lat) && Number.isFinite(city.lon))
    .map((city) => ({ city, distance: distanceKm(lat, lon, city.lat, city.lon) }))
    .sort((a, b) => a.distance - b.distance || a.city.name.localeCompare(b.city.name))
    .slice(0, Math.max(0, limit))
    .map(({ city }) => city);
}
