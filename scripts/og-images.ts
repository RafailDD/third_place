import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import astroConfig from "../astro.config.mjs";
import { loadCuratedCityFiles, loadOsmPlaces } from "../src/lib/cities";
import { dedupeOsmPlaces } from "../src/lib/places";
import { robotsTxt, sitemapXml, type SitemapEntry } from "../src/seo/sitemap";
import { socialImagePath } from "../src/seo/urls";

export const SOCIAL_WIDTH = 1200;
export const SOCIAL_HEIGHT = 630;

type SatoriNode = Parameters<typeof satori>[0];
type SatoriOptions = NonNullable<Parameters<typeof satori>[1]>;
type Font = SatoriOptions["fonts"][number];

export interface SocialImageInput {
  eyebrow: string;
  title: string;
  subtitle: string;
  stats: string;
}

function element(type: string, style: Record<string, unknown>, ...children: unknown[]): SatoriNode {
  return {
    type,
    props: { style, children: children.length === 1 ? children[0] : children },
  } as SatoriNode;
}

export function socialImageNode(input: SocialImageInput): SatoriNode {
  const titleSize = input.title.length > 28 ? 76 : input.title.length > 20 ? 86 : 96;
  return element(
    "div",
    {
      display: "flex",
      position: "relative",
      flexDirection: "column",
      width: "100%",
      height: "100%",
      padding: "58px 64px",
      boxSizing: "border-box",
      overflow: "hidden",
      background: "#f6efe3",
      color: "#161210",
      fontFamily: "Inter",
    },
    element("div", {
      position: "absolute",
      width: "460px",
      height: "460px",
      right: "-170px",
      top: "-190px",
      borderRadius: "230px",
      background: "#ead9c8",
    }),
    element("div", {
      position: "absolute",
      width: "330px",
      height: "330px",
      right: "-90px",
      bottom: "-190px",
      borderRadius: "165px",
      background: "#dfc5ae",
    }),
    element(
      "div",
      { display: "flex", position: "relative", alignItems: "center", gap: "18px" },
      element(
        "div",
        {
          display: "flex",
          width: "56px",
          height: "56px",
          borderRadius: "28px",
          alignItems: "center",
          justifyContent: "center",
          background: "#c14e24",
        },
        element("div", {
          width: "18px",
          height: "18px",
          borderRadius: "9px",
          background: "#fff8ef",
        }),
      ),
      element("div", { display: "flex", fontSize: "32px", fontWeight: 700 }, "Third Places"),
    ),
    element(
      "div",
      {
        display: "flex",
        position: "relative",
        flexDirection: "column",
        marginTop: "62px",
        maxWidth: "1000px",
      },
      element(
        "div",
        {
          display: "flex",
          color: "#c14e24",
          fontSize: "22px",
          fontWeight: 700,
          letterSpacing: "3px",
          textTransform: "uppercase",
        },
        input.eyebrow,
      ),
      element(
        "div",
        {
          display: "flex",
          marginTop: "18px",
          maxWidth: "980px",
          fontFamily: "Fraunces",
          fontSize: `${titleSize}px`,
          fontWeight: 600,
          lineHeight: 1.08,
          letterSpacing: "-2px",
        },
        input.title,
      ),
      element(
        "div",
        {
          display: "flex",
          marginTop: "24px",
          maxWidth: "900px",
          color: "#5f574f",
          fontSize: "29px",
          lineHeight: 1.35,
        },
        input.subtitle,
      ),
    ),
    element(
      "div",
      {
        display: "flex",
        position: "relative",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "24px",
        marginTop: "auto",
      },
      element(
        "div",
        {
          display: "flex",
          padding: "14px 22px",
          border: "2px solid #e2d2bf",
          borderRadius: "999px",
          background: "#fffaf2",
          fontSize: "22px",
          fontWeight: 600,
        },
        input.stats,
      ),
      element(
        "div",
        { display: "flex", color: "#6f645a", fontSize: "20px" },
        "Free · global · map-based",
      ),
    ),
  );
}

