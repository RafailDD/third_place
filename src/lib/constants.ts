export const LINK_TYPES = [
  "events",
  "community",
  "official",
  "associations",
  "libraries",
  "students",
  "expats",
  "volunteering",
  "other",
] as const;

export const PLACE_CATEGORIES = [
  "cafe",
  "library",
  "community-centre",
  "makerspace",
  "boardgames",
  "park",
  "club",
  "coworking",
  "other",
] as const;

export const PLACE_TAGS = ["free", "quiet", "laptop-friendly", "open-late", "family"] as const;
export const PLACE_DETAIL_TAGS = ["wheelchair", "outdoor-seating"] as const;
export const ALL_PLACE_TAGS = [...PLACE_TAGS, ...PLACE_DETAIL_TAGS] as const;

export const PLACE_TAG_LABELS: Record<(typeof ALL_PLACE_TAGS)[number], string> = {
  free: "free",
  quiet: "quiet",
  "laptop-friendly": "internet access",
  "open-late": "open late",
  family: "family",
  wheelchair: "wheelchair accessible",
  "outdoor-seating": "outdoor seating",
};

export const LINK_TYPE_LABELS: Record<(typeof LINK_TYPES)[number], string> = {
  events: "Events & agendas",
  community: "Meetups & community",
  official: "Official city agenda",
  associations: "Associations",
  libraries: "Libraries",
  students: "Students",
  expats: "Expats",
  volunteering: "Volunteering",
  other: "Other",
};

export const PLACE_CATEGORY_LABELS: Record<(typeof PLACE_CATEGORIES)[number], string> = {
  cafe: "Café",
  library: "Library",
  "community-centre": "Community centre",
  makerspace: "Makerspace",
  boardgames: "Board-game café",
  park: "Park",
  club: "Club",
  coworking: "Coworking",
  other: "Other",
};
