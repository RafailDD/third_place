import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { landingMessages } from "../../src/i18n/landing";

const basePath = "/third_place/";
const distRoot = path.resolve(process.cwd(), "dist");
let server: Server;
let origin: string;
let siteUrl: string;
let serviceWorkerOverride: string | null = null;

function contentType(file: string): string {
  const types: Record<string, string> = {
    ".css": "text/css",
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain",
    ".woff2": "font/woff2",
    ".xml": "application/xml",
    ".webmanifest": "application/manifest+json",
    ".webm": "video/webm",
    ".avif": "image/avif",
    ".webp": "image/webp",
  };
  return types[path.extname(file)] ?? "application/octet-stream";
}

test.beforeAll(async () => {
  server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (!url.pathname.startsWith(basePath)) {
        response.writeHead(404).end("Not found");
        return;
      }
      const relative = decodeURIComponent(url.pathname.slice(basePath.length));
      const resolved = path.resolve(distRoot, relative || "index.html");
      const file = relative.endsWith("/") ? path.join(resolved, "index.html") : resolved;
      if (!file.startsWith(`${distRoot}${path.sep}`)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      if (relative === "sw.js" && serviceWorkerOverride) {
        response.writeHead(200, {
          "Content-Type": "text/javascript",
          "Cache-Control": "no-cache",
        });
        response.end(serviceWorkerOverride);
        return;
      }
      const body = await readFile(file);
      response.writeHead(200, { "Content-Type": contentType(file) }).end(body);
    } catch {
      response.writeHead(404).end("Not found");
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address() as AddressInfo;
  origin = `http://127.0.0.1:${address.port}`;
  siteUrl = `${origin}${basePath}`;
});

test.afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test.afterEach(() => {
  serviceWorkerOverride = null;
});

async function expectNoDoubleSlashes(page: Page): Promise<void> {
  const doubles = await page.locator("[href], [src]").evaluateAll((elements) =>
    elements.flatMap((element) => {
      const value = element.getAttribute("href") ?? element.getAttribute("src") ?? "";
      if (!value.startsWith("/")) return [];
      const pathname = new URL(value, window.location.origin).pathname;
      return pathname.includes("//") ? [value] : [];
    }),
  );
  expect(doubles).toEqual([]);
}

function isExternalTileFetch(text: string): boolean {
  return (
    text.includes("AJAXError: Failed to fetch") && text.includes("https://tiles.openfreemap.org/")
  );
}

test("built site assets and maps are healthy", async ({ page }) => {
  const notFound: string[] = [];
  const styleErrors: string[] = [];
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === origin && url.pathname.startsWith(basePath) && response.status() === 404) {
      notFound.push(url.pathname);
    }
  });
  page.on("console", (message) => {
    const text = message.text();
    if (
      message.type() === "error" &&
      !isExternalTileFetch(text) &&
      /maplibre|style|sprite|glyph|expression|layers\.|circle-/i.test(text)
    ) {
      styleErrors.push(text);
    }
  });
  page.on("pageerror", (error) => {
    if (
      !isExternalTileFetch(error.message) &&
      /maplibre|style|expression|layers\.|circle-/i.test(error.message)
    )
      styleErrors.push(error.message);
  });

  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
  await page.locator("#world-map").scrollIntoViewIfNeeded();
  await expect(page.locator("#world-map [data-map-load]")).toBeVisible();
  await expect(page.locator("#world-map canvas")).toHaveCount(0);
  await page.locator("#world-map [data-map-load]").click();
  await page.waitForSelector("#world-map.maplibregl-map canvas", { timeout: 30_000 });
  await expect(page.locator("#world-map")).toHaveAttribute("role", "region");
  await expect(page.locator("#world-map canvas")).toHaveAttribute("tabindex", "0");
  await page.waitForFunction(() => {
    const map = document.querySelector("#world-map");
    return map instanceof HTMLElement && map.getBoundingClientRect().height > 300;
  });
  const height = await page
    .locator("#world-map")
    .evaluate((map) => map.getBoundingClientRect().height);
  expect(height).toBeGreaterThan(300);
  await expectNoDoubleSlashes(page);
  await page.waitForTimeout(1500);

  await page.goto(`${siteUrl}city/jp/tokyo/`, { waitUntil: "domcontentloaded" });
  await page.locator("#mini-map [data-map-load]").click();
  await page.locator("#places-map [data-map-load]").click();
  await expect(page.locator(".maplibregl-map canvas")).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator("#mini-map")).toHaveAttribute("role", "group");
  await expect(page.locator("#mini-map canvas")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByText("Back to the world map", { exact: true })).toHaveCount(1);
  await expectNoDoubleSlashes(page);
  await page.waitForTimeout(1500);

  expect(notFound).toEqual([]);
  expect(styleErrors).toEqual([]);
});

