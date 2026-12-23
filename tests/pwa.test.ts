import { describe, expect, it } from "vitest";
import { serviceWorkerSource, webManifest } from "../src/lib/pwa";

describe("web manifest", () => {
  it("uses relative URLs so installation stays under the deployed base path", () => {
    expect(webManifest.id).toBe("./");
    expect(webManifest.start_url).toBe("./");
    expect(webManifest.scope).toBe("./");
    expect(webManifest.icons.every((icon) => icon.src.startsWith("./icons/"))).toBe(true);
  });

  it("includes installable and maskable icons", () => {
    expect(webManifest.icons.map((icon) => icon.sizes)).toEqual(["192x192", "512x512", "512x512"]);
    expect(webManifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });
});

describe("service worker", () => {
  const source = serviceWorkerSource("test-version");

  it("derives its scope instead of hard-coding a deployment path", () => {
    expect(source).toContain('new URL("./", SCOPE)');
    expect(source).not.toContain('"/third_place/');
  });

  it("activates new versions and removes only superseded versioned caches", () => {
    expect(source).toContain('const VERSION = "test-version"');
    expect(source).toContain("await self.skipWaiting()");
    expect(source).toContain("await self.clients.claim()");
    expect(source).toContain("key !== SHELL_CACHE && key !== ASSET_CACHE");
    expect(source).toContain('const PAGE_CACHE = "third-places-pages"');
  });

  it("keeps visited pages, bounds tile caching, and does not cache range responses", () => {
    expect(source).toContain("async function networkFirstPage(request)");
    expect(source).toContain("await pages.put(request, response.clone())");
    expect(source).toContain("keys.length - 240");
    expect(source).toContain('request.headers.has("range")');
  });
});