export function loadSocialFonts(): Font[] {
  const font = (file: string, name: string, weight: 400 | 600 | 700): Font => ({
    name,
    data: readFileSync(path.join(process.cwd(), "public", "fonts", file)),
    weight,
    style: "normal",
  });
  return [
    font("inter-latin-400.woff2", "Inter", 400),
    font("inter-latin-600.woff2", "Inter", 600),
    font("inter-latin-700.woff2", "Inter", 700),
    font("fraunces-latin-600.woff2", "Fraunces", 600),
  ];
}

export async function renderSocialPng(input: SocialImageInput, fonts: Font[]): Promise<Buffer> {
  const svg = await satori(socialImageNode(input), {
    width: SOCIAL_WIDTH,
    height: SOCIAL_HEIGHT,
    fonts,
  });
  return new Resvg(svg, {
    fitTo: { mode: "width", value: SOCIAL_WIDTH },
    background: "#f6efe3",
  })
    .render()
    .asPng();
}

export function pngDimensions(png: Uint8Array): { width: number; height: number } {
  const signature = Buffer.from(png.subarray(0, 8)).toString("hex");
  if (signature !== "89504e470d0a1a0a") throw new Error("Social image is not a PNG");
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function writeSocialImage(destination: string, png: Buffer): void {
  const dimensions = pngDimensions(png);
  if (dimensions.width !== SOCIAL_WIDTH || dimensions.height !== SOCIAL_HEIGHT) {
    throw new Error(
      `Unexpected social image dimensions for ${destination}: ${dimensions.width}x${dimensions.height}`,
    );
  }
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, png);
}

export async function main(): Promise<void> {
  const config = astroConfig as { site?: string; base?: string };
  const site = process.env.SEO_SITE ?? config.site;
  if (!site) throw new Error("SEO_SITE or astro.config.mjs site is required");
  const base = process.env.SEO_BASE ?? config.base ?? "/";
  const distRoot = path.resolve(process.env.SEO_DIST_DIR ?? path.join(process.cwd(), "dist"));
  const fonts = loadSocialFonts();
  const cities = loadCuratedCityFiles();
  const totalLinks = cities.reduce((total, file) => total + file.city.links.length, 0);

  const defaultPng = await renderSocialPng(
    {
      eyebrow: "A free global map",
      title: "Find your third place.",
      subtitle: "Cafés, libraries, parks, community spaces and local event agendas worldwide.",
      stats: `${cities.length} curated cities · ${totalLinks} local links`,
    },
    fonts,
  );
  writeSocialImage(path.join(distRoot, socialImagePath()), defaultPng);

  for (const [index, file] of cities.entries()) {
    const cityId = `${file.cc}/${file.slug}`;
    const osmPlaces = dedupeOsmPlaces(file.city.places, loadOsmPlaces(file.cc, file.slug));
    const totalPlaces = file.city.places.length + osmPlaces.length;
    const png = await renderSocialPng(
      {
        eyebrow: `Curated city · ${file.city.country}`,
        title: file.city.name,
        subtitle: "Explore curated links, community places and local event agendas.",
        stats: `${file.city.links.length} links · ${totalPlaces} places`,
      },
      fonts,
    );
    writeSocialImage(path.join(distRoot, socialImagePath(cityId)), png);
    if ((index + 1) % 15 === 0 || index + 1 === cities.length) {
      console.log(`Generated ${index + 1}/${cities.length} city social images`);
    }
  }

  const entries: SitemapEntry[] = [
    { pathname: "/" },
    { pathname: "about/" },
    { pathname: "city/compare/" },
    ...cities.map((file) => ({ pathname: `city/${file.cc}/${file.slug}/` })),
  ];
  mkdirSync(distRoot, { recursive: true });
  writeFileSync(path.join(distRoot, "sitemap.xml"), sitemapXml(site, base, entries));
  writeFileSync(path.join(distRoot, "robots.txt"), robotsTxt(site, base));
  console.log(
    `Generated ${cities.length + 1} social images, sitemap.xml and robots.txt in ${distRoot}`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