test("landing remembers visits and translates new copy", async ({ page }) => {
  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#welcome")).toBeVisible();
  await expect(page.locator("h1").first()).toHaveText("Find your third place, anywhere");
  const numbers = page.locator("[data-i18n-number]");
  const numberCount = await numbers.count();
  expect(numberCount).toBeGreaterThan(0);
  for (let index = 0; index < numberCount; index += 1) {
    const element = numbers.nth(index);
    const raw = await element.getAttribute("data-i18n-number");
    if (raw === null) throw new Error("Number source missing");
    await expect(element).toHaveText(Number(raw).toLocaleString("en"));
  }
  expect(await page.evaluate(() => localStorage.getItem("third-places:welcome-seen"))).toBe("1");

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator("#welcome")).toBeHidden();

  await page.evaluate(() => localStorage.removeItem("third-places:welcome-seen"));
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("[data-locale-switcher]").selectOption("fr");
  await expect(page.locator("h1").first()).toHaveText(landingMessages.fr.heroTitle);
  await expect(page.getByText(landingMessages.fr.openMap, { exact: true }).first()).toBeVisible();
});

test("PWA opens the shell and visited city pages offline", async ({ page, context }) => {
  const cityUrl = `${siteUrl}city/jp/tokyo/`;
  await page.goto(siteUrl, { waitUntil: "load" });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  if (!manifestUrl) throw new Error("Manifest link missing");
  expect(manifestUrl).toBe("/third_place/manifest.webmanifest");
  const manifest = await page.evaluate(async (url) => {
    const response = await fetch(url);
    return response.json();
  }, manifestUrl);
  expect(manifest.start_url).toBe("./");
  expect(manifest.scope).toBe("./");

  await page.goto(cityUrl, { waitUntil: "load" });
  await page.waitForFunction(async (url) => {
    const pages = await caches.open("third-places-pages");
    return Boolean(await pages.match(url));
  }, cityUrl);

  await context.setOffline(true);
  await page.goto(cityUrl, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Tokyo", exact: true })).toBeVisible();

  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#world-map")).toBeVisible();

  await page.goto(`${siteUrl}city/fr/not-visited/`, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "You’re offline" })).toBeVisible();
});

test("PWA updates versioned caches without clearing visited pages", async ({ page }) => {
  await page.goto(siteUrl, { waitUntil: "load" });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  const previousShell = await page.evaluate(async () => {
    const keys = await caches.keys();
    const key = keys.find((name) => name.startsWith("third-places-shell-"));
    const pages = await caches.open("third-places-pages");
    await pages.put("visited-city-sentinel", new Response("keep", { status: 200 }));
    return key;
  });
  if (!previousShell) throw new Error("Versioned shell cache missing");

  const source = await readFile(path.join(distRoot, "sw.js"), "utf8");
  serviceWorkerOverride = source.replace(
    /const VERSION = "[^"]+";/,
    'const VERSION = "test-update";',
  );
  expect(serviceWorkerOverride).not.toBe(source);

  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await page.waitForFunction(async (previous) => {
    const keys = await caches.keys();
    return keys.includes("third-places-shell-test-update") && !keys.includes(previous);
  }, previousShell);

  const sentinel = await page.evaluate(async () => {
    const pages = await caches.open("third-places-pages");
    return pages.match("visited-city-sentinel");
  });
  expect(sentinel).toBeTruthy();
});

