import { spawn, type ChildProcess } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type Page, type Response } from "@playwright/test";
import sharp from "sharp";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const IMAGE_NAMES = [
  "home-light",
  "home-dark",
  "city-tokyo",
  "places-filters",
  "search",
  "mobile-home",
  "mobile-city",
] as const;

export function isMapTileResponse(url: string, status: number): boolean {
  if (status < 200 || status >= 300) return false;
  const parsed = new URL(url);
  if (parsed.hostname !== "tiles.openfreemap.org") return false;
  return parsed.pathname.endsWith(".pbf") || /^\/planet\/\d+\/\d+\/\d+/.test(parsed.pathname);
}

export interface MapRenderStats {
  dominantRatio: number;
  entropy: number;
}

export async function measureMapRender(
  png: Buffer,
  region: "map" | "world" = "map",
): Promise<MapRenderStats> {
  const metadata = await sharp(png).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (width <= 20 || height <= 60) {
    throw new Error(`Map capture is too small to verify: ${width}x${height}`);
  }
  const crop =
    region === "world"
      ? {
          left: 5,
          top: Math.floor(height * 0.25),
          width: width - 10,
          height: Math.floor(height * 0.55),
        }
      : { left: 5, top: 5, width: width - 10, height: height - 55 };
  const { data, info } = await sharp(png)
    .extract(crop)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const counts = new Map<number, number>();
  for (let offset = 0; offset < data.length; offset += info.channels) {
    const key =
      ((data[offset] >> 4) << 8) | ((data[offset + 1] >> 4) << 4) | (data[offset + 2] >> 4);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const pixels = info.width * info.height;
  const frequencies = [...counts.values()].map((count) => count / pixels);
  const dominantRatio = Math.max(...frequencies);
  const entropy = -frequencies.reduce(
    (sum, frequency) => sum + frequency * Math.log2(frequency),
    0,
  );
  return { dominantRatio, entropy };
}

export function hasRenderedMapTiles(stats: MapRenderStats): boolean {
  return stats.dominantRatio <= 0.8;
}

interface TileResponseWaiter extends Promise<void> {
  startTimeout: () => void;
}

function tileResponse(page: Page, label: string): TileResponseWaiter {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  let resolveWaiter!: () => void;
  let rejectWaiter!: (error: Error) => void;
  const waiter = new Promise<void>((resolve, reject) => {
    resolveWaiter = resolve;
    rejectWaiter = reject;
  }) as TileResponseWaiter;
  const onResponse = (response: Response) => {
    if (settled || !isMapTileResponse(response.url(), response.status())) return;
    settled = true;
    if (timeout) clearTimeout(timeout);
    page.off("response", onResponse);
    resolveWaiter();
  };
  page.on("response", onResponse);
  waiter.startTimeout = () => {
    if (settled || timeout) return;
    timeout = setTimeout(() => {
      settled = true;
      page.off("response", onResponse);
      rejectWaiter(new Error(`No OpenFreeMap vector tile loaded for ${label}`));
    }, 60_000);
  };
  return waiter;
}

async function waitForMapStart(
  page: Page,
  selector: string,
  label: string,
  tile: TileResponseWaiter,
): Promise<void> {
  try {
    await page.waitForSelector(`${selector}.maplibregl-map canvas`, { timeout: 60_000 });
  } catch {
    throw new Error(`map did not start for ${label}`);
  }
  tile.startTimeout();
  await tile;
}

async function mapScreenshot(page: Page, selector: string): Promise<Buffer> {
  return page.locator(selector).screenshot({ timeout: 15_000 });
}

async function waitForRenderedMap(page: Page, selector: string, label: string): Promise<void> {
  if (await page.locator(`${selector} .map-skeleton`).count()) {
    await page.waitForSelector(`${selector} .map-skeleton.done`, { timeout: 60_000 });
  }
  const deadline = Date.now() + 60_000;
  let latest = "no pixel measurements";
  while (Date.now() < deadline) {
    const stats = await measureMapRender(
      await mapScreenshot(page, selector),
      selector === "#world-map" ? "world" : "map",
    );
    latest = `dominant=${stats.dominantRatio.toFixed(3)}, entropy=${stats.entropy.toFixed(3)}`;
    if (hasRenderedMapTiles(stats)) return;
    await page.waitForTimeout(250);
  }
  throw new Error(`Map tiles did not render for ${label}: ${latest}`);
}

async function newMapPage(
  browser: Browser,
  url: string,
  selector: string,
  label: string,
  viewport = DESKTOP,
  colorScheme: "light" | "dark" = "light",
): Promise<Page> {
  const page = await browser.newPage({ viewport, colorScheme, reducedMotion: "reduce" });
  const tile = tileResponse(page, label);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.locator(`${selector} [data-map-load]`).click();
  await waitForMapStart(page, selector, label, tile);
  await waitForRenderedMap(page, selector, label);
  return page;
}

async function saveScreenshot(page: Page, staging: string, name: string): Promise<void> {
  const directory = path.join(staging, "png");
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: path.join(directory, `${name}.png`), fullPage: false });
  await page.close();
}

