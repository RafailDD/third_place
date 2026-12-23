import type { City } from "./schemas";

/** Site-wide counters shown in the home stats strip. Pure so it is unit-testable. */
export interface SiteStats {
  cities: number;
  links: number;
  places: number;
}

export function computeSiteStats(cities: City[], osmPlaces = 0): SiteStats {
  return {
    cities: cities.length,
    links: cities.reduce((n, c) => n + c.links.length, 0),
    places: cities.reduce((n, c) => n + c.places.length, 0) + osmPlaces,
  };
}

export interface FeaturedCity {
  name: string;
  country: string;
  slug: string;
  lat: number;
  lon: number;
  nLinks: number;
  nPlaces: number;
}

/**
 * Pick the most active curated cities for the home "featured cities" chips:
 * ranked by links + places, ties broken by city name for stability.
 */
export function pickFeaturedCities(cities: City[], limit = 6): FeaturedCity[] {
  return cities
    .map((c) => ({
      name: c.name,
      country: c.country,
      slug: c.slug,
      lat: c.lat,
      lon: c.lon,
      nLinks: c.links.length,
      nPlaces: c.places.length,
    }))
    .sort((a, b) => b.nLinks + b.nPlaces - (a.nLinks + a.nPlaces) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
