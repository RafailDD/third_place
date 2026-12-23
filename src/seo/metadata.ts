export interface StructuredDataCity {
  id: string;
  name: string;
}

export interface StructuredDataInput {
  title: string;
  description: string;
  canonical: string;
  homeUrl: string;
  city?: StructuredDataCity;
}

export function structuredData(input: StructuredDataInput): Record<string, unknown> {
  const homeUrl = input.homeUrl;
  const website = {
    "@type": "WebSite",
    "@id": `${homeUrl}#website`,
    url: homeUrl,
    name: "Third Places",
    description: "A free, global map of third places and local event agendas.",
    inLanguage: "en",
  };
  const page: Record<string, unknown> = {
    "@type": input.city ? "CollectionPage" : "WebPage",
    "@id": `${input.canonical}#webpage`,
    url: input.canonical,
    name: input.title,
    description: input.description,
    inLanguage: "en",
    isPartOf: { "@id": `${homeUrl}#website` },
  };
  const items: Record<string, unknown>[] = [website, page];
  if (input.city) {
    const country = input.city.id.split("/")[0]?.toUpperCase();
    items.push({
      "@type": "City",
      "@id": `${input.canonical}#city`,
      name: input.city.name,
      url: input.canonical,
      ...(country ? { addressCountry: country } : {}),
    });
    page.about = { "@id": `${input.canonical}#city` };
  }
  return { "@context": "https://schema.org", "@graph": items };
}

export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
