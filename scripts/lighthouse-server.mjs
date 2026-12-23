import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

const basePath = "/third_place/";
const distRoot = path.resolve("dist");
const types = {
  ".avif": "image/avif",
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".webmanifest": "application/manifest+json",
  ".webm": "video/webm",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (!url.pathname.startsWith(basePath)) {
      response.writeHead(404).end("Not found");
      return;
    }
    const relative = decodeURIComponent(url.pathname.slice(basePath.length));
    const resolved = path.resolve(distRoot, relative || "index.html");
    if (!resolved.startsWith(`${distRoot}${path.sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const file = relative.endsWith("/") ? path.join(resolved, "index.html") : resolved;
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
      "Service-Worker-Allowed": basePath,
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(9123, "127.0.0.1", () => {
  console.log("Lighthouse server ready on http://127.0.0.1:9123/third_place/");
});
