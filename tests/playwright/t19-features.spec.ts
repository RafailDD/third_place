import { expect, test, type Page } from "@playwright/test";
import { LOCALES, type Locale } from "../../src/i18n/config";
import { messages } from "../../src/i18n/messages";
import type { Messages } from "../../src/i18n/messages/types";
import { serveDist, type StaticSite } from "./server";

function copy(locale: Locale, key: keyof Messages, english: string): string {
  return locale === "en" ? english : messages[locale][key];
}

let site: StaticSite;

test.beforeAll(async () => {
  site = await serveDist();
});

test.afterAll(async () => {
  await site.close();
});

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test("suggestion links prefill the matching issue forms and city fields", async ({ page }) => {
  await page.goto(`${site.siteUrl}city/br/sao-paulo/`, { waitUntil: "domcontentloaded" });
  for (const [kind, template] of [
    ["link", "suggest-link.yml"],
    ["place", "suggest-place.yml"],
    ["report", "report-link.yml"],
  ] as const) {
    const link = page.locator(`[data-suggest-kind="${kind}"]`);
    await expect(link).toHaveCount(1);
    const url = new URL((await link.getAttribute("href")) ?? "");
    expect(url.pathname).toBe("/RafailDD/third_place/issues/new");
    expect(url.searchParams.get("template")).toBe(template);
    expect(url.searchParams.get("country-code")).toBe("BR");
    expect(url.searchParams.get("city-slug")).toBe("sao-paulo");
  }

  const query = new URLSearchParams({
    name: "São Paulo",
    cc: "br",
    lat: "-23.5505",
    lon: "-46.6333",
  });
  await page.goto(`${site.siteUrl}empty-city/?${query}`, { waitUntil: "domcontentloaded" });
  const emptyUrl = new URL((await page.locator(".empty-suggest").getAttribute("href")) ?? "");
  expect(emptyUrl.searchParams.get("template")).toBe("suggest-link.yml");
  expect(emptyUrl.searchParams.get("country-code")).toBe("BR");
  expect(emptyUrl.searchParams.get("city-slug")).toBe("sao-paulo");
  await expect(page.getByRole("button", { name: "Suggest a link (coming soon)" })).toHaveCount(0);
});

type GeolocationMode = "refused" | "unavailable" | "near" | "far";

async function mockGeolocation(page: Page, mode: GeolocationMode): Promise<void> {
  await page.addInitScript((mode) => {
    const geolocation = {
      getCurrentPosition(success: PositionCallback, error?: PositionErrorCallback | null) {
        const calls = Number(document.documentElement.dataset.geolocationCalls ?? "0");
        document.documentElement.dataset.geolocationCalls = String(calls + 1);
        if (mode === "refused" || mode === "unavailable") {
          error?.({
            code: mode === "refused" ? 1 : 2,
            message: mode,
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          });
          return;
        }
        success({
          coords: {
            latitude: mode === "near" ? 45.764 : 0,
            longitude: mode === "near" ? 4.8357 : 0,
          },
        } as unknown as GeolocationPosition);
      },
    };
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: geolocation,
    });
  }, mode);
}

for (const scenario of [
  {
    mode: "refused",
    message: "Location permission was refused. You can still search for a city.",
  },
  {
    mode: "unavailable",
    message: "Your location is unavailable right now. Please try again or search for a city.",
  },
  {
    mode: "far",
    message: "No curated city is nearby yet. Try searching for a city.",
  },
] as const) {
  test(`Near me handles ${scenario.mode} after an explicit click`, async ({ page }) => {
    await mockGeolocation(page, scenario.mode);
    await page.goto(site.siteUrl, { waitUntil: "domcontentloaded" });
    const button = page.locator("[data-near-me-button]");
    await expect(button).toBeVisible();
    expect(await page.locator("html").getAttribute("data-geolocation-calls")).toBeNull();
    await button.click();
    await expect(page.locator("[data-near-me-status]")).toHaveText(scenario.message);
    await expect(button).toBeEnabled();
    expect(await page.locator("html").getAttribute("data-geolocation-calls")).toBe("1");
  });
}

