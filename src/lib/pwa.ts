export const webManifest = {
  id: "./",
  name: "Third Places",
  short_name: "Third Places",
  description: "A free, global map of third places and local event agendas.",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: "#f6efe3",
  theme_color: "#f6efe3",
  icons: [
    { src: "./icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "./icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    {
      src: "./icons/icon-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};

export function serviceWorkerSource(version: string): string {
  return `const VERSION = ${JSON.stringify(version)};
const SCOPE = self.registration.scope;
const BASE_PATH = new URL("./", SCOPE).pathname;
const SHELL_CACHE = "third-places-shell-" + VERSION;
const ASSET_CACHE = "third-places-assets-" + VERSION;
const PAGE_CACHE = "third-places-pages";
const TILE_CACHE = "third-places-tiles";
const SHELL_PAGES = ["./", "./about/", "./empty-city/", "./offline/"];
const PRECACHE = SHELL_PAGES.concat([
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
]);
const ASSET_PATTERN = /\\.(?:css|js|woff2|svg|webmanifest|png)(?:$|\\?)/;
const absolute = (path) => new URL(path, SCOPE).href;
const cacheable = (response) => response.status === 200 || response.type === "opaque";

function assetUrls(html, pageUrl) {
  const urls = new Set();
  const pattern = /(?:src|href)=["']([^"']+)["']/g;
  for (const match of html.matchAll(pattern)) {
    try {
      const url = new URL(match[1], pageUrl);
      if (
        url.origin === self.location.origin &&
        url.pathname.startsWith(BASE_PATH) &&
        ASSET_PATTERN.test(url.pathname)
      ) {
        urls.add(url.href);
      }
    } catch {}
  }
  return [...urls];
}

async function precacheShellAssets() {
  const shell = await caches.open(SHELL_CACHE);
  const assets = await caches.open(ASSET_CACHE);
  for (const page of SHELL_PAGES) {
    const cached = await shell.match(absolute(page));
    if (!cached) continue;
    const urls = assetUrls(await cached.text(), absolute(page));
    for (const url of urls) {
      try {
        const response = await fetch(url);
        if (cacheable(response)) await assets.put(url, response.clone());
      } catch {}
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(PRECACHE.map(absolute));
    await precacheShellAssets();
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => {
      const versioned = key.startsWith("third-places-shell-") || key.startsWith("third-places-assets-");
      return versioned && key !== SHELL_CACHE && key !== ASSET_CACHE ? caches.delete(key) : undefined;
    }));
    await self.clients.claim();
  })());
});

async function cachePage(url) {
  const response = await fetch(url);
  if (!cacheable(response)) return;
  const pages = await caches.open(PAGE_CACHE);
  await pages.put(url, response.clone());
  const urls = assetUrls(await response.clone().text(), url);
  await cacheResources(urls);
}

async function trimTiles(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - 240))) {
    await cache.delete(key);
  }
}

async function cacheResources(resources) {
  for (const raw of resources.slice(0, 300)) {
    try {
      const url = new URL(raw);
      const local = url.origin === self.location.origin && url.pathname.startsWith(BASE_PATH);
      const tile = url.origin === "https://tiles.openfreemap.org";
      if (!local && !tile) continue;
      const cacheName = tile ? TILE_CACHE : ASSET_CACHE;
      const cache = await caches.open(cacheName);
      const response = await fetch(url.href);
      if (!cacheable(response)) continue;
      await cache.put(url.href, response.clone());
      if (tile) await trimTiles(cache);
    } catch {}
  }
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "CACHE_VISIT" || typeof data.url !== "string") return;
  let url;
  try {
    url = new URL(data.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;
  const resources = Array.isArray(data.resources)
    ? data.resources.filter((resource) => typeof resource === "string")
    : [];
  event.waitUntil((async () => {
    await cachePage(url.href).catch(() => undefined);
    await cacheResources(resources);
  })());
});

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (cacheable(response)) {
      const pages = await caches.open(PAGE_CACHE);
      await pages.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    const shell = await caches.open(SHELL_CACHE);
    const offline = await shell.match(absolute("./offline/"));
    return offline || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
    return;
  }
  if (url.origin === self.location.origin && url.pathname.startsWith(BASE_PATH)) {
    event.respondWith((async () => {
      const assets = await caches.open(ASSET_CACHE);
      const cached = await assets.match(request) || await caches.match(request);
      const hashed = url.pathname.includes("/_astro/");
      if (hashed && cached) return cached;
      const update = (async () => {
        const response = await fetch(request);
        if (cacheable(response)) await assets.put(request, response.clone());
        return response;
      })();
      if (cached) {
        event.waitUntil(update.then(() => undefined).catch(() => undefined));
        return cached;
      }
      try {
        return await update;
      } catch {
        return cached || Response.error();
      }
    })());
    return;
  }
  if (url.origin === "https://tiles.openfreemap.org") {
    event.respondWith((async () => {
      const tiles = await caches.open(TILE_CACHE);
      const cached = await tiles.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (cacheable(response)) {
        await tiles.put(request, response.clone());
        await trimTiles(tiles);
      }
      return response;
    })().catch(async () => await caches.match(request) || Response.error()));
  }
});
`;
}