test("search announcements and keyboard options stay aligned", async ({ page }) => {
  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
  const input = page.locator("#city-search-input");
  await input.scrollIntoViewIfNeeded();
  await input.fill("Tokyo");
  const options = page.locator('#city-search-results [role="option"]');
  await expect(options.first()).toBeVisible();
  await expect(page.locator("#city-search-status")).toHaveText(
    /[1-9]\d* city results? available\./,
  );

  await input.press("ArrowDown");
  await expect(input).toHaveAttribute("aria-activedescendant", "city-option-0");
  await expect(options.first()).toHaveAttribute("aria-selected", "true");

  await page.evaluate(() => {
    localStorage.setItem(
      "tp-recent-cities",
      JSON.stringify([{ name: "Tokyo", cc: "JP", lat: 35.6762, lon: 139.6503 }]),
    );
  });
  await input.fill("");
  await expect(page.locator(".recent-label")).toBeVisible();
  await input.press("ArrowDown");
  await expect(input).toHaveAttribute("aria-activedescendant", "city-option-0");
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
});

test("mobile links sheet traps focus and restores it on Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${siteUrl}city/jp/tokyo/`, { waitUntil: "domcontentloaded" });
  const toggle = page.locator("#links-toggle");
  const panel = page.locator("#links-panel");
  await toggle.click();
  await expect(panel).toHaveAttribute("role", "dialog");
  await expect(panel).toHaveAttribute("aria-modal", "true");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  expect(
    await page.evaluate(() =>
      document.querySelector("#links-panel")?.contains(document.activeElement),
    ),
  ).toBe(true);

  const items = panel.locator("a[href]:visible, button:visible");
  await items.last().focus();
  await page.keyboard.press("Tab");
  await expect(items.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveAttribute("role", "complementary");
  await expect(panel).not.toHaveAttribute("aria-modal", "true");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("map alternatives and reduced motion are exposed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${siteUrl}empty-city/?name=Test&cc=FR&lat=45&lon=4`, {
    waitUntil: "domcontentloaded",
  });
  await expect(page.locator("#empty-city-map")).toHaveAttribute("role", "group");
  await expect(page.locator("#empty-city-map [data-map-load]")).toBeVisible();
  expect(
    await page.locator(".empty-art").evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");

  await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#world-map")).toHaveAttribute("role", "region");
  const toggle = page.locator("#city-list-toggle");
  await toggle.scrollIntoViewIfNeeded();
  await toggle.click();
  await expect(page.locator("#city-list")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#city-list")).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("print card mounts once when printing begins", async ({ page }) => {
  await page.goto(`${siteUrl}city/jp/tokyo/`, { waitUntil: "domcontentloaded" });
  const printed = page.locator("[data-print-card-mount] .print-card");
  await expect(printed).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(printed).toHaveCount(1);
  await expect(printed.locator("svg").first()).toBeAttached();
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(printed).toHaveCount(1);
});

async function expectStableMapLoad(page: Page, selector: string): Promise<void> {
  const container = page.locator(selector);
  const button = container.locator("[data-map-load]");
  await button.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(150);
  const offset = () =>
    button.evaluate((element, mapSelector) => {
      const map = document.querySelector(mapSelector);
      if (!map) throw new Error("Map container missing");
      const buttonRect = element.getBoundingClientRect();
      const mapRect = map.getBoundingClientRect();
      return {
        x: buttonRect.left + buttonRect.width / 2 - mapRect.left - mapRect.width / 2,
        y: buttonRect.top + buttonRect.height / 2 - mapRect.top - mapRect.height / 2,
      };
    }, selector);
  const before = await offset();
  await button.hover();
  await page.waitForTimeout(250);
  const after = await offset();
  for (const axis of ["x", "y"] as const) {
    expect(Math.abs(after[axis] - before[axis])).toBeLessThanOrEqual(2);
    expect(Math.abs(after[axis])).toBeLessThanOrEqual(2);
  }
  await button.click();
  await expect(container.locator("canvas")).toHaveCount(1, { timeout: 30_000 });
}

const mapLoadScenarios = [
  { name: "home", path: "", selector: "#world-map" },
  { name: "places", path: "city/jp/tokyo/", selector: "#places-map" },
  { name: "mini", path: "city/jp/tokyo/", selector: "#mini-map" },
  {
    name: "empty-city",
    path: "empty-city/?name=Test&cc=FR&lat=45&lon=4",
    selector: "#empty-city-map",
  },
];

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  for (const scenario of mapLoadScenarios) {
    test(`${scenario.name} map load is stable with reduced motion ${reducedMotion}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto(`${siteUrl}${scenario.path}`, { waitUntil: "domcontentloaded" });
      await expectStableMapLoad(page, scenario.selector);
    });
  }
}