test("Near me status follows the selected language", async ({ page }) => {
  await mockGeolocation(page, "refused");
  await page.goto(`${site.siteUrl}?lang=fr`, { waitUntil: "domcontentloaded" });
  await page.locator("[data-near-me-button]").click();
  await expect(page.locator("[data-near-me-status]")).toHaveText(messages.fr.nearMeRefused);
});

test("Near me uses coordinates locally and never stores or sends them", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await mockGeolocation(page, "near");
  await page.goto(site.siteUrl, { waitUntil: "domcontentloaded" });
  await page.locator("[data-near-me-button]").click();
  await page.waitForURL(/\/city\/fr\/lyon\/$/);
  expect(requests.filter((url) => /45\.764|4\.8357|latitude|longitude/.test(url))).toEqual([]);
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => /location|geolocation/i.test(key)),
    ),
  ).toEqual([]);
});

test("OSM tags are visible on cards and work as keyboard-accessible filters", async ({ page }) => {
  await page.goto(`${site.siteUrl}city/ch/geneva/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator(".place-item-osm").first()).toBeVisible();
  for (const [tag, label] of [
    ["wheelchair", "wheelchair accessible"],
    ["outdoor-seating", "outdoor seating"],
    ["laptop-friendly", "internet access"],
  ] as const) {
    const chip = page.locator(`[data-tag="${tag}"]`);
    await expect(chip).toBeVisible();
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    const cards = page.locator(".place-item-osm");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
    const labels = await cards.locator(".place-tags .badge").allTextContents();
    expect(labels).toContain(label);
    const cardsWithoutLabel = await cards.evaluateAll(
      (elements, expected) =>
        elements.filter((element) => !element.textContent?.includes(expected)).length,
      label,
    );
    expect(cardsWithoutLabel).toBe(0);
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "false");
  }
  const untagged = page.locator(".place-item-osm").filter({
    hasNot: page.locator(".place-tags"),
  });
  await expect(untagged.first()).toBeVisible();
  await expect(untagged.first()).not.toContainText("not accessible");
  await expect(page.locator("#place-list")).not.toContainText("not accessible");
  await expect(page.locator("#places-status")).toHaveAttribute("role", "status");

  await page.goto(`${site.siteUrl}city/ch/geneva/?lang=fr`, { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-tag="wheelchair"]')).toHaveText(messages.fr["tag.wheelchair"]);
  await expect(
    page
      .locator(".place-item-osm .place-tags .badge")
      .filter({ hasText: messages.fr["tag.wheelchair"] })
      .first(),
  ).toBeVisible();
});

for (const width of [360, 390]) {
  for (const locale of LOCALES) {
    test(`new feature copy fits at ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const emptyQuery = new URLSearchParams({ name: "São Paulo", cc: "br" });
      for (const path of ["", "city/ch/geneva/", `empty-city/?${emptyQuery}`]) {
        const separator = path.includes("?") ? "&" : "?";
        await page.goto(`${site.siteUrl}${path}${separator}lang=${locale}`, {
          waitUntil: "domcontentloaded",
        });
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await page.waitForTimeout(50);
        if (path === "") {
          await expect(page.locator("[data-near-me-button]")).toHaveText(
            copy(locale, "nearMe", "Near me"),
          );
        } else if (path.startsWith("city/")) {
          await expect(page.locator('[data-suggest-kind="link"]')).toHaveText(
            copy(locale, "suggestLink", "Suggest a link"),
          );
          await expect(page.locator('[data-tag="wheelchair"]')).toHaveText(
            copy(locale, "tag.wheelchair", "wheelchair accessible"),
          );
        } else {
          await expect(page.locator(".empty-suggest")).toHaveText(
            copy(locale, "suggestLink", "Suggest a link"),
          );
        }
        await expectNoSidewaysScroll(page);
      }
    });
  }
}
