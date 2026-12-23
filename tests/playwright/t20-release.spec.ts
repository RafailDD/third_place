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

test("unknown addresses serve the friendly 404 page with a 404 status", async ({ page }) => {
  const response = await page.goto(`${site.siteUrl}no/such/page/`, {
    waitUntil: "domcontentloaded",
  });
  expect(response?.status()).toBe(404);
  await expect(page.locator("#not-found-title")).toHaveText("Page not found");
  await expect(page.getByRole("link", { name: "Back to the world map" })).toHaveAttribute(
    "href",
    "/third_place/",
  );
  await expect(page.locator(".search-card")).toHaveCount(1);
});

for (const locale of LOCALES) {
  test(`404 page is translated and fits at 390px in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${site.siteUrl}no/such/page/?lang=${locale}`, {
      waitUntil: "domcontentloaded",
    });
    await expect(page.locator("#not-found-title")).toHaveText(
      copy(locale, "notFoundTitle", "Page not found"),
    );
    await expect(page.locator(".empty-copy")).toHaveText(
      copy(
        locale,
        "notFoundCopy",
        "This address doesn’t match any page here. It may have moved, or the link may be mistyped.",
      ),
    );
    await expect(
      page.getByRole("link", { name: copy(locale, "backMap", "Back to the world map") }),
    ).toHaveCount(1);
    await expectNoSidewaysScroll(page);
  });
}

for (const locale of LOCALES) {
  test(`offline page is translated in ${locale}`, async ({ page }) => {
    await page.goto(`${site.siteUrl}offline/?lang=${locale}`, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#offline-title")).toHaveText(
      copy(locale, "offlineTitle", "You’re offline"),
    );
    await expect(page.locator(".empty-copy")).toHaveText(
      copy(
        locale,
        "offlineCopy",
        "Reconnect to open new pages. City pages you have already opened remain available on this device.",
      ),
    );
  });
}

test("404 page loads no missing subresources and no script errors", async ({ page }) => {
  const badResponses: string[] = [];
  page.on("response", (response) => {
    if (response.status() >= 400 && response.request().resourceType() !== "document") {
      badResponses.push(`${response.status()} ${response.url()}`);
    }
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`${site.siteUrl}no/such/page/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  expect(badResponses).toEqual([]);
  expect(errors).toEqual([]);
});

const brokenLinks: Record<string, string> = {
  "city/ca/montreal/": "211qc.ca",
  "city/ng/lagos/": "lagosstate.gov.ng/events",
  "city/pe/lima/": "datosabiertos.gob.pe",
  "city/ph/manila/": "manilacitylibrary",
};

for (const [path, urlFragment] of Object.entries(brokenLinks)) {
  test(`links marked broken are not shown on ${path}`, async ({ page }) => {
    await page.goto(`${site.siteUrl}${path}`, { waitUntil: "domcontentloaded" });
    const html = await page.content();
    expect(html.includes(urlFragment)).toBe(false);
  });
}

test("place list category labels follow the selected language", async ({ page }) => {
  await page.goto(`${site.siteUrl}city/jp/tokyo/?lang=el`, { waitUntil: "domcontentloaded" });
  await expect
    .poll(async () => {
      const texts = await page.locator("#place-list .place-note").allTextContents();
      return texts.some((t) => t.includes(messages.el["cat.cafe"]));
    })
    .toBe(true);
  const elTexts = await page.locator("#place-list .place-note").allTextContents();
  expect(elTexts.some((t) => t.includes("Café ·"))).toBe(false);
  await expect(page.locator("#places-status")).toContainText("Εμφανίζονται");
  await page.goto(`${site.siteUrl}city/jp/tokyo/?lang=fr`, { waitUntil: "domcontentloaded" });
  await expect
    .poll(async () => {
      const texts = await page.locator("#place-list .place-note").allTextContents();
      return texts.some((t) => t.includes(messages.fr["cat.library"]));
    })
    .toBe(true);
});

test("links panel shows a single Links label per viewport", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${site.siteUrl}city/fr/lyon/`, { waitUntil: "domcontentloaded" });
  await expect(page.locator(".links-heading")).toBeVisible();
  await expect(page.locator(".links-toggle")).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".links-toggle")).toBeVisible();
  const headingBox = await page.locator(".links-heading").boundingBox();
  expect(headingBox === null || headingBox.x < 0).toBe(true);
});

test("home stats exclude links marked broken", async ({ page }) => {
  await page.goto(site.siteUrl, { waitUntil: "domcontentloaded" });
  const stats = await page.locator(".stats-strip b").allTextContents();
  expect(stats[0]).toBe("115");
  expect(stats[1]).toBe("1,100");
});
