import { expect, test, type Page } from "@playwright/test";
import { LOCALES, type Locale } from "../../src/i18n/config";
import { messages } from "../../src/i18n/messages";
import { serveDist, type StaticSite } from "./server";

let site: StaticSite;

test.beforeAll(async () => {
  site = await serveDist();
});

test.afterAll(async () => {
  await site.close();
});

const skipText: Record<Locale, string> = {
  en: "Skip to content",
  fr: messages.fr.skip,
  es: messages.es.skip,
  de: messages.de.skip,
  it: messages.it.skip,
  pt: messages.pt.skip,
  el: messages.el.skip,
};

async function expectNoHorizontalScroll(page: Page, locale: Locale): Promise<void> {
  await expect(page.locator(".skip-link")).toHaveText(skipText[locale]);
  await page.evaluate(() => document.fonts.ready);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `page scrolls sideways at ${innerWidth}px in ${locale}: scrollWidth=${scrollWidth}`,
  ).toBeLessThanOrEqual(innerWidth);
}

for (const width of [360, 390, 768]) {
  for (const locale of LOCALES) {
    test(`no sideways scrolling at ${width}px in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`${site.siteUrl}?lang=${locale}`, { waitUntil: "domcontentloaded" });
      await expectNoHorizontalScroll(page, locale);
    });
  }
}
