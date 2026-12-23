import type { City } from "../../lib/schemas";
import { computeSiteStats } from "../../lib/stats";

export interface LandingStats {
  cities: number;
  links: number;
  places: number;
  countries: number;
}

export function computeLandingStats(cities: City[], osmPlaces = 0): LandingStats {
  return {
    ...computeSiteStats(cities, osmPlaces),
    countries: new Set(cities.map((city) => city.country)).size,
  };
}