async function captureImages(browser: Browser, baseUrl: string, staging: string): Promise<void> {
  const homeLight = await newMapPage(browser, baseUrl, "#world-map", "home light");
  await saveScreenshot(homeLight, staging, "home-light");

  const homeDark = await newMapPage(browser, baseUrl, "#world-map", "home dark", DESKTOP, "dark");
  await saveScreenshot(homeDark, staging, "home-dark");

  const city = await newMapPage(browser, `${baseUrl}city/jp/tokyo/`, "#places-map", "Tokyo city");
  await saveScreenshot(city, staging, "city-tokyo");

  const places = await newMapPage(
    browser,
    `${baseUrl}city/jp/tokyo/`,
    "#places-map",
    "Tokyo places",
  );
  const filter = places.locator("[data-category]:not([data-category='all'])").first();
  if (await filter.count()) await filter.click();
  await places.waitForTimeout(500);
  await saveScreenshot(places, staging, "places-filters");

  const search = await newMapPage(browser, baseUrl, "#world-map", "search");
  await search.locator("#city-search-input").fill("Tokyo");
  await search.waitForSelector("#city-search-results [role='option']", { timeout: 60_000 });
  await search.waitForTimeout(300);
  await saveScreenshot(search, staging, "search");

  const mobileHome = await newMapPage(browser, baseUrl, "#world-map", "mobile home", MOBILE);
  await saveScreenshot(mobileHome, staging, "mobile-home");

  const mobileCity = await newMapPage(
    browser,
    `${baseUrl}city/jp/tokyo/`,
    "#mini-map",
    "mobile city",
    MOBILE,
  );
  await saveScreenshot(mobileCity, staging, "mobile-city");
}

async function captureVideo(browser: Browser, baseUrl: string, staging: string): Promise<void> {
  const directory = path.join(staging, "video");
  await mkdir(directory, { recursive: true });
  const context = await browser.newContext({
    viewport: DESKTOP,
    recordVideo: { dir: directory, size: DESKTOP },
  });
  const page = await context.newPage();
  const tile = tileResponse(page, "search video");
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.locator("#world-map").scrollIntoViewIfNeeded();
  await page.locator("#world-map [data-map-load]").click();
  await waitForMapStart(page, "#world-map", "search video", tile);
  await waitForRenderedMap(page, "#world-map", "search video");
  await page.locator("#city-search-input").fill("Tokyo");
  const option = page
    .locator("#city-search-results [role='option']")
    .filter({ hasText: "Tokyo" })
    .first();
  await option.waitFor({ timeout: 60_000 });
  await option.click();
  await page.waitForURL(/\/city\/jp\/tokyo\//, { timeout: 60_000 });
  const cityTile = tileResponse(page, "city video");
  await page.locator("#places-map").scrollIntoViewIfNeeded();
  await page.locator("#places-map [data-map-load]").click();
  await waitForMapStart(page, "#places-map", "city video", cityTile);
  await waitForRenderedMap(page, "#places-map", "city video");
  await page.waitForTimeout(500);
  await page.close();
  await context.close();
  const video = page.video();
  const videoPath = video ? await video.path() : null;
  if (!videoPath) throw new Error("Playwright did not produce the search video");
  await copyFile(videoPath, path.join(staging, "search-demo.webm"));
}

async function optimiseImages(staging: string): Promise<string> {
  const output = path.join(staging, "optimized");
  await mkdir(output, { recursive: true });
  for (const name of IMAGE_NAMES) {
    const input = path.join(staging, "png", `${name}.png`);
    const image = sharp(input);
    await image
      .clone()
      .avif({ quality: 45, effort: 2 })
      .toFile(path.join(output, `${name}.avif`));
    await image
      .clone()
      .webp({ quality: 82 })
      .toFile(path.join(output, `${name}.webp`));
    await image
      .clone()
      .jpeg({ quality: 85, mozjpeg: true })
      .toFile(path.join(output, `${name}.jpg`));
  }
  await copyFile(path.join(staging, "search-demo.webm"), path.join(output, "search-demo.webm"));
  return output;
}

async function publish(staging: string, output: string): Promise<void> {
  const optimized = await optimiseImages(staging);
  await mkdir(output, { recursive: true });
  for (const file of await readdir(optimized)) {
    await copyFile(path.join(optimized, file), path.join(output, file));
  }
}

async function startPreview(): Promise<{ url: string; stop: () => void }> {
  const configured = process.env.SCREENSHOTS_BASE_URL;
  if (configured) return { url: configured, stop: () => undefined };
  const url = "http://127.0.0.1:4321/third_place/";
  const child: ChildProcess = spawn(
    "npm",
    ["run", "preview", "--", "--host", "127.0.0.1", "--port", "4321"],
    { cwd: process.cwd(), detached: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  let output = "";
  child.stdout?.on("data", (chunk) => (output += String(chunk)));
  child.stderr?.on("data", (chunk) => (output += String(chunk)));
  const stop = () => {
    if (child.exitCode !== null || !child.pid) return;
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
  };
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Preview exited early: ${output}`);
    try {
      const response = await fetch(url);
      if (response.ok) return { url, stop };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  stop();
  throw new Error(`Preview did not start: ${output}`);
}

export async function main(): Promise<void> {
  const preview = await startPreview();
  const staging = await mkdtemp(path.join(os.tmpdir(), "third-place-screenshots-"));
  const output = path.resolve(process.env.SCREENSHOTS_OUTPUT_DIR ?? "public/screenshots");
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
    await captureImages(browser, preview.url, staging);
    await captureVideo(browser, preview.url, staging);
    await publish(staging, output);
    console.log(
      `Published ${IMAGE_NAMES.length} real screenshot sets and search-demo.webm to ${output}`,
    );
  } finally {
    await browser?.close();
    preview.stop();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
